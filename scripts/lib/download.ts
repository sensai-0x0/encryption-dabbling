import { mkdir, rename, rm } from "node:fs/promises";
import { dirname } from "node:path";

const PDF_MAGIC = "%PDF-";
const USER_AGENT = "enc-shaivra-research-fetch/1.0";
const TIMEOUT_MS = 120_000;

export type FetchOutcome =
  | { status: "skipped"; path: string }
  | { status: "downloaded"; path: string; bytes: number }
  | { status: "failed"; path: string; error: string };

export function isPdf(bytes: Uint8Array): boolean {
  return new TextDecoder().decode(bytes.subarray(0, PDF_MAGIC.length)) === PDF_MAGIC;
}

/**
 * Download url → path atomically (write to .part, then rename).
 * Existing files are skipped so the pipeline is resumable.
 */
export async function downloadFile(url: string, path: string, expect: "pdf" | "md"): Promise<FetchOutcome> {
  if (await Bun.file(path).exists()) return { status: "skipped", path };
  const part = `${path}.part`;
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": USER_AGENT },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      redirect: "follow",
    });
    if (!res.ok) return { status: "failed", path, error: `HTTP ${res.status}` };
    const bytes = new Uint8Array(await res.arrayBuffer());
    if (expect === "pdf" && !isPdf(bytes))
      return { status: "failed", path, error: "response is not a PDF (paywall, login, or HTML error page)" };
    await mkdir(dirname(path), { recursive: true });
    await Bun.write(part, bytes);
    await rename(part, path);
    return { status: "downloaded", path, bytes: bytes.byteLength };
  } catch (err) {
    await rm(part, { force: true });
    return { status: "failed", path, error: err instanceof Error ? err.message : String(err) };
  }
}

/** Convert a PDF to Markdown-readable text via poppler's pdftotext (skips if output exists). */
export async function pdfToMarkdown(pdfPath: string, mdPath: string): Promise<FetchOutcome> {
  if (await Bun.file(mdPath).exists()) return { status: "skipped", path: mdPath };
  const proc = Bun.spawn(["pdftotext", "-layout", "-enc", "UTF-8", pdfPath, mdPath], { stderr: "pipe" });
  const code = await proc.exited;
  if (code !== 0) {
    const stderr = await new Response(proc.stderr).text();
    return { status: "failed", path: mdPath, error: `pdftotext exit ${code}: ${stderr.trim()}` };
  }
  return { status: "downloaded", path: mdPath, bytes: Bun.file(mdPath).size };
}
