// Metres. X is right on the survey and Z is down. Coordinates follow wall centrelines.
export const W = 13.2,
  D = 9.85,
  joint = 3.98,
  low = 2.55,
  high = 3;
export type Mode = "plan" | "model" | "exterior" | "walk";
export type Settings = {
  mode: Mode;
  walls: boolean;
  roof: boolean;
  furniture: boolean;
  time: number;
  pan: boolean;
  level: boolean;
  room: number;
};
export type Rect = { x: number; z: number; w: number; d: number };
type Room = Rect & {
  name: string;
  area: number;
  eye: number[];
  finish: string;
};
const room = (
  name: string,
  area: number,
  x: number,
  z: number,
  w: number,
  d: number,
  eye: number[],
  finish = "oak",
): Room => ({ name, area, x, z, w, d, eye, finish });
export const rooms = [
  room("Хол", 4.2, 4.27, 3.98, 2.96, 1.62, [5.74, 5.22, 5.9, 3.2]),
  room(
    "Вітальня-їдальня",
    31.5,
    7.23,
    3.98,
    5.85,
    5.75,
    [8.13, 5.79, 11.31, 7.76],
  ),
  room("Кабінет", 10.5, 4.27, 5.6, 2.96, 4.13, [5.33, 6.12, 5.99, 8.9]),
  room("Основна спальня", 21, 0.12, 3.98, 4.15, 5.75, [3.18, 8.22, 1.77, 5.31]),
  room(
    "Гостьова спальня",
    16.2,
    0.12,
    0.12,
    4.94,
    3.86,
    [4.44, 2.99, 1.46, 1.61],
  ),
  room(
    "Передпокій",
    8.1,
    5.06,
    0.12,
    2.33,
    3.86,
    [5.89, 3.48, 6.42, 0.49],
    "stone",
  ),
  room(
    "Кухня",
    11.8,
    7.39,
    0.12,
    3.78,
    3.86,
    [7.98, 3.42, 9.68, 0.74],
    "stone",
  ),
  room(
    "Санвузол",
    6.1,
    11.17,
    0.12,
    1.91,
    3.86,
    [11.76, 3.1, 12.34, 0.52],
    "tile",
  ),
];
export const area = rooms.reduce((n, r) => n + r.area, 0).toFixed(1);
type Hole = {
  c: number;
  w: number;
  kind: "door" | "window" | "entry";
  swing: number;
};
export type Wall = {
  v: boolean;
  p: number;
  start: number;
  end: number;
  h: number;
  t: number;
  holes: Hole[];
  outside: boolean;
};
const win = (c: number, w: number): Hole => ({
  c,
  w,
  kind: "window",
  swing: 0,
});
const door = (c: number, w = 0.93, swing = 1): Hole => ({
  c,
  w,
  kind: "door",
  swing,
});
const wall = (
  v: boolean,
  p: number,
  start: number,
  end: number,
  h: number,
  holes: Hole[],
  outside = false,
): Wall => ({ v, p, start, end, h, t: outside ? 0.24 : 0.13, holes, outside });
export const walls = [
  wall(
    false,
    0.12,
    0,
    W,
    low,
    [win(2.9, 1.68), { ...door(6.1, 1.13), kind: "entry" }, win(9.54, 1.5)],
    true,
  ),
  wall(
    false,
    D - 0.12,
    0,
    W,
    high,
    [win(2.23, 1.42), win(5.78, 1.4), win(10.48, 1.75)],
    true,
  ),
  wall(true, 0.12, 0.24, joint, low, [], true),
  wall(true, 0.12, joint, D - 0.24, high, [win(6.73, 1.4)], true),
  wall(true, W - 0.12, 0.24, joint, low, [win(1.12, 0.9)], true),
  wall(true, W - 0.12, joint, D - 0.24, high, [win(6.52, 1.56)], true),
  wall(false, joint, 0.24, W - 0.24, high, [door(5.83, 0.96, -1)]),
  wall(true, 5.06, 0.24, joint, low, [door(1.95, 0.95, -1)]),
  wall(true, 7.39, 0.24, joint, low, [door(1.92, 0.97)]),
  wall(true, 11.17, 0.24, joint, low, [door(3.08, 0.88)]),
  wall(true, 4.27, joint, D - 0.24, high, [
    door(4.8, 0.96, -1),
    door(8.19, 0.94, -1),
  ]),
  wall(true, 7.23, joint, D - 0.24, high, [door(4.82, 1.14), door(7.8, 0.97)]),
  wall(false, 5.6, 4.27, 7.23, high, [door(5.64, 0.94)]),
];
export function footprint(a: Wall, b: number, e: number): Rect {
  return a.v
    ? { x: a.p - a.t / 2, z: b, w: a.t, d: e - b }
    : { x: b, z: a.p - a.t / 2, w: e - b, d: a.t };
}
// Half thicknesses of outside walls and partitions.
export const outerHalf = 0.12,
  innerHalf = 0.065;
