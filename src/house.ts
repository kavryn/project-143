import { makeOcclusion } from "./occlusion";
import {
  W,
  D,
  low,
  high,
  joint,
  steps,
  walls,
  rooms,
  furniture,
  stoves,
  chimneys,
  type Wall,
  type Stove,
  type Rect,
} from "./model";
import {
  M,
  box,
  group,
  mesh,
  oval,
  shadow,
  pi,
  cyl,
  stem,
  plant,
} from "./shapes";
import { furnish } from "./furnish";
import { random } from "./materials";
const T = THREE;
// Height of the optional section cut through walls and stoves.
const sectionHeight = 1.2;
function buildWall(parent: any, a: Wall, cut: boolean) {
  const g = group(parent, a.v ? a.p : 0, 0, a.v ? 0 : a.p, a.v ? -pi / 2 : 0);
  // Walls near the origin are the entrance and left facades.
  const near = a.outside && a.p < 1;
  // The optional section cuts every wall at the same height, so the model
  // reads the same from any side.
  const h = cut ? sectionHeight : a.h,
    t = a.t;
  const block = (
    x: number,
    y: number,
    w: number,
    height: number,
    k = "plaster",
  ) => {
    if (height < 0.001 || w < 0.001) return;
    box(g, k, x, y + height / 2, 0, w, height, t);
    if (cut && height === h) box(g, "cap", x, h + 0.009, 0, w, 0.02, t + 0.003);
    if (y === 0) {
      box(g, "base", x, 0.057, 0, w, 0.112, t + 0.035);
      shadow(g, x, 0.009, 0, w * 1.08, 0.534, "shade");
    }
  };
  let left = a.start;
  for (const hole of a.holes) {
    const { c: x, w, kind } = hole;
    const end = x - w * 0.5;
    block((left + end) * 0.5, 0, end - left, h);
    if (kind === "window") {
      // Standard windows: 0.85 m sill and 2.15 m head. The bathroom window and
      // the kitchen window over the counter sit higher.
      const sill =
        a.v && a.end === joint ? 1.24 : near && !a.v && x > 8 ? 1.05 : 0.85;
      // A window entirely above the section line is just wall in the section.
      if (cut && sill > h - 0.1) {
        block(x, 0, w, h);
        left = x + w * 0.5;
        continue;
      }
      const bot = sill,
        top = cut ? h - 0.01 : 2.15;
      block(x, 0, w, bot);

      if (!cut) block(x, top, w, h - top);
      for (const y of [bot, top]) box(g, "ink", x, y, 0, w, 0.059, 0.121);
      for (const sign of [-1, 0, 1])
        box(
          g,
          "ink",
          x + sign * (w / 2 - 0.025),
          (bot + top) / 2,
          0,
          0.052,
          top - bot,
          0.105,
        );
      box(g, "glass", x, (bot + top) / 2, 0, w, top - bot, 0.018);
      box(g, "marble", x, bot - 0.031, 0, w + 0.071, 0.049, t + 0.157);
      if (!cut && sill < 1) {
        const s = near ? (a.v ? -1 : 1) : a.v ? 1 : -1;
        box(
          g,
          "metal",
          x,
          h - 0.155,
          (t / 2 + 0.161) * s,
          w + 0.62,
          0.027,
          0.027,
        );
        for (const sign of [-1, 1])
          for (let j = 0; j < 9; j++) {
            const xx = x + sign * (w / 2 - 0.11 + j * 0.039);
            const yy = h - 0.184;
            const drape = cyl(
              g,
              j % 3 ? "curtain" : "paper",
              xx,
              yy / 2 + 0.02,
              (t / 2 + 0.148 + 0.036 * Math.sin(j * 1.81)) * s,
              0.034,
              yy,
              0.048,
            );
            drape.scale.z *= 1.34;
          }
      }
    } else {
      const top = cut ? h : 2.18;
      if (!cut) block(x, top, w, h - top);
      for (const sign of [-1, 1])
        box(
          g,
          "wood",
          x + sign * (w / 2 - 0.021),
          top / 2,
          0,
          0.049,
          top,
          t + 0.033,
        );
      if (!cut) box(g, "wood", x, top - 0.033, 0, w, 0.067, t + 0.033);
      if (kind === "entry") {
        box(g, "walnut", x, top / 2, 0, w - 0.048, top, 0.085);
        for (let j = 0; j < 12; j++)
          box(
            g,
            "wood",
            x - w * 0.43 + j * w * 0.078,
            top / 2,
            0,
            0.063,
            top,
            0.1,
          );
        for (const i of [-1, 1])
          box(
            g,
            "black",
            x + 0.332,
            cut ? h * 0.7 : 1.06,
            0.081 * i,
            0.035,
            0.47,
            0.045,
          );
      } else {
        box(g, "brass", x, 0.006, 0, w, 0.011, 0.033);
      }
    }
    left = x + w * 0.5;
  }
  block((left + a.end) * 0.5, 0, a.end - left, h);
}
// A tiled heating stove. The kitchen stove is one block with a low cooking
// range on the room side and the tall heating part behind it.
function stove(parent: any, s: Stove, cut: boolean) {
  const [fx, fz] = s.face,
    front = s.range ?? 0;
  // Splits the footprint across the face direction: the part nearest the room
  // is depth metres deep.
  const split = (depth: number, near: boolean): Rect => {
    const atStart = (fx || fz) < 0 === near;
    return fz
      ? { x: s.x, z: atStart ? s.z : s.z + s.d - depth, w: s.w, d: depth }
      : { x: atStart ? s.x : s.x + s.w - depth, z: s.z, w: depth, d: s.d };
  };
  const parts: [Rect, number, boolean][] = front
    ? [
        [split(front, true), 0.82, true],
        [split((fz ? s.d : s.w) - front, false), s.h, false],
      ]
    : [[s, s.h, false]];
  box(parent, "base", s.x + s.w / 2, 0.06, s.z + s.d / 2, s.w + 0.03, 0.12, s.d + 0.03);
  for (const [r, top, range] of parts) {
    const x = r.x + r.w / 2,
      z = r.z + r.d / 2,
      h = cut ? Math.min(top, sectionHeight) : top;
    box(parent, s.glaze ?? "kachel", x, (h + 0.12) / 2, z, r.w, h - 0.12, r.d, 0.012);
    if (cut) box(parent, "cap", x, h + 0.009, z, r.w, 0.02, r.d);
    else if (range) {
      box(parent, "black", x, h + 0.012, z, r.w + 0.02, 0.024, r.d + 0.02);
      for (const i of [-1, 1])
        cyl(
          parent,
          "ink",
          x + (fz ? i * r.w * 0.22 : 0),
          h + 0.03,
          z + (fz ? 0 : i * r.d * 0.22),
          0.11,
          0.012,
        );
    } else
      box(parent, s.glaze ?? "plaster", x, h + 0.04, z, r.w + 0.06, 0.08, r.d + 0.06);
  }
  if (cut) return;
  // Cast-iron fire door on the side facing the room.
  const x = s.x + s.w / 2 + fx * (s.w / 2 + 0.006),
    z = s.z + s.d / 2 + fz * (s.d / 2 + 0.006);
  box(parent, "black", x, front ? 0.42 : 0.5, z, fx ? 0.012 : 0.3, 0.26, fx ? 0.3 : 0.012);
}
function artwork(
  parent: any,
  x: number,
  y: number,
  z: number,
  rot: number,
  w: number,
  h: number,
) {
  const g = group(parent, x, y, z, rot);
  box(g, "walnut", 0, 0, 0, w, h, 0.055);
  box(g, "paper", 0, 0, 0.03, w - 0.043, h - 0.043, 0.018);
  box(g, "art", 0, 0, 0.044, w - 0.166, h - 0.166, 0.013);
}
function roof(parent: any) {
  for (const [start, end, h] of [
    [0, joint, low],
    [joint, D, high],
  ]) {
    const d = end - start - (start === 0 ? 0.368 : 0),
      z = start + d / 2;
    box(parent, "plaster", W / 2, h + 0.06, z, W + 0.72, 0.12, d + 0.636);
    box(parent, "ink", W / 2, h + 0.19, z, W + 0.785, 0.171, d + 0.69);
    box(parent, "roof", W / 2, h + 0.281, z, W + 0.649, 0.04, d + 0.564);
    for (let i = 0; i <= 40; i++)
      box(
        parent,
        "seam",
        -0.26 + i * 0.343,
        h + 0.31,
        z,
        0.023,
        0.038,
        d + 0.54,
      );
    box(parent, "wood", W / 2, h + 0.02, start - 0.227, W + 0.73, 0.052, 0.21);
    if (start > 0)
      box(parent, "wood", W / 2, h + 0.02, end + 0.227, W + 0.73, 0.052, 0.21);
  }
  // Chimneys rise above the higher roof, also from the lower one.
  for (const [x, z] of chimneys) {
    const from = (z < joint ? low : high) + 0.21,
      to = high + 0.9;
    box(parent, "ink", x, (from + to) / 2, z, 0.53, to - from, 0.53);
    box(parent, "metal", x, to + 0.04, z, 0.68, 0.09, 0.68);
  }
  for (const r of rooms) {
    const h = r.z < joint ? low : high;
    for (const i of [-1, 1])
      for (const j of [-1, 1]) {
        const x = r.x + r.w * (0.5 + 0.265 * i),
          z = r.z + r.d * (0.5 + 0.264 * j);
        cyl(parent, "base", x, h - 0.013, z, 0.091, 0.026);
        cyl(parent, "glow", x, h - 0.031, z, 0.073, 0.013);
      }
  }
  for (const [x, z] of [
    [9.84, 5.17],
    [10.44, 5.17],
    [11.04, 5.17],
    [9.55, 2.36],
  ]) {
    const h = z < joint ? low : high;
    cyl(parent, "black", x, (h + 1.75) / 2, z, 0.011, h - 1.75);
    cyl(parent, "brass", x, 1.784, z, 0.067, 0.209);
    oval(parent, "glow", x, 1.604, z, 0.168, 0.166, 0.168);
  }
}
function facade(parent: any) {
  box(parent, "ink", 6.1, 2.357, -0.509, 3.168, 0.124, 1.227);
  box(parent, "wood", 6.1, 2.283, -0.511, 3.137, 0.031, 1.207);
  for (const [x1, x2, z] of [
    [4.531, 5.5, -0.044],
    [6.715, 7.633, -0.044],
    [0.044, 1.68, -0.044],
    [11.191, 13.158, D + 0.044],
  ]) {
    box(parent, "darkwood", (x1 + x2) / 2, 1.151, z, x2 - x1, 2.314, 0.076);
    for (let x = x1; x < x2; x += 0.087)
      box(parent, "wood", x, 1.157, z, 0.055, 2.32, 0.135);
  }
  for (const x of [4.963, 7.128]) {
    mesh(
      parent,
      new T.PlaneBufferGeometry(1.09, 2.62),
      "sconce",
      x,
      1.39,
      -0.149,
    ).rotation.y = pi;
    box(parent, "black", x, 1.53, -0.142, 0.13, 0.33, 0.149);
    for (const j of [-1, 1])
      box(parent, "glow", x, 1.536 + 0.172 * j, -0.146, 0.12, 0.024, 0.128);
  }
  for (const z of [0.061, D - 0.061])
    for (const x of [0.06, W - 0.06])
      box(parent, "ink", x, 1.23, z, 0.211, 2.486, 0.212);
  plant(parent, 5.066, 0, -0.501, 0.674);
  plant(parent, 7.136, 0, -0.512, 0.632);
}
function garden(parent: any) {
  const lawn = group(parent, 0, -0.465, 0);
  box(lawn, "grass", 6.6, -0.083, 5, 148, 0.152, 148);
  const quad = new T.PlaneBufferGeometry(1, 1);
  function leaves(
    p: any,
    x: number,
    y: number,
    z: number,
    r: number,
    k: string,
    count: number,
  ) {
    for (let j = 0; j < count; j++) {
      const card = mesh(
        p,
        quad,
        k,
        x + random() * 0.24 * r,
        y,
        z + random() * 0.26 * r,
      );
      card.rotation.set((random() - 0.5) * 1.86, j * 2.4, random() * 3);
      card.scale.set(r * 2.37, r * 2.16, 1);
    }
  }
  for (let i = 0; i < 13; i++)
    box(lawn, "marble", 6.106, 0.003, -2.016 - i * 0.893, 2.03, 0.057, 0.793);
  for (const sign of [-1, 1]) {
    const x = sign === 1 ? 10.931 : 1.463;
    box(lawn, "soil", x, 0.025, -0.83, 5.52, 0.097, 1.58);
    box(lawn, "stone", x, 0.056, -1.65, 5.629, 0.159, 0.085);
    for (let i = 0; i < 27; i++) {
      const a = x + random() * 5.33 - 2.67,
        z = -0.42 - random() * 1.057,
        r = 0.26 + random() * 0.352;
      leaves(lawn, a, r * 0.73, z, r, i % 3 ? "hedge" : "crown", 5);
      for (let j = 0; j < 11; j++) {
        const blade = box(
          lawn,
          j % 3 ? "olive" : "leaf3",
          a + 0.18 * Math.cos(j),
          0.224,
          z + 0.225 * Math.sin(j),
          0.016,
          0.36 + random() * 0.461,
          0.019,
        );
        blade.rotation.set(Math.sin(j) * 0.6, 0, Math.cos(j) * 0.58);
      }
    }
  }
  for (let i = 0; i < 10; i++)
    box(lawn, "stone", -0.541, 0.013, 0.523 + i, 0.891, 0.078, 0.915);
  for (const x of [-2.1, 15.3])
    for (let i = 0; i < 12; i++)
      leaves(lawn, x, 0.612, i, 0.93, i % 3 ? "hedge" : "crown", 6);
  for (let i = 0; i < 32; i++) {
    const a = i * 2.4,
      d = i < 6 ? 15.2 : 19 + random() * 14;
    const x = 6.6 + Math.cos(a) * d,
      z = 5 + Math.sin(a) * d;
    if (
      (Math.abs(x - 6) < 5 && z < 0) ||
      (Math.abs(z - 5) < 7 && Math.abs(x - 6.6) < 9)
    )
      continue;
    const g = group(lawn, x, 0, z);
    g.scale.setScalar(0.754 + random() * 0.777);
    cyl(g, "bark", 0, 1.632, 0, 0.092, 3.264, 0.209);
    for (let j = 0; j < 8; j++) {
      const u = Math.cos(j * 2.4) * (1 + random() * 0.888),
        v = Math.sin(j * 2.4) * (1 + random() * 0.843),
        y = 2.75 + random() * 2.3;
      stem(g, "bark", [0, 1.64, 0], [u, y, v], 0.06);
      leaves(
        g,
        u,
        y,
        v,
        1.58,
        j % 3 === 0 ? "canopy" : j % 3 === 1 ? "crown" : "hedge",
        5,
      );
      for (let m = 0; m < 3; m++) {
        const q = u + Math.cos(m * 2.09) * 0.96,
          b = v + Math.sin(m * 2.09) * 0.89;
        stem(
          g,
          "bark",
          [u * 0.64, 1.64 + (y - 1.64) * 0.64, v * 0.64],
          [q, y + 0.2, b],
          0.021,
        );
        leaves(g, q, y + 0.21, b, 0.82, m % 2 ? "crown" : "canopy", 2);
      }
    }
  }
}
// Batch opaque static geometry by surface to avoid thousands of draw calls per frame.
function batch(root: any) {
  root.updateMatrixWorld(true);
  const byMaterial = new Map<any, any[]>();
  root.traverse((o: any) => {
    if (!o.isMesh || o.material.transparent) return;
    if (!byMaterial.has(o.material)) byMaterial.set(o.material, []);
    byMaterial.get(o.material)!.push(o);
  });
  for (const [material, objects] of byMaterial) {
    if (objects.length < 3) continue;
    const p: number[] = [],
      n: number[] = [],
      uv: number[] = [],
      idx: number[] = [];
    function flush() {
      const geo = new T.BufferGeometry();
      for (const [key, array, size] of [
        ["position", p, 3],
        ["normal", n, 3],
        ["uv", uv, 2],
      ])
        geo.addAttribute(key, new T.Float32BufferAttribute(array, size));
      geo.setIndex(idx.slice());
      const combined = new T.Mesh(geo, material);
      combined.castShadow = combined.receiveShadow = true;
      root.add(combined);
      p.length = n.length = uv.length = idx.length = 0;
    }
    const vec = new T.Vector3(),
      nm = new T.Matrix3();
    for (const o of objects) {
      const { attributes: a, index } = o.geometry;
      if (p.length / 3 + a.position.count > 60000) flush();
      const start = p.length / 3;
      nm.getNormalMatrix(o.matrixWorld);
      for (let i = 0; i < a.position.count; i++) {
        vec.fromBufferAttribute(a.position, i).applyMatrix4(o.matrixWorld);
        p.push(vec.x, vec.y, vec.z);
        vec.fromBufferAttribute(a.normal, i).applyMatrix3(nm).normalize();
        n.push(vec.x, vec.y, vec.z);
        uv.push(a.uv.getX(i), a.uv.getY(i));
      }
      if (index) {
        for (let j = 0; j < index.count; j++) idx.push(start + index.getX(j));
      } else for (let i = 0; i < a.position.count; i++) idx.push(start + i);
      o.parent.remove(o);
    }
    if (p.length) flush();
  }
}
export function house(scene: any) {
  const base = group(scene),
    full = group(scene),
    slice = group(scene),
    ceiling = group(scene),
    land = group(scene),
    decor = group(scene),
    furn = group(scene),
    mini = group(scene),
    pad = group(scene);
  box(base, "base", W / 2, -0.237, D / 2, W, 0.454, D);
  box(base, "reveal", W / 2, -0.414, D / 2, W - 0.025, 0.093, D - 0.025);
  box(base, "oak", W / 2, -0.011, D / 2, W, 0.022, D);
  for (const r of rooms)
    if (r.finish !== "oak")
      box(
        base,
        r.finish,
        r.x + r.w / 2,
        -0.004,
        r.z + r.d / 2,
        r.w,
        0.014,
        r.d,
      );
  for (const step of steps)
    box(
      base,
      "stone",
      step.x + step.w / 2,
      step.y - 0.083,
      step.z + step.d / 2,
      step.w,
      0.166,
      step.d,
      0.018,
    );
  shadow(pad, 6.71, -0.489, 5.04, 14.25, 10.56, "baseShade");
  shadow(pad, 6.69, -0.478, 5.028, 13.67, 10.12, "ao");
  shadow(pad, 6.12, -0.477, -0.82, 3.05, 1.981, "shade");
  const ground = new T.Mesh(
    new T.PlaneBufferGeometry(22, 17),
    new T.ShadowMaterial({ opacity: 0.125 }),
  );
  ground.position.set(6.6, -0.491, 5);
  ground.rotation.x = -pi / 2;
  ground.receiveShadow = true;
  pad.add(ground);
  for (const a of walls) {
    buildWall(full, a, false);
    buildWall(slice, a, true);
  }
  roof(ceiling);
  facade(full);
  box(full, "tile", 12.045, 1.235, 0.294, 1.733, 2.47, 0.026);
  box(full, "walnut", 12.017, 1.23, 0.404, 1.53, 0.057, 0.228);
  plant(full, 11.451, 1.262, 0.394, 0.254, true);
  for (let i = 0; i < 3; i++)
    cyl(
      full,
      i === 0 ? "earth" : "pot",
      12.355 + i * 0.111,
      1.374,
      0.391,
      0.042,
      0.227 - 0.029 * i,
    );
  for (const s of stoves) {
    stove(full, s, false);
    stove(slice, s, true);
  }
  for (const f of furniture) {
    furnish(furn, f, false);
    furnish(mini, f, true);
  }
  artwork(decor, 10.44, 1.707, 4.189, 0, 1.8, 1.055);
  artwork(decor, 4.052, 1.62, 5.8, -pi / 2, 0.62, 0.8);
  artwork(decor, 0.321, 1.7, 1.87, pi / 2, 1.28, 0.786);
  artwork(decor, 4.274, 1.54, 6.488, pi / 2, 1.06, 0.93);
  artwork(decor, 5.034, 1.593, 3.131, pi / 2, 0.73, 0.883);
  const shade = makeOcclusion(M, [base, full, slice, ceiling, furn, mini]);
  for (const g of [full, slice, ceiling, furn, mini]) batch(g);
  let planted = false;
  return {
    shade,
    base,
    full,
    slice,
    ceiling,
    land,
    decor,
    furn,
    mini,
    pad,
    plantGarden() {
      if (!planted) {
        garden(land);
        batch(land);
        planted = true;
      }
    },
  };
}
