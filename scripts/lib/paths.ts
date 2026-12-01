import { join } from "node:path";

export const RESEARCH_DIR = "research";
export const MANIFEST_PATH = join(RESEARCH_DIR, "manifest.json");
export const META_CACHE_PATH = join(RESEARCH_DIR, ".meta", "arxiv.json");
export const INDEX_PATH = join(RESEARCH_DIR, "INDEX.md");
export const REPOS_DIR = join(RESEARCH_DIR, "repos");

const MAX_SLUG_WORDS = 8;

/** Kebab-case a title into a filesystem-safe slug fragment. */
export function kebab(title: string, maxWords = MAX_SLUG_WORDS): string {
  return title
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\$[^$]*\$/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, maxWords)
    .join("-");
}

/** Slug for an arXiv paper: "<id>-<kebab title>", stable across formats. */
export function arxivSlug(id: string, title: string): string {
  const tail = kebab(title);
  return tail ? `${id}-${tail}` : id;
}

/** raw/ folder for a domain, matching the /download-papers + /decompose-research convention. */
export function rawDir(domain: string): string {
  if (domain.includes("..") || domain.startsWith("/")) throw new Error(`Unsafe domain path: ${domain}`);
  return join(RESEARCH_DIR, domain, "raw");
}
