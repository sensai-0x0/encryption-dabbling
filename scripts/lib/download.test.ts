import { describe, expect, test } from "bun:test";
import { isPdf } from "./download";

describe("isPdf", () => {
  test("detects PDF magic bytes", () => expect(isPdf(new TextEncoder().encode("%PDF-1.7\n..."))).toBe(true));
  test("rejects HTML error pages", () => expect(isPdf(new TextEncoder().encode("<!doctype html>"))).toBe(false));
  test("rejects short buffers", () => expect(isPdf(new Uint8Array([0x25]))).toBe(false));
});
