import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { chunk, enwikiTitleFromUrl, trimSummary } from "./wiki-lib.mjs";

describe("enwikiTitleFromUrl", () => {
  it("decodes titles", () => {
    assert.equal(enwikiTitleFromUrl("http://en.wikipedia.org/wiki/Kimi_R%C3%A4ikk%C3%B6nen"), "Kimi Räikkönen");
  });
  it("ignores other wikis and junk", () => {
    assert.equal(enwikiTitleFromUrl("https://de.wikipedia.org/wiki/X"), null);
    assert.equal(enwikiTitleFromUrl(""), null);
  });
});

describe("chunk", () => {
  it("splits evenly with a remainder", () => {
    assert.deepEqual(chunk([1, 2, 3, 4, 5], 2), [[1, 2], [3, 4], [5]]);
  });
});

describe("trimSummary", () => {
  it("keeps short text and cuts long text at a sentence", () => {
    assert.equal(trimSummary("One. Two."), "One. Two.");
    const long = `${"a".repeat(60)}. ${"b".repeat(60)}.`;
    assert.equal(trimSummary(long, 100), `${"a".repeat(60)}.`);
  });
});
