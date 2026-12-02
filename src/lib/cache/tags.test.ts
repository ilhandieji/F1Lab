import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CACHE_TAGS, entityTag, isKnownCacheTag } from "./tags.ts";

describe("isKnownCacheTag", () => {
  it("accepts the shared tags and entity tags", () => {
    assert.equal(isKnownCacheTag(CACHE_TAGS.f1db), true);
    assert.equal(isKnownCacheTag(entityTag.driver("max-verstappen")), true);
    assert.equal(isKnownCacheTag(entityTag.race(1150)), true);
    assert.equal(isKnownCacheTag(entityTag.season(2026)), true);
  });
  it("rejects anything else", () => {
    assert.equal(isKnownCacheTag("driver:Max Verstappen"), false);
    assert.equal(isKnownCacheTag("season:abc"), false);
    assert.equal(isKnownCacheTag("random"), false);
  });
});
