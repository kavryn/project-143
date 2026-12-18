// Metres. X is right on the survey and Z is down, so the entrance is at Z = 0.
// The survey gives outside sizes (13.20 × 9.85, split 3.85 + 6.00 on the side)
// and the clear inside size of every room. Walls fill the space between rooms.
export const W = 13.2,
  D = 9.85,
  // The cinder-block part at the entrance ends here and the timber part begins.
  joint = 3.85,
  low = 2.55,
  high = 3;
// Outside wall thicknesses of the cinder-block and timber parts.
const blockWall = 0.28,
  timberWall = 0.2;
export type Mode = "plan" | "model" | "exterior" | "walk";
// Height of the optional section cut through walls, stoves and the mirror.
export const sectionHeight = 1.2;
export type Settings = {
  mode: Mode;
  walls: boolean;
  roof: boolean;
  // Cuts the walls of the 3D model at sill height to look into the rooms.
  section: boolean;
  furniture: boolean;
  time: number;
  pan: boolean;
  level: boolean;
  room: number;
};
export type Rect = { x: number; z: number; w: number; d: number };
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
// p is the centre line and t the thickness. Hole centres are absolute.
const wall = (
  v: boolean,
  p: number,
  start: number,
  end: number,
  h: number,
  holes: Hole[],
  t: number,
  outside = false,
): Wall => ({ v, p, start, end, h, t, holes, outside });
// Wall between two rooms, given by the faces of the rooms on either side.
const between = (
  v: boolean,
  face1: number,
  face2: number,
  start: number,
  end: number,
  h: number,
  holes: Hole[] = [],
) => wall(v, (face1 + face2) / 2, start, end, h, holes, face2 - face1);
// Clear room rectangles from the survey.
const guest = { x: 0.28, z: 0.28, w: 4.58, d: 3.53 },
  hall = { x: 5.0, z: 0.28, w: 2.26, d: 3.57 },
  kitchen = { x: 7.4, z: 0.28, w: 3.63, d: 3.57 },
  bath = { x: 11.17, z: 0.28, w: 1.75, d: 3.5 },
  bedroom = { x: 0.2, z: 4.03, w: 3.88, d: 5.62 },
  lobby = { x: 4.2, z: 4.1, w: 2.88, d: 1.45 },
  study = { x: 4.24, z: 5.67, w: 2.8, d: 3.98 },
  living = { x: 7.2, z: 4.15, w: 5.8, d: 5.5 };
const right = (r: Rect) => r.x + r.w,
  bottom = (r: Rect) => r.z + r.d;
