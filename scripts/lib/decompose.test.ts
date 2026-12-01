import { describe, expect, test } from "bun:test";
import { extractReferenceBlock, findAbstract, pendingTodos, renderDigest, splitReferences } from "./decompose";

const PAPER = `Title\n\nAbstract\nWe study things in a way that is long enough to count as an abstract for the parser to accept it fine.\n\n1 Introduction\nBody mentions References inline.\n\nReferences\n[1] A. Author. A paper\ntitle. J. Crypto, 2020.\n[2] B. Author. Another. 2021.\n\nAppendix A Proofs\nproof text`;

describe("extractReferenceBlock", () => {
  test("starts at the heading and stops at the appendix", () => {
    const block = extractReferenceBlock(PAPER);
    expect(block[0]).toBe("[1] A. Author. A paper");
    expect(block.join(" ")).not.toContain("proof text");
  });
  test("accepts numbered headings", () => {
    expect(extractReferenceBlock("x\n7. References\n[1] Ref.")).toEqual(["[1] Ref."]);
  });
  test("accepts IEEE small-caps split headings", () => {
    expect(extractReferenceBlock("x\nR EFERENCES\n[1] Ref.")).toEqual(["[1] Ref."]);
  });
  test("returns [] without a heading", () => expect(extractReferenceBlock("no refs here")).toEqual([]));
});

describe("splitReferences", () => {
  test("joins wrapped lines per marker", () => {
    expect(splitReferences(extractReferenceBlock(PAPER))).toEqual([
      "[1] A. Author. A paper title. J. Crypto, 2020.",
      "[2] B. Author. Another. 2021.",
    ]);
  });
  test("merges a bare alpha marker with its following paragraph", () => {
    expect(splitReferences(["[AOV26]", "", "Y. Aubry. Minimal degree", "isogeny, 2026."])).toEqual([
      "[AOV26] Y. Aubry. Minimal degree isogeny, 2026.",
    ]);
  });
  test("de-hyphenates line breaks", () => {
    expect(splitReferences(["[1] crypto-", "graphy"])).toEqual(["[1] cryptography"]);
  });
});

describe("findAbstract", () => {
  test("finds an abstract before the introduction", () => {
    expect(findAbstract(PAPER)).toStartWith("We study things");
  });
  test("returns null when absent", () => expect(findAbstract("1 Introduction\nhello")).toBeNull());
});

describe("renderDigest / pendingTodos", () => {
  const base = {
    title: 'A "quoted" title',
    authors: ["A"],
    year: "2026",
    sourceFile: "raw/x.pdf",
    sourceUrl: "https://arxiv.org/abs/1",
    type: "preprint" as const,
    tags: ["t"],
    processedDate: "2026-12-01",
    abstract: "Abs.",
    references: ["[1] R."],
  };
  test("escapes YAML strings and leaves only the summary TODO", () => {
    const md = renderDigest(base);
    expect(md).toContain('title: "A \\"quoted\\" title"');
    expect(pendingTodos(md)).toEqual(["summary"]);
  });
  test("flags unknown authors, missing abstract and missing citations", () => {
    const md = renderDigest({ ...base, authors: null, abstract: null, references: [] });
    expect(pendingTodos(md).sort()).toEqual(["abstract", "citations", "metadata", "summary"]);
  });
});
