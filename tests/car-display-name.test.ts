import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { carDisplayName } from "../src/lib/metadata";

describe("carDisplayName", () => {
  it("does not duplicate a brand already in the model name", () => {
    assert.equal(carDisplayName("볼보", "볼보 XC40"), "볼보 XC40");
    assert.equal(carDisplayName("제네시스", "제네시스 GV80"), "제네시스 GV80");
    assert.equal(carDisplayName("BMW", "BMW i4"), "BMW i4");
  });
  it("prefixes the brand when the model name lacks it", () => {
    assert.equal(carDisplayName("현대", "캐스퍼"), "현대 캐스퍼");
    assert.equal(carDisplayName("메르세데스-벤츠", "S-클래스"), "메르세데스-벤츠 S-클래스");
  });
});
