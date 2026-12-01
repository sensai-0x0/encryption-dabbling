import { describe, expect, test } from "bun:test";
import { loadManifest, parseManifest } from "./manifest";
import { MANIFEST_PATH } from "./paths";

const base = { arxiv: [], documents: [], manual: [], repos: [] };

describe("parseManifest", () => {
  test("accepts the committed research manifest", async () => {
    const m = await loadManifest(MANIFEST_PATH);
    expect(m.arxiv.length).toBeGreaterThan(0);
  });

  test("rejects versioned arXiv ids", () => {
    expect(() => parseManifest({ ...base, arxiv: [{ id: "2601.00001v2", domain: "x", topic: "y" }] })).toThrow(
      /arXiv id/,
    );
  });

  test("rejects duplicate arXiv ids", () => {
    const e = { id: "2601.00001", domain: "x", topic: "y" };
    expect(() => parseManifest({ ...base, arxiv: [e, e] })).toThrow(/duplicate arXiv id/);
  });

  test("rejects non-GitHub repos", () => {
    const repo = { name: "x", url: "https://example.com/x", why: "y", clone: true };
    expect(() => parseManifest({ ...base, repos: [repo] })).toThrow();
  });
});
