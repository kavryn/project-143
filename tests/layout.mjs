import { strict as assert } from "node:assert";
import { rooms, blocked, walls, area, W, D, steps, stoves } from "../src/model.ts";
assert.equal(area, "109.4");
assert.equal(rooms.length, 8);
// Survey room areas leave out the floor under stoves.
for (const { name, area, clear: c } of rooms) {
  const inside = (s) =>
    s.x >= c.x && s.z >= c.z && s.x + s.w <= c.x + c.w && s.z + s.d <= c.z + c.d;
  const free =
    c.w * c.d -
    stoves.filter(inside).reduce((n, s) => n + s.w * s.d, 0);
  assert.ok(Math.abs(free - area) < 0.05, name + " area " + free.toFixed(2));
}
for (const a of walls) {
  let end = a.start;
  for (const o of a.holes) {
    assert.ok(o.c - o.w / 2 > end && o.c + o.w / 2 < a.end);
    end = o.c + o.w / 2;
    const [x, z] = a.v ? [a.p, o.c] : [o.c, a.p];
    assert.equal(blocked(x, z, false), o.kind !== "door");
  }
}
assert.equal(steps.length, 3);
for (const hasFurniture of [false, true]) {
  const grid = 20;
  const queue = [[165, 106]],
    seen = new Set();
  const hash = (x, z) => x * 1000 + z;
  for (const [x, z] of queue) {
    for (const [i, j] of [
      [x - 1, z],
      [x + 1, z],
      [x, z + 1],
      [x, z - 1],
    ]) {
      const k = hash(i, j);
      if (seen.has(k) || blocked(i / grid, j / grid, hasFurniture)) continue;
      assert.ok(i > 0 && j > 0 && i < W * grid && j < D * grid, "Wall leakage");
      queue.push([i, j]);
      seen.add(k);
    }
  }
  for (const {
    name,
    eye: [x, z],
  } of rooms) {
    assert.equal(blocked(x, z, hasFurniture), false, name + " occupied");
    assert.ok(
      seen.has(hash(Math.round(x * grid), Math.round(z * grid))),
      name + " not reachable",
    );
  }
  console.log("All rooms reachable and envelope closed.", {
    hasFurniture,
    positions: seen.size,
  });
}
