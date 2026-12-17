import { test } from "node:test";
import assert from "node:assert/strict";
import { strike } from "../public/arena/strikes.js";

test("sem dano, nenhum golpe é exibido", () => {
  assert.equal(strike(0), null);
  assert.equal(strike(undefined), null);
});
test("os limites do golpe usam o dano acumulado da jogada", () => {
  for (const [total, expected] of [
    [1, "Patada"],
    [4, "Patada"],
    [5, "Garrafada"],
    [9, "Garrafada"],
    [10, "Marretada"],
    [28, "Marretada"],
  ])
    assert.equal(strike(total), expected);
});
