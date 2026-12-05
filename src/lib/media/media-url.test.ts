import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { commonsThumbUrl, isCommonsUrl } from "./media-url.ts";

const thumb =
  "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2d/YasMarina1.jpeg/960px-YasMarina1.jpeg?utm_source=commons.wikimedia.org";

describe("commonsThumbUrl", () => {
  it("swaps the width for the next standard step and drops tracking parameters", () => {
    assert.equal(
      commonsThumbUrl(thumb, 96),
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2d/YasMarina1.jpeg/120px-YasMarina1.jpeg",
    );
    assert.match(commonsThumbUrl(thumb, 400), /\/500px-YasMarina1\.jpeg$/);
    assert.match(commonsThumbUrl(thumb, 5000), /\/1920px-/);
  });
  it("leaves other URLs alone", () => {
    assert.equal(commonsThumbUrl("https://example.com/a.webp", 96), "https://example.com/a.webp");
  });
});

describe("isCommonsUrl", () => {
  it("detects Wikimedia hosts", () => {
    assert.equal(isCommonsUrl(thumb), true);
    assert.equal(isCommonsUrl("https://dieji.example/drivers/x.webp"), false);
    assert.equal(isCommonsUrl(null), false);
  });
});
