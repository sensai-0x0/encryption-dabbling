/**
 * Pure helpers for /decompose-research: turn extracted paper text into the
 * mechanical parts of a processed/ digest (frontmatter, verbatim abstract,
 * verbatim references). Summaries are written by a reader, never generated here.
 */

export const SUMMARY_TODO = "<!-- TODO(summary): read the source and write a grounded summary -->";
export const ABSTRACT_TODO =
  "<!-- TODO(abstract): no abstract found; write 'Abstract (synthesized — no explicit abstract in source)' followed by 3–5 sentences -->";
export const METADATA_TODO = "<!-- TODO(metadata): fill authors/year from the title page; use unknown if absent -->";

const REF_HEADING = /^\s*(?:[0-9]+\.?\s+|[A-Z]\.?\s+)?(References|R ?EFERENCES|Bibliography|B ?IBLIOGRAPHY|Works Cited|Literature Cited)\s*$/;
const STOP_HEADING = /^\s*(?:(?:Appendix|APPENDIX|Appendices|APPENDICES|Supplementary)\b.*|[A-H]\s{1,4}[A-Z][A-Za-z ,:-]{3,80})\s*$/;
const ENTRY_START = /^\s*(\[[^\]\s][^\]]{0,24}\]|\d{1,3}\.\s)/;
const MAX_REF_CHARS = 60_000;

export interface DigestInput {
  readonly title: string;
  readonly authors: readonly string[] | null; // null → unknown, flagged for a reader
  readonly year: string;
  readonly sourceFile: string;
  readonly sourceUrl: string;
  readonly type: "paper" | "preprint" | "report" | "notes" | "specification";
  readonly tags: readonly string[];
  readonly processedDate: string;
  readonly abstract: string | null;
  readonly references: readonly string[];
}

/** Locate the reference section: the LAST matching heading, ending at an appendix heading. */
export function extractReferenceBlock(text: string): string[] {
  const lines = text.replace(/\f/g, "\n").split("\n");
  const start = lines.findLastIndex((l) => REF_HEADING.test(l));
  if (start < 0) return [];
  const body = lines.slice(start + 1);
  const stop = body.findIndex((l, i) => i > 3 && STOP_HEADING.test(l));
  return (stop < 0 ? body : body.slice(0, stop)).map((l) => l.trim());
}

/** Split reference lines into entries; markers like [12], [AOV26] or "12." start a new entry. */
export function splitReferences(lines: readonly string[]): string[] {
  const entries = lines.reduce<string[][]>((acc, line) => {
    if (line === "" || /^\d{1,3}$/.test(line)) return acc.length && acc.at(-1)!.length ? [...acc, []] : acc; // blank or bare page number
    const isStart = ENTRY_START.test(line);
    if (isStart || acc.length === 0) return [...acc.filter((e) => e.length), [line]];
    return [...acc.slice(0, -1), [...acc.at(-1)!, line]];
  }, []);
  const joined = entries
    .filter((e) => e.length)
    .map((e) => e.join(" ").replace(/(\w)- (\w)/g, "$1$2").replace(/\s+/g, " ").trim());
  // A bare marker line ("[AOV26]") followed by its text becomes one entry.
  const merged = joined.reduce<string[]>(
    (acc, e) => (acc.length && /^\[[^\]]+\]$/.test(acc.at(-1)!) ? [...acc.slice(0, -1), `${acc.at(-1)} ${e}`] : [...acc, e]),
    [],
  );
  let total = 0;
  return merged.filter((e) => (total += e.length) <= MAX_REF_CHARS);
}

/** Find an explicit abstract in extracted text (for non-arXiv documents). */
export function findAbstract(text: string): string | null {
  const m = /^\s*(?:Abstract|ABSTRACT)[.:—-]?\s*\n?([\s\S]{80,3000}?)\n\s*\n\s*(?:\d+\.?\s+|I\.\s+)?(?:Introduction|INTRODUCTION|Keywords|Index Terms)/m.exec(text);
  return m?.[1] ? m[1].replace(/(\w)-\n(\w)/g, "$1$2").replace(/\s+/g, " ").trim() : null;
}

const yamlString = (s: string) => JSON.stringify(s);
const yamlList = (xs: readonly string[]) => `[${xs.map(yamlString).join(", ")}]`;

export function renderDigest(d: DigestInput): string {
  const refs = d.references.length
    ? d.references.map((r, i) => `${i + 1}. ${r.replace(/^\d{1,3}\.\s+/, "")}`).join("\n")
    : "none found (no reference section detected in the extracted text) <!-- TODO(citations): verify manually -->";
  return [
    "---",
    `title: ${yamlString(d.title)}`,
    `authors: ${yamlList(d.authors ?? [])}`,
    `year: ${d.year}`,
    `source_file: ${yamlString(d.sourceFile)}`,
    `source_url: ${yamlString(d.sourceUrl)}`,
    `type: ${yamlString(d.type)}`,
    `tags: ${yamlList(d.tags)}`,
    `processed_date: ${yamlString(d.processedDate)}`,
    "---",
    ...(d.authors === null ? ["", METADATA_TODO] : []),
    "",
    "## Abstract",
    "",
    d.abstract ?? ABSTRACT_TODO,
    "",
    "## Summary",
    "",
    SUMMARY_TODO,
    "",
    "## Citations",
    "",
    refs,
    "",
  ].join("\n");
}

/** Remaining reader TODOs in a digest (empty → complete). */
export function pendingTodos(markdown: string): string[] {
  return [...markdown.matchAll(/<!-- TODO\((\w+)\)/g)].map((m) => m[1]!);
}