export const walls = [
  wall(
    false,
    blockWall / 2,
    0,
    W,
    low,
    [win(2.9, 1.68), { ...door(6.1, 1.13), kind: "entry" }, win(9.54, 1.5)],
    blockWall,
    true,
  ),
  wall(
    false,
    D - timberWall / 2,
    0,
    W,
    high,
    [win(2.23, 1.42), win(5.78, 1.4), win(10.48, 1.75)],
    timberWall,
    true,
  ),
  wall(true, blockWall / 2, blockWall, joint, low, [], blockWall, true),
  wall(
    true,
    timberWall / 2,
    joint,
    D - timberWall,
    high,
    // The bedroom window, 1.60 m wide in the bedroom plan.
    [win(6.73, 1.6)],
    timberWall,
    true,
  ),
  wall(true, W - blockWall / 2, blockWall, joint, low, [win(1.12, 0.9)], blockWall, true),
  wall(
    true,
    W - timberWall / 2,
    joint,
    D - timberWall,
    high,
    [win(6.52, 1.56)],
    timberWall,
    true,
  ),
  // Partitions of the cinder-block part.
  between(true, right(guest), hall.x, blockWall, joint, low, [door(1.95, 0.95, -1)]),
  between(true, right(hall), kitchen.x, blockWall, joint, low, [door(1.92, 0.97)]),
  between(true, right(kitchen), bath.x, blockWall, joint, low, [door(3.08, 0.88)]),
  // The wall between the two parts changes thickness, because the rooms on
  // either side have different survey depths. Each piece spans one pair of faces.
  between(false, bottom(guest), bedroom.z, timberWall, right(bedroom), high),
  between(false, bottom(guest), lobby.z, right(bedroom), right(guest) + 0.07, high),
  between(false, bottom(hall), lobby.z, right(guest) + 0.07, living.x, high, [
    door(5.83, 0.96, -1),
  ]),
  between(false, bottom(kitchen), living.z, living.x, right(kitchen) + 0.07, high),
  between(false, bottom(bath), living.z, right(kitchen) + 0.07, W - timberWall, high),
  // Partitions of the timber part. The lobby walls are thinner than the
  // study walls, which is why the lobby is wider than the study.
  between(true, right(bedroom), lobby.x, joint, bottom(lobby) + 0.06, high, [
    door(4.8, 0.96, -1),
  ]),
  // The study to bedroom doorway has been walled up.
  between(true, right(bedroom), study.x, bottom(lobby) + 0.06, D - timberWall, high),
  between(true, right(lobby), living.x, joint, bottom(lobby) + 0.06, high, [
    door(4.82, 1.14),
  ]),
  between(true, right(study), living.x, bottom(lobby) + 0.06, D - timberWall, high, [
    door(7.8, 0.97),
  ]),
  between(false, bottom(lobby), study.z, right(bedroom), living.x, high, [
    door(5.64, 0.94),
  ]),
];
export function footprint(a: Wall, b: number, e: number): Rect {
  return a.v
    ? { x: a.p - a.t / 2, z: b, w: a.t, d: e - b }
    : { x: b, z: a.p - a.t / 2, w: e - b, d: a.t };
}
// Extends a clear room rectangle to the centre lines of its walls, so floors of
// neighbouring rooms meet under the walls and doorways have no gap.
function grow(c: Rect): Rect {
  const near = (a: number, b: number) => Math.abs(a - b) < 0.001;
  const across = (a: Wall, from: number, to: number) =>
    a.start < to - 0.001 && a.end > from + 0.001;
  const centre = (v: boolean, face: number, side: number, from: number, to: number) => {
    const a = walls.find(
      (a) => a.v === v && near(a.p + (side * a.t) / 2, face) && across(a, from, to),
    );
    if (!a) throw new Error("No wall at " + face);
    return a.p;
  };
  const x1 = centre(true, c.x, 1, c.z, c.z + c.d),
    x2 = centre(true, c.x + c.w, -1, c.z, c.z + c.d),
    z1 = centre(false, c.z, 1, c.x, c.x + c.w),
    z2 = centre(false, c.z + c.d, -1, c.x, c.x + c.w);
  return { x: x1, z: z1, w: x2 - x1, d: z2 - z1 };
}
type Room = Rect & {
  name: string;
  area: number;
  clear: Rect;
  eye: number[];
  finish: string;
};
// Area is the survey value. It leaves out the floor under a stove, so in rooms
// with a stove it is smaller than width × depth.
const room = (
  name: string,
  area: number,
  clear: Rect,
  eye: number[],
  finish = "oak",
): Room => ({ name, area, clear, eye, finish, ...grow(clear) });
export const rooms = [
  room("Хол", 4.2, lobby, [5.74, 5.22, 5.9, 3.2]),
  room("Вітальня-їдальня", 31.5, living, [8.13, 5.79, 11.31, 7.76]),
  room("Кабінет", 10.5, study, [5.33, 6.12, 5.99, 8.9]),
  room("Основна спальня", 21, bedroom, [2.9, 9.35, 1.6, 4.6]),
  room("Гостьова спальня", 16.2, guest, [4.44, 2.99, 1.46, 1.61]),
  room("Передпокій", 8.1, hall, [5.89, 3.48, 6.42, 0.49], "stone"),
  room("Кухня", 11.8, kitchen, [10.6, 3.3, 7.6, 2.2], "stone"),
  room("Санвузол", 6.1, bath, [11.76, 3.1, 12.34, 0.52], "tile"),
];
export const area = rooms.reduce((n, r) => n + r.area, 0).toFixed(1);
// Heating stoves from the survey, drawn as squares with a diagonal. Each sits
// against a wall, and its size matches the floor area the survey leaves out.
// The kitchen stove is one rectangle: a low cooking range on the room side,
// range metres deep, and a tall heating part against the wall.
// face points from the stove into the room, where its fire door is.
// glaze names the tile material, when it is not the default cream kachel.
export type Stove = Rect & {
  h: number;
  face: number[];
  range?: number;
  glaze?: string;
};
export const stoves: Stove[] = [
  // The main bedroom stove is fired from the door side, not from the bed, and
  // has dark terracotta glazed tiles.
  {
    x: right(bedroom) - 0.85,
    z: 6.3,
    w: 0.85,
    d: 0.95,
    h: 2.05,
    face: [0, -1],
    glaze: "terracotta",
  },
  { x: right(study) - 0.7, z: study.z + 0.15, w: 0.7, d: 0.92, h: 2.05, face: [-1, 0] },
  { x: living.x, z: study.z + 0.15, w: 0.55, d: 0.73, h: 2.05, face: [1, 0] },
  {
    x: kitchen.x,
    z: bottom(kitchen) - 1.26,
    w: 0.92,
    d: 1.26,
    h: 1.95,
    face: [0, -1],
    range: 0.62,
  },
];
// Chimneys above the stoves. The study and living room stoves share one.
export const chimneys = [
  [right(bedroom) - 0.42, 6.78],
  [living.x - 0.08, study.z + 0.5],
  // Kept clear of the higher roof's overhang.
  [kitchen.x + 0.46, bottom(kitchen) - 0.6],
];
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
  | "dresser"
  | "mirror"
  | "tv"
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
// The bed and the TV opposite it line up on this Z.
const bedAxis = 8.15;
export const furniture: Item[] = [
  // Main bedroom, after the bedroom plan. A 2.88 m wardrobe, 0.60 m deep and
  // 2.40 m tall, takes the wall by the guest bedroom from the window corner.
  // The last 1.00 m of that wall stays clear for the door to swing back, with
  // a full-length mirror on it. The bed heads the window wall and faces the TV
  // on the opposite wall. The stove takes that wall up to 7.25 m, so the bed
  // and TV share an axis past it, as near the outside wall as the bedside
  // tables allow, over a 2.00 m chest of drawers. The bed and bedside tables
  // stand out from the window wall, so the curtains hang behind the headboard.
  // An armchair sits across the corner between the wardrobe and the window,
  // clear of the wardrobe doors, facing the room.
  item("wardrobe", bedroom.x + 1.44, bedroom.z + 0.3, 2.88, 0.6, 0, 1),
  item("mirror", bedroom.x + 3.38, bedroom.z + 0.025, 0.8, 0.05),
  item("rug", 1.9, bedAxis, 2.6, 2.8),
  item("bed", bedroom.x + 1.38, bedAxis, 1.86, 2.19, 1),
  item("side", bedroom.x + 0.47, bedAxis - 1.245, 0.45, 0.42, 1),
  item("side", bedroom.x + 0.47, bedAxis + 1.245, 0.45, 0.42, 1),
  item("chair", bedroom.x + 0.82, 5.72, 0.78, 0.82, 0.5, 1),
  item("dresser", right(bedroom) - 0.25, 8.35, 2, 0.5, -1),
  item("tv", right(bedroom) - 0.03, bedAxis, 1.48, 0.06, -1),
  item("rug", 1.96, 1.96, 2.62, 2.91, 0, 1),
  item("bed", 1.4, 1.87, 1.64, 2.12, 1, 1),
  item("side", 0.59, 0.7, 0.49, 0.44),
  item("side", 0.59, 3.04, 0.49, 0.44),
  item("wardrobe", 3.22, 3.52, 2.23, 0.56, 2),
  item("plant", 4.48, 0.73, 0.64, 0.64),
  item("bench", 5.33, 3.11, 1.13, 0.38, 1),
  item("wardrobe", 6.96, 0.83, 1.08, 0.58, -1),
  item("plant", 6.88, 3.47, 0.59, 0.59),
  item("kitchen", 9.25, 0.6, 3.4, 0.64),
  item("fridge", 10.69, 1.27, 0.68, 0.66, -1),
  item("island", 9.55, 2.36, 1.5, 0.74),
  item("seat", 9.15, 3.05, 0.43, 0.43, 2, 1),
  item("seat", 9.95, 3.05, 0.43, 0.43, 2, 1),
  item("tub", 12.045, 0.73, 1.65, 0.88),
  item("basin", 12.64, 2.19, 1.06, 0.54, -1),
  item("wc", 12.55, 3.32, 0.48, 0.72, -1),
  item("rug", 5.73, 7.89, 1.85, 2.45, 0, 1),
  // Study: the stove takes the wall by the living room, so books go opposite.
  item("desk", 5.78, 9.22, 1.6, 0.69, 2),
  item("seat", 5.78, 8.47, 0.55, 0.53),
  item("shelf", 4.425, 8, 1.39, 0.36, 1),
  item("plant", 4.67, 9.17, 0.49, 0.49),
  item("bench", 4.65, 6.45, 1.41, 0.55, 1),
  item("rug", 10.26, 7.79, 4.15, 3.05),
  item("sofa", 11.99, 7.8, 2.6, 1, -1),
  item("coffee", 10.31, 7.93, 1.27, 0.85),
  item("chair", 8.95, 8.95, 0.94, 0.95, 1.72, 1),
  item("chair", 9.01, 6.85, 0.9, 0.88, 0.8, 1),
  item("table", 10.44, 5.17, 2.23, 0.93),
  ...[-0.77, 0, 0.77].flatMap((dx) => [
    item("seat", 10.44 + dx, 4.43, 0.48, 0.46),
    item("seat", 10.44 + dx, 5.91, 0.48, 0.46, 2),
  ]),
  item("plant", 12.46, 4.85, 0.8, 0.8),
  item("plant", 8.62, 4.46, 0.58, 0.58),
  item("plant", 12.64, 9.35, 0.5, 0.5),
];
export const bounds = (f: Item): Rect => {
  const s = Math.abs(Math.sin((f.turn * Math.PI) / 2)),
    c = Math.abs(Math.cos((f.turn * Math.PI) / 2));
  const w = f.w * c + f.d * s,
    d = f.d * c + f.w * s;
  return { x: f.x - w / 2, z: f.z - d / 2, w, d };
};
const obstacles = furniture.filter((f) => f.kind !== "rug").map(bounds);
// Stoves are part of the house, so they block movement with furniture hidden too.
const fixed = [...solids, ...stoves];
export function blocked(x: number, z: number, furnished: boolean) {
  const hit = (r: Rect) =>
    Math.hypot(
      x - Math.max(r.x, Math.min(x, r.x + r.w)),
      z - Math.max(r.z, Math.min(z, r.z + r.d)),
    ) < 0.165;
  return fixed.some(hit) || (furnished && obstacles.some(hit));
}
