import { test } from "node:test";
import assert from "node:assert/strict";
import { drone, point } from "../src/lib/inventory.ts";

const input = {
  model: " Test ",
  description: "Descriere",
  category: "Foto",
  autonomy_minutes: "30",
  weight_kg: "0,249",
  hourly_price_mdl: "150,50",
};
test("Greutatea și tariful acceptă virgula și punctul", () => {
  const result = drone.parse(input);
  assert.equal(result.model, "Test");
  assert.equal(result.weight_kg, 0.249);
  assert.equal(result.hourly_price_mdl, 150.5);
  assert.deepEqual(
    result,
    drone.parse({ ...input, weight_kg: "0.249", hourly_price_mdl: "150.50" }),
  );
});
test("Validarea respinge specificațiile invalide înainte de inserare", () => {
  for (const patch of [
    { model: " " },
    { weight_kg: "0,0001" },
    { weight_kg: "-1" },
    { weight_kg: "100000" },
    { hourly_price_mdl: "0" },
    { hourly_price_mdl: "1,009" },
    { hourly_price_mdl: "1.200,50" },
    { autonomy_minutes: "0" },
    { autonomy_minutes: "1.2" },
  ])
    assert.equal(drone.safeParse({ ...input, ...patch }).success, false);
  assert.equal(
    point.safeParse({ name: "Test", city: "Test", address: " " }).success,
    false,
  );
});
