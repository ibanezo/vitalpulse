import { z } from "zod";

/**
 * Minimal client for a local, free, OpenAI-compatible LLM (Ollama by default).
 *
 * Deliberately dependency-free: everything goes over plain `fetch` against the
 * `/v1/chat/completions` endpoint. No vendor SDK is used.
 */

const BASE_URL = process.env.LLM_BASE_URL ?? "http://localhost:11434/v1";
const MODEL = process.env.LLM_MODEL ?? "qwen2.5";
const VISION_MODEL = process.env.LLM_VISION_MODEL ?? "";
const API_KEY = process.env.LLM_API_KEY ?? "ollama";

/**
 * Context window the server actually runs with, in tokens. Ollama defaults to 4096
 * and silently drops the start of longer prompts, so this must match the server
 * (e.g. `OLLAMA_CONTEXT_LENGTH=32000 ollama serve` → LLM_CONTEXT_TOKENS=32000).
 * Used to size report chunks and to detect truncated calls.
 */
export const CONTEXT_TOKENS = positiveInt(process.env.LLM_CONTEXT_TOKENS, 4096);

/** Constrained JSON-schema decoding via `response_format` (Ollama, LM Studio, llama.cpp). */
const STRUCTURED_OUTPUT = (process.env.LLM_STRUCTURED_OUTPUT ?? "true").toLowerCase() !== "false";

/**
 * Optional `reasoning_effort` for thinking models (qwen3, deepseek-r1…). In Ollama
 * "none" turns thinking off — much faster for extraction. Unset = model default.
 */
const REASONING_EFFORT = (process.env.LLM_REASONING_EFFORT ?? "").trim();

/** Per-request timeout; the first call after a model loads can be slow. */
const TIMEOUT_MS = positiveInt(process.env.LLM_TIMEOUT_MS, 180_000);

/** Set once the server rejects `response_format`, so we stop sending it. */
let structuredOutputUnsupported = false;

function positiveInt(raw: string | undefined, fallback: number): number {
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : fallback;
}

/** Rough token estimate (≈3.5 chars/token for mixed English/medical text). */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 3.5);
}

export class LlmError extends Error {
  constructor(
    message: string,
    readonly cause?: unknown,
  ) {
    super(message);
    this.name = "LlmError";
  }
}

export interface ImageInput {
  /** Raw image bytes as base64 (no data: prefix). */
  base64: string;
  mimeType: string;
}

type ChatMessage = {
  role: "system" | "user" | "assistant";
  content:
    | string
    | Array<
        | { type: "text"; text: string }
        | { type: "image_url"; image_url: { url: string } }
      >;
};

interface ChatOptions {
  system: string;
  user: string;
  images?: ImageInput[];
  model?: string;
  temperature?: number;
  /** JSON Schema the response must follow (constrained decoding when supported). */
  jsonSchema?: Record<string, unknown>;
}

/** Low-level chat call returning the assistant's raw text content. */
export async function chat(opts: ChatOptions): Promise<string> {
  const useVision = (opts.images?.length ?? 0) > 0;
  const model = opts.model ?? (useVision ? VISION_MODEL || MODEL : MODEL);

  const userContent: ChatMessage["content"] = useVision
    ? [
        { type: "text", text: opts.user },
        ...opts.images!.map((img) => ({
          type: "image_url" as const,
          image_url: { url: `data:${img.mimeType};base64,${img.base64}` },
        })),
      ]
    : opts.user;

  const messages: ChatMessage[] = [
    { role: "system", content: opts.system },
    { role: "user", content: userContent },
  ];

  const useSchema = Boolean(opts.jsonSchema) && STRUCTURED_OUTPUT && !structuredOutputUnsupported;
  const body: Record<string, unknown> = {
    model,
    messages,
    temperature: opts.temperature ?? 0.2,
    stream: false,
  };
  if (REASONING_EFFORT) body.reasoning_effort = REASONING_EFFORT;
  if (useSchema) {
    body.response_format = {
      type: "json_schema",
      json_schema: { name: "result", strict: true, schema: opts.jsonSchema },
    };
  }

  const res = await post(body);

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    // Some OpenAI-compatible servers don't support response_format: fall back to
    // prompt-only JSON (still validated + repaired by chatJson) and remember it.
    if (useSchema && res.status >= 400 && res.status < 500 && /response_format|json_schema|format/i.test(text)) {
      structuredOutputUnsupported = true;
      return chat({ ...opts, jsonSchema: undefined });
    }
    throw new LlmError(
      `Local LLM returned ${res.status} ${res.statusText}. ${text.slice(0, 500)}`,
    );
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string }; finish_reason?: string }>;
    usage?: { prompt_tokens?: number; completion_tokens?: number };
  };
  const choice = data.choices?.[0];
  const content = choice?.message?.content;

  // Ollama trims prompts that don't fit the context window instead of failing.
  // If the call used (almost) the whole window, the input or the answer was cut.
  const used = (data.usage?.prompt_tokens ?? 0) + (data.usage?.completion_tokens ?? 0);
  if (choice?.finish_reason === "length" || used >= CONTEXT_TOKENS * 0.98) {
    throw new LlmError(
      `The local LLM ran out of context (${used} of ~${CONTEXT_TOKENS} tokens), so the result would be incomplete. ` +
        `Start Ollama with a larger window, e.g. \`OLLAMA_CONTEXT_LENGTH=32000 ollama serve\`, and set LLM_CONTEXT_TOKENS to match.`,
    );
  }

  if (!content) throw new LlmError("Local LLM returned an empty response.");
  return content;
}

