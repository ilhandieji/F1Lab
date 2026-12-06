import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { adjacentCareerYears, careerHref, firstParam, parseCareerTab, parseSeasonParam, resolveCareerSeason } from "./career.ts";

describe("careerHref", () => {
  it("builds driver and constructor URLs and leaves the default tab out", () => {
    assert.equal(careerHref("driver", "max-verstappen"), "/driver/max-verstappen");
    assert.equal(careerHref("driver", "max-verstappen", 2021, "season"), "/driver/max-verstappen?season=2021");
    assert.equal(careerHref("constructor", "ferrari", 2004, "races"), "/constructor/ferrari?season=2004&tab=races");
  });
});

describe("search param parsing", () => {
  it("takes the first of repeated params", () => {
    assert.equal(firstParam(["races", "season"]), "races");
    assert.equal(firstParam(null), undefined);
  });

  it("accepts known tabs only", () => {
    assert.equal(parseCareerTab("races"), "races");
    assert.equal(parseCareerTab("admin"), "season");
    assert.equal(parseCareerTab(undefined), "season");
  });

  it("accepts four-digit seasons only", () => {
    assert.equal(parseSeasonParam("2021"), 2021);
    assert.equal(parseSeasonParam(["1988"]), 1988);
    assert.equal(parseSeasonParam("21"), null);
    assert.equal(parseSeasonParam("2021x"), null);
  });
});

describe("career seasons", () => {
  const profile = { careerYears: [2015, 2016, 2018], defaultSeason: 2018 };

  it("keeps a season from the career and falls back to the default", () => {
    assert.equal(resolveCareerSeason(profile, 2016), 2016);
    assert.equal(resolveCareerSeason(profile, 2017), 2018);
    assert.equal(resolveCareerSeason(profile, null), 2018);
  });

  it("finds the neighbouring career seasons, skipping gaps", () => {
    assert.deepEqual(adjacentCareerYears(profile.careerYears, 2016), { previous: 2015, next: 2018 });
    assert.deepEqual(adjacentCareerYears(profile.careerYears, 2015), { previous: null, next: 2016 });
    assert.deepEqual(adjacentCareerYears(profile.careerYears, 2017), { previous: null, next: null });
  });
});
