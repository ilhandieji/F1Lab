import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { assertCommonsUploadUrl, claimFiles, creditText, isAcceptedLicense, qualityScore, stripHtml } from "./commons-lib.mjs";

describe("isAcceptedLicense", () => {
  it("accepts free licences", () => {
    for (const name of ["CC BY-SA 4.0", "CC BY 2.0", "CC0", "Public domain", "PD-textlogo", "CC BY-SA 3.0 de"]) {
      assert.equal(isAcceptedLicense(name), true, name);
    }
  });
  it("rejects restrictive or unknown licences", () => {
    for (const name of ["CC BY-NC-SA 2.0", "CC BY-ND 4.0", "Fair use", "Non-free logo", "", "All rights reserved"]) {
      assert.equal(isAcceptedLicense(name), false, name);
    }
  });
});

describe("stripHtml", () => {
  it("keeps the artist name", () => {
    assert.equal(stripHtml('<a href="//commons.wikimedia.org/wiki/User:X">Jen &amp; Ray</a>'), "Jen & Ray");
  });
});

describe("creditText", () => {
  it("names author, licence and file", () => {
    assert.equal(
      creditText({ author: "Jen Ray", license: "CC BY-SA 4.0", fileTitle: "File:A.jpg" }),
      "Jen Ray · CC BY-SA 4.0 · Wikimedia Commons (A.jpg)",
    );
  });
});

describe("claimFiles", () => {
  it("reads values, P585 years and skips deprecated claims", () => {
    const entity = {
      claims: {
        P18: [
          { rank: "normal", mainsnak: { datavalue: { value: "A.jpg" } }, qualifiers: { P585: [{ datavalue: { value: { time: "+2019-00-00T00:00:00Z" } } }] } },
          { rank: "deprecated", mainsnak: { datavalue: { value: "B.jpg" } } },
          { rank: "preferred", mainsnak: { datavalue: { value: "C.jpg" } } },
        ],
      },
    };
    assert.deepEqual(claimFiles(entity, "P18"), [
      { file: "File:A.jpg", year: "2019", preferred: false },
      { file: "File:C.jpg", year: null, preferred: true },
    ]);
  });
});

describe("qualityScore", () => {
  it("prefers larger portrait-oriented, preferred-rank images", () => {
    const tall = qualityScore({ width: 800, height: 1000, role: "portrait", preferredRank: true });
    const wide = qualityScore({ width: 1000, height: 800, role: "portrait", preferredRank: false });
    assert.ok(tall > wide);
    assert.equal(qualityScore({ width: 0, height: 0, role: "portrait" }), 0);
  });
});

describe("assertCommonsUploadUrl", () => {
  it("accepts Commons upload URLs and rejects other hosts", () => {
    const ok = "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/X.jpg/960px-X.jpg";
    assert.equal(assertCommonsUploadUrl(ok), ok);
    assert.throws(() => assertCommonsUploadUrl("https://evil.example/wikipedia/commons/x.jpg"));
    assert.throws(() => assertCommonsUploadUrl("http://upload.wikimedia.org/wikipedia/commons/x.jpg"));
  });
});