async function post(body: Record<string, unknown>): Promise<Response> {
  try {
    return await fetch(`${BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${API_KEY}`,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (err) {
    if (err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError")) {
      throw new LlmError(
        `The local LLM did not answer within ${Math.round(TIMEOUT_MS / 1000)} s. Try a smaller model or raise LLM_TIMEOUT_MS.`,
        err,
      );
    }
    throw new LlmError(
      `Could not reach the local LLM at ${BASE_URL}. Is Ollama running? (\`ollama serve\`)`,
      err,
    );
  }
}

/**
 * Pull the first well-formed JSON object/array out of an LLM response.
 * Handles ```json fences and leading/trailing prose.
 */
export function extractJson(text: string): unknown {
  let cleaned = text.trim();

  const fence = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) cleaned = fence[1].trim();

  // Try a straight parse first.
  try {
    return JSON.parse(cleaned);
  } catch {
    // fall through to brace/bracket scanning
  }

  const start = cleaned.search(/[{[]/);
  if (start === -1) throw new LlmError("No JSON found in LLM response.");

  const open = cleaned[start];
  const close = open === "{" ? "}" : "]";
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let i = start; i < cleaned.length; i++) {
    const ch = cleaned[i];
    if (inStr) {
      if (esc) esc = false;
      else if (ch === "\\") esc = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') inStr = true;
    else if (ch === open) depth++;
    else if (ch === close) {
      depth--;
      if (depth === 0) {
        const candidate = cleaned.slice(start, i + 1);
        try {
          return JSON.parse(candidate);
        } catch (err) {
          throw new LlmError("Found JSON-like content but failed to parse it.", err);
        }
      }
    }
  }
  throw new LlmError("Unbalanced JSON in LLM response.");
}

interface ChatJsonOptions<T> extends Omit<ChatOptions, "jsonSchema"> {
  schema: z.ZodType<T>;
}

/** Zod schema → plain JSON Schema object (no $schema key; some grammar converters reject it). */
export function toJsonSchema(schema: z.ZodType): Record<string, unknown> {
  const json = z.toJSONSchema(schema, { target: "draft-7" }) as Record<string, unknown>;
  delete json.$schema;
  return json;
}

/**
 * Chat call that returns validated, typed JSON. Instructs the model to emit
 * only JSON, parses robustly, validates with Zod, and retries once with the
 * validation error fed back in if the first attempt is malformed.
 */
export async function chatJson<T>(opts: ChatJsonOptions<T>): Promise<T> {
  const jsonSchema = toJsonSchema(opts.schema);
  // The schema also goes into the prompt: field descriptions carry meaning that
  // constrained decoding alone doesn't, and it's the only guide if the server
  // ignores response_format.
  const system = `${opts.system}

You must respond with a single valid JSON value and nothing else — no prose, no markdown code fences. The JSON must conform to this JSON Schema:
${JSON.stringify(jsonSchema)}`;

  const attempt = async (user: string): Promise<T> => {
    const raw = await chat({ ...opts, system, user, jsonSchema });
    const parsed = extractJson(raw);
    return opts.schema.parse(parsed);
  };

  try {
    return await attempt(opts.user);
  } catch (err) {
    if (err instanceof z.ZodError || err instanceof LlmError) {
      const issues =
        err instanceof z.ZodError ? JSON.stringify(err.issues) : err.message;
      const repair = `${opts.user}

Your previous response was not valid. Fix these problems and return ONLY the corrected JSON:
${issues}`;
      return await attempt(repair);
    }
    throw err;
  }
}

/** True if a vision-capable model is configured. */
export function hasVisionModel(): boolean {
  return VISION_MODEL.trim().length > 0;
}
