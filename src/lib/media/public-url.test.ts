import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { countryFlagUrl, mediaObjectUrl } from "./public-url.ts";

const original = process.env.NEXT_PUBLIC_DRIVER_IMAGE_BASE_URL;

describe("public media URLs", () => {
  afterEach(() => {
    process.env.NEXT_PUBLIC_DRIVER_IMAGE_BASE_URL = original;
  });

  it("joins the base and key with one slash", () => {
    process.env.NEXT_PUBLIC_DRIVER_IMAGE_BASE_URL = " https://media.example/ ";
    assert.equal(mediaObjectUrl("/drivers/x.webp"), "https://media.example/drivers/x.webp");
  });

  it("returns null without a base or key", () => {
    process.env.NEXT_PUBLIC_DRIVER_IMAGE_BASE_URL = "";
    assert.equal(mediaObjectUrl("drivers/x.webp"), null);
    process.env.NEXT_PUBLIC_DRIVER_IMAGE_BASE_URL = "https://media.example";
    assert.equal(mediaObjectUrl("  "), null);
  });

  it("builds flag URLs for two-letter codes only", () => {
    process.env.NEXT_PUBLIC_DRIVER_IMAGE_BASE_URL = "https://media.example";
    assert.equal(countryFlagUrl("NL"), "https://media.example/flags/nl.svg");
    assert.equal(countryFlagUrl("../x"), null);
    assert.equal(countryFlagUrl(null), null);
  });
});
