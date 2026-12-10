import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // pdf-parse runs pdf.js, which loads its worker file (pdf.worker.mjs) from disk at
  // runtime. Bundling the server code loses that file ("Setting up fake worker
  // failed"), so these packages must be loaded by Node directly.
  serverExternalPackages: ["pdf-parse", "pdfjs-dist"],
};

export default nextConfig;
