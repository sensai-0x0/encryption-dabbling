import { describe, expect, test } from "bun:test";
import { arxivSlug, kebab, rawDir } from "./paths";

describe("kebab", () => {
  test("lowercases, strips punctuation and TeX, caps word count", () => {
    expect(kebab("The Supersingular Isogeny Problem in Time and Memory $p^{1/3+o(1)}$, Unconditionally")).toBe(
      "the-supersingular-isogeny-problem-in-time-and-memory",
    );
  });
  test("strips diacritics", () => {
    expect(kebab("Schrödinger")).toBe("schrodinger");
  });
});

describe("arxivSlug", () => {
  test("prefixes id", () => expect(arxivSlug("2609.11882", "From Specs to Apps")).toBe("2609.11882-from-specs-to-apps"));
  test("falls back to id when title empty", () => expect(arxivSlug("2609.11882", "$x$")).toBe("2609.11882"));
});

describe("rawDir", () => {
  test("nests raw under domain", () => expect(rawDir("protocols/signal")).toBe("research/protocols/signal/raw"));
  test("rejects traversal", () => expect(() => rawDir("../etc")).toThrow());
});
