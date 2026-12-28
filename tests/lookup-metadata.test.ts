import assert from "node:assert/strict";
import test from "node:test";
import { metadata } from "../src/app/lookup/layout";

test("lookup search and social snippets describe vehicle-number input and specifications", () => {
  assert.equal(metadata.alternates?.canonical, "/lookup");
  for (const card of [metadata, metadata.openGraph, metadata.twitter]) {
    assert.match(String(card?.title), /차량번호.*제원/);
    assert.match(card?.description ?? "", /차량번호.*배기량.*연비/);
    assert.doesNotMatch([card?.title, card?.description].join(" "), /모델명|키워드|시세|출고가/);
  }
});