// Room rectangles follow wall centre lines. This gives the clear space
// between wall faces, as measured inside the room.
export function clear(r: Rect): Rect {
  const half = (c: number, edge: number) =>
    Math.abs(c - edge) < 0.01 ? outerHalf : innerHalf;
  const left = half(r.x, outerHalf),
    top = half(r.z, outerHalf),
    right = half(r.x + r.w, W - outerHalf),
    bottom = half(r.z + r.d, D - outerHalf);
  return {
    x: r.x + left,
    z: r.z + top,
    w: r.w - left - right,
    d: r.d - top - bottom,
  };
}
export const solids = walls.flatMap((a) => {
  const result: Rect[] = [];
  let start = a.start;
  for (const o of a.holes) {
    if (o.kind === "door") {
      result.push(footprint(a, start, o.c - o.w / 2));
      start = o.c + o.w / 2;
    }
  }
  result.push(footprint(a, start, a.end));
  return result;
});
export const steps = [0, 1, 2].map((i) => ({
  x: 4.81 - i * 0.12,
  z: -0.92 - i * 0.34,
  w: 2.58 + 0.24 * i,
  d: i ? 0.34 : 0.92,
  y: -0.15 * i,
}));
export type Kind =
  | "bed"
  | "side"
  | "wardrobe"
  | "sofa"
  | "chair"
  | "coffee"
  | "console"
  | "rug"
  | "plant"
  | "table"
  | "desk"
  | "seat"
  | "shelf"
  | "kitchen"
  | "fridge"
  | "island"
  | "tub"
  | "basin"
  | "wc"
  | "bench"
  | "stove"
  | "tree";
export type Item = Rect & { kind: Kind; turn: number; style: number };
const item = (
  kind: Kind,
  x: number,
  z: number,
  w: number,
  d: number,
  turn = 0,
  style = 0,
): Item => ({ kind, x, z, w, d, turn, style });
export const furniture: Item[] = [
  item("rug", 1.85, 5.98, 2.93, 3.13),
  item("bed", 1.85, 5.23, 1.86, 2.19),
  item("side", 0.62, 4.42, 0.52, 0.46),
  item("side", 3.09, 4.42, 0.52, 0.46),
  item("wardrobe", 3.89, 6.49, 2.06, 0.58, -1),
  item("bench", 2.19, 9.16, 1.42, 0.47, 2),
  item("plant", 0.79, 9.11, 0.65, 0.65),
  item("chair", 3.39, 9.02, 0.85, 0.85, 2.32),
  item("rug", 1.96, 1.96, 2.62, 2.91, 0, 1),
  item("bed", 1.4, 1.87, 1.64, 2.12, 1, 1),
  item("side", 0.59, 0.7, 0.49, 0.44),
  item("side", 0.59, 3.04, 0.49, 0.44),
  item("wardrobe", 3.22, 3.6, 2.23, 0.56, 2),
  item("plant", 4.48, 0.73, 0.64, 0.64),
  item("bench", 5.33, 3.11, 1.13, 0.38, 1),
  item("wardrobe", 6.99, 0.83, 1.08, 0.58, -1),
  item("plant", 6.88, 3.47, 0.59, 0.59),
  item("kitchen", 9.34, 0.57, 3.46, 0.64),
  item("fridge", 10.76, 1.27, 0.68, 0.66, -1),
  item("island", 9.31, 2.36, 1.74, 0.74),
  item("seat", 8.87, 3.05, 0.43, 0.43, 2, 1),
  item("seat", 9.74, 3.05, 0.43, 0.43, 2, 1),
  item("tub", 12.1, 0.72, 1.65, 0.88),
  item("basin", 12.65, 2.19, 1.06, 0.54, -1),
  item("wc", 12.56, 3.32, 0.48, 0.72, -1),
  item("rug", 5.73, 7.89, 1.85, 2.45, 0, 1),
  item("desk", 5.8, 9.22, 1.9, 0.69, 2),
  item("seat", 5.8, 8.47, 0.55, 0.53),
  item("shelf", 6.96, 6.41, 1.39, 0.36, -1),
  item("plant", 4.67, 9.17, 0.49, 0.49),
  item("bench", 4.65, 6.45, 1.41, 0.55, 1),
  item("rug", 10.26, 7.79, 4.15, 3.05),
  item("sofa", 11.99, 7.94, 2.91, 1, -1),
  item("coffee", 10.31, 7.93, 1.27, 0.85),
  item("chair", 9.18, 8.89, 0.94, 0.95, 1.72, 1),
  item("chair", 9.01, 6.85, 0.9, 0.88, 0.8, 1),
  item("console", 7.57, 6.12, 1.94, 0.44, 1),
  item("stove", 7.76, 8.99, 0.77, 0.76, 1),
  item("table", 10.44, 5.17, 2.23, 0.93),
  ...[-0.77, 0, 0.77].flatMap((dx) => [
    item("seat", 10.44 + dx, 4.43, 0.48, 0.46),
    item("seat", 10.44 + dx, 5.91, 0.48, 0.46, 2),
  ]),
  item("plant", 12.46, 4.85, 0.8, 0.8),
  item("plant", 8.62, 4.46, 0.58, 0.58),
  item("plant", 12.64, 9.3, 0.5, 0.5),
];
export const bounds = (f: Item): Rect => {
  const s = Math.abs(Math.sin((f.turn * Math.PI) / 2)),
    c = Math.abs(Math.cos((f.turn * Math.PI) / 2));
  const w = f.w * c + f.d * s,
    d = f.d * c + f.w * s;
  return { x: f.x - w / 2, z: f.z - d / 2, w, d };
};
const obstacles = furniture.filter((f) => f.kind !== "rug").map(bounds);
export function blocked(x: number, z: number, furnished: boolean) {
  const hit = (r: Rect) =>
    Math.hypot(
      x - Math.max(r.x, Math.min(x, r.x + r.w)),
      z - Math.max(r.z, Math.min(z, r.z + r.d)),
    ) < 0.165;
  return solids.some(hit) || (furnished && obstacles.some(hit));
}
