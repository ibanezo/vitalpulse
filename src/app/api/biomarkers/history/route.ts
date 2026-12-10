import { ok, fail, handleError } from "@/lib/api";
import { getBiomarkerHistory } from "@/lib/queries";

export const runtime = "nodejs";

/** GET /api/biomarkers/history?name=Ferritin — time series across all reports. */
export async function GET(req: Request) {
  try {
    const name = new URL(req.url).searchParams.get("name")?.trim();
    if (!name) return fail(400, "Missing 'name' query parameter.");
    return ok({ name, history: await getBiomarkerHistory(name) });
  } catch (err) {
    return handleError(err);
  }
}
