import { describe, expect, test } from "bun:test";
import { parseArxivFeed } from "./arxiv";

const FEED = `<?xml version="1.0"?><feed xmlns="http://www.w3.org/2005/Atom">
<entry><id>http://arxiv.org/abs/2609.11882v2</id><title>From Specs to
  Apps</title><published>2026-09-10T00:00:00Z</published><summary> Abstract  text </summary>
<author><name>A. One</name></author><author><name>B. Two</name></author>
<category term="cs.CR"/><category term="cs.LO"/></entry>
<entry><id>http://arxiv.org/api/errors#bad_id</id><title>Error</title></entry>
</feed>`;

describe("parseArxivFeed", () => {
  test("extracts id, version, authors, categories and squashes whitespace", () => {
    const [m, ...rest] = parseArxivFeed(FEED);
    expect(rest).toHaveLength(0);
    expect(m).toEqual({
      id: "2609.11882",
      version: "v2",
      title: "From Specs to Apps",
      authors: ["A. One", "B. Two"],
      published: "2026-09-10T00:00:00Z",
      categories: ["cs.CR", "cs.LO"],
      summary: "Abstract text",
    });
  });
  test("handles a single-author entry", () => {
    const xml = FEED.replace("<author><name>B. Two</name></author>", "");
    expect(parseArxivFeed(xml)[0]?.authors).toEqual(["A. One"]);
  });
});
