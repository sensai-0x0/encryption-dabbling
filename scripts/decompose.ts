/**
 * /decompose-research scaffolder. For every research/<domain>/raw/ folder, writes
 * processed/<slug>.md with frontmatter, verbatim abstract and verbatim references,
 * leaving TODO markers for parts a reader must write (summary, missing metadata).
 * Also writes raw/<slug>.txt (reading-order text, gitignored) for readers.
 *
 *   bun run decompose            # scaffold missing digests
 *   bun run decompose --force    # rebuild scaffolds (OVERWRITES written summaries)
 *   bun run decompose --check    # list digests with outstanding TODOs; exit 1 if any
 */
import { mkdir, readdir } from "node:fs/promises";
import { basename, dirname, join } from "node:path";
import type { ArxivMeta } from "./lib/arxiv";
import { extractReferenceBlock, findAbstract, pendingTodos, renderDigest, splitReferences } from "./lib/decompose";
import { loadManifest, type Manifest } from "./lib/manifest";
import { MANIFEST_PATH, META_CACHE_PATH, RESEARCH_DIR } from "./lib/paths";

const ARXIV_SLUG = /^(\d{4}\.\d{4,5})-/;

async function findRawDirs(root: string): Promise<string[]> {
  const entries = await readdir(root, { withFileTypes: true, recursive: true });
  return entries
    .filter((e) => e.isDirectory() && e.name === "raw" && !join(e.parentPath, e.name).includes("/repos/"))
    .map((e) => join(e.parentPath, e.name))
    .sort();
}

/** One source per slug: a PDF wins over its pdftotext .md sibling; standalone .md files are sources. */
async function listSources(raw: string): Promise<{ slug: string; file: string }[]> {
  const files = (await readdir(raw)).filter((f) => /\.(pdf|md|markdown|txt)$/.test(f));
  const pdfSlugs = new Set(files.filter((f) => f.endsWith(".pdf")).map((f) => f.slice(0, -4)));
  return files
    .filter((f) => f.endsWith(".pdf") || (/\.(md|markdown)$/.test(f) && !pdfSlugs.has(f.replace(/\.(md|markdown)$/, ""))))
    .map((f) => ({ slug: f.replace(/\.(pdf|md|markdown)$/, ""), file: f }));
}

async function extractText(path: string): Promise<string> {
  if (!path.endsWith(".pdf")) return Bun.file(path).text();
  const proc = Bun.spawn(["pdftotext", "-enc", "UTF-8", path, "-"], { stdout: "pipe", stderr: "ignore" });
  const text = await new Response(proc.stdout).text();
  if ((await proc.exited) !== 0) throw new Error(`pdftotext failed for ${path}`);
  return text;
}

function describe(slug: string, file: string, raw: string, manifest: Manifest, meta: ReadonlyMap<string, ArxivMeta>, text: string) {
  const domain = dirname(raw).slice(RESEARCH_DIR.length + 1);
  const base = { sourceFile: `raw/${file}`, processedDate: new Date().toISOString().slice(0, 10) };
  const id = ARXIV_SLUG.exec(slug)?.[1] ?? /arxiv-(\d{4}\.\d{4,5})/.exec(slug)?.[1];
  const m = id ? meta.get(id) : undefined;
  const entry = id ? manifest.arxiv.find((a) => a.id === id) : undefined;
  if (m) {
    return {
      ...base,
      title: m.title,
      authors: m.authors,
      year: m.published.slice(0, 4),
      sourceUrl: `https://arxiv.org/abs/${m.id}${m.version}`,
      type: "preprint" as const,
      tags: [...new Set([entry?.topic ?? domain.split("/").at(-1)!, ...m.categories])],
      abstract: m.summary,
    };
  }
  const doc = manifest.documents.find((d) => d.slug === slug);
  return {
    ...base,
    title: doc?.title ?? slug,
    authors: null,
    year: "unknown",
    sourceUrl: doc?.url ?? "unknown",
    type: (domain.endsWith("standards") || domain.includes("protocols") ? "specification" : "report") as "specification" | "report",
    tags: domain.split("/"),
    abstract: findAbstract(text),
  };
}

async function loadMeta(): Promise<ReadonlyMap<string, ArxivMeta>> {
  const f = Bun.file(META_CACHE_PATH);
  const records: ArxivMeta[] = (await f.exists()) ? await f.json() : [];
  return new Map(records.map((r) => [r.id, r]));
}

async function check(rawDirs: readonly string[]): Promise<number> {
  let pending = 0;
  let total = 0;
  for (const raw of rawDirs) {
    for (const { slug } of await listSources(raw)) {
      total++;
      const out = join(dirname(raw), "processed", `${slug}.md`);
      const f = Bun.file(out);
      const todos = (await f.exists()) ? pendingTodos(await f.text()) : ["missing"];
      if (todos.length) {
        pending++;
        console.log(`warn  ${out}: ${todos.join(", ")}`);
      }
    }
  }
  console.log(`\n${total - pending}/${total} digests complete, ${pending} pending`);
  return pending ? 1 : 0;
}

async function main(): Promise<number> {
  const args = new Set(process.argv.slice(2));
  const rawDirs = await findRawDirs(RESEARCH_DIR);
  if (args.has("--check")) return check(rawDirs);

  const [manifest, meta] = await Promise.all([loadManifest(MANIFEST_PATH), loadMeta()]);
  const counts = { processed: 0, skipped: 0, warn: 0 };
  for (const raw of rawDirs) {
    const outDir = join(dirname(raw), "processed");
    await mkdir(outDir, { recursive: true });
    for (const { slug, file } of await listSources(raw)) {
      const out = join(outDir, `${slug}.md`);
      if (!args.has("--force") && (await Bun.file(out).exists())) {
        counts.skipped++;
        console.log(`skipped    ${out}`);
        continue;
      }
      try {
        const text = await extractText(join(raw, file));
        if (file.endsWith(".pdf")) await Bun.write(join(raw, `${slug}.txt`), text);
        const info = describe(slug, file, raw, manifest, meta, text);
        const references = splitReferences(extractReferenceBlock(text));
        await Bun.write(out, renderDigest({ ...info, references }));
        counts.processed++;
        console.log(`processed  ${out} (${references.length} refs${info.abstract ? "" : ", no abstract"})`);
      } catch (err) {
        counts.warn++;
        console.error(`warn       ${basename(file)}: ${err instanceof Error ? err.message : err}`);
      }
    }
  }
  console.log(`\nprocessed ${counts.processed} / skipped ${counts.skipped} / warned ${counts.warn}`);
  return counts.warn ? 1 : 0;
}

main()
  .then((code) => process.exit(code))
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  });
