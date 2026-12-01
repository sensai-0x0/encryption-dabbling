/**
 * Fetch every paper/document in research/manifest.json into research/<domain>/raw/
 * as <slug>.pdf + <slug>.md. Resumable: existing files are skipped.
 *
 *   bun run fetch:papers            # everything
 *   bun run fetch:papers 2609.11882 # only matching ids/slugs
 */
import { mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { ARXIV_DELAY_MS, ARXIV_PDF, fetchArxivMeta, sleep, type ArxivMeta } from "./lib/arxiv";
import { downloadFile, pdfToMarkdown, type FetchOutcome } from "./lib/download";
import { loadManifest } from "./lib/manifest";
import { MANIFEST_PATH, META_CACHE_PATH, arxivSlug, rawDir } from "./lib/paths";

async function loadMetaCache(): Promise<ReadonlyMap<string, ArxivMeta>> {
  const file = Bun.file(META_CACHE_PATH);
  if (!(await file.exists())) return new Map();
  const records = (await file.json()) as ArxivMeta[];
  return new Map(records.map((r) => [r.id, r]));
}

async function resolveMeta(ids: readonly string[]): Promise<ReadonlyMap<string, ArxivMeta>> {
  const cached = await loadMetaCache();
  const missing = ids.filter((id) => !cached.has(id));
  if (missing.length === 0) return cached;
  console.log(`Fetching arXiv metadata for ${missing.length} papers…`);
  const fresh = await fetchArxivMeta(missing);
  const merged = new Map([...cached, ...fresh.map((m) => [m.id, m] as const)]);
  await mkdir(dirname(META_CACHE_PATH), { recursive: true });
  await Bun.write(META_CACHE_PATH, JSON.stringify([...merged.values()], null, 2));
  return merged;
}

function report(label: string, o: FetchOutcome): void {
  if (o.status === "failed") console.error(`  ✗ ${label}: ${o.error}`);
  else if (o.status === "downloaded") console.log(`  ✓ ${o.path} (${(o.bytes / 1024).toFixed(0)} KB)`);
}

async function main(): Promise<number> {
  const filters = process.argv.slice(2);
  const wanted = (key: string) => filters.length === 0 || filters.some((f) => key.includes(f));
  const manifest = await loadManifest(MANIFEST_PATH);
  const arxiv = manifest.arxiv.filter((a) => wanted(a.id));
  const docs = manifest.documents.filter((d) => wanted(d.slug));

  const meta = await resolveMeta(arxiv.map((a) => a.id));
  const failures: string[] = [];

  for (const entry of arxiv) {
    const m = meta.get(entry.id);
    if (!m) {
      failures.push(`${entry.id}: not found on arXiv`);
      continue;
    }
    const base = join(rawDir(entry.domain), arxivSlug(entry.id, m.title));
    const pdf = await downloadFile(`${ARXIV_PDF}/${entry.id}${m.version}`, `${base}.pdf`, "pdf");
    report(entry.id, pdf);
    if (pdf.status === "failed") failures.push(`${entry.id}: ${pdf.error}`);
    else report(entry.id, await pdfToMarkdown(`${base}.pdf`, `${base}.md`));
    if (pdf.status === "downloaded") await sleep(ARXIV_DELAY_MS);
  }

  for (const doc of docs) {
    const base = join(rawDir(doc.domain), doc.slug);
    const out = await downloadFile(doc.url, `${base}.${doc.format}`, doc.format);
    report(doc.slug, out);
    if (out.status === "failed") failures.push(`${doc.slug}: ${out.error}`);
    else if (doc.format === "pdf") report(doc.slug, await pdfToMarkdown(`${base}.pdf`, `${base}.md`));
  }

  if (manifest.manual.length > 0 && filters.length === 0) {
    console.log("\nManual downloads required (blocked for automated clients):");
    for (const m of manifest.manual) console.log(`  • ${m.title}\n    ${m.url} — ${m.reason}`);
  }
  if (failures.length > 0) {
    console.error(`\n${failures.length} failure(s):\n  ${failures.join("\n  ")}`);
    return 1;
  }
  console.log("\nAll papers fetched.");
  return 0;
}

main()
  .then((code) => process.exit(code))
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  });
