import { test } from "node:test";
import assert from "node:assert/strict";
import { displayPrice } from "./money";

test("converts base KWD without altering base amounts", () => {
  assert.equal(displayPrice(399.9, "USD", 3.2091, "ar"), "1283.32 USD");
  assert.equal(displayPrice(399.9, "KWD", 3.2091, "ar"), "399.900 د.ك");
  assert.equal(displayPrice(399.9, "KWD", 3.2091, "en"), "399.900 KWD");
  assert.equal(displayPrice(0, "USD", 3.2091, "en"), "0.00 USD");
  assert.equal(displayPrice(399.9, "USD", undefined, "en"), "— USD");
  assert.equal(displayPrice(399.9, "USD", -1, "en"), "— USD");
});
