import { XMLParser } from "fast-xml-parser";
import { z } from "zod";

export const ARXIV_API = "https://export.arxiv.org/api/query";
export const ARXIV_PDF = "https://export.arxiv.org/pdf";
/** arXiv asks automated clients to wait ≥3s between requests. */
export const ARXIV_DELAY_MS = 3_100;
const BATCH_SIZE = 50;

export const ArxivMetaSchema = z.object({
  id: z.string(),
  version: z.string(),
  title: z.string(),
  authors: z.array(z.string()),
  published: z.string(),
  categories: z.array(z.string()),
  summary: z.string(),
});
export type ArxivMeta = z.infer<typeof ArxivMetaSchema>;

const squash = (s: unknown): string => String(s ?? "").replace(/\s+/g, " ").trim();
const asArray = <T>(x: T | T[] | undefined): T[] => (x === undefined ? [] : Array.isArray(x) ? x : [x]);

/** Parse an arXiv Atom feed into validated metadata records. */
export function parseArxivFeed(xml: string): ArxivMeta[] {
  const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@" });
  const doc = parser.parse(xml);
  const entries = asArray(doc?.feed?.entry);
  return entries.flatMap((e: any) => {
    const match = /abs\/(\d{4}\.\d{4,5})(v\d+)?$/.exec(squash(e.id));
    if (!match) return []; // arXiv returns an error entry for unknown ids
    const record = {
      id: match[1],
      version: match[2] ?? "v1",
      title: squash(e.title),
      authors: asArray(e.author).map((a: any) => squash(a?.name)),
      published: squash(e.published),
      categories: asArray(e.category).map((c: any) => squash(c?.["@term"])),
      summary: squash(e.summary),
    };
    return [ArxivMetaSchema.parse(record)];
  });
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Fetch metadata for many ids, batched and rate-limited. */
export async function fetchArxivMeta(ids: readonly string[]): Promise<ArxivMeta[]> {
  const out: ArxivMeta[] = [];
  for (let i = 0; i < ids.length; i += BATCH_SIZE) {
    const batch = ids.slice(i, i + BATCH_SIZE);
    const url = `${ARXIV_API}?id_list=${batch.join(",")}&max_results=${batch.length}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`arXiv metadata request failed: HTTP ${res.status} for ${url}`);
    out.push(...parseArxivFeed(await res.text()));
    if (i + BATCH_SIZE < ids.length) await sleep(ARXIV_DELAY_MS);
  }
  return out;
}
