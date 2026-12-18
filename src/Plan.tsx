import { forwardRef } from "react";
import {
  W,
  D,
  rooms,
  walls,
  steps,
  footprint,
  furniture,
  joint,
  stoves,
  bounds,
  type Item,
  type Rect,
} from "./model";
function Symbol({ f }: { f: Item }) {
  const { x, z, w, d, kind: k, turn } = f;
  const rectangle = (
    x: number,
    y: number,
    w: number,
    h: number,
    r = 0.025,
    fill = "#faf9f6",
  ) => <rect x={x} y={y} width={w} height={h} rx={r} fill={fill} />;
  const round = ["coffee", "plant", "wc"].includes(k);
  return (
    <g
      transform={`translate(${x} ${z}) rotate(${-turn * 90})`}
      stroke="#8a8880"
      strokeWidth=".016"
      fill="#fffefa"
    >
      {k === "rug" ? (
        <rect
          x={-w / 2}
          y={-d / 2}
          width={w}
          height={d}
          fill="#e2dfd6"
          strokeDasharray=".05 .035"
        />
      ) : round ? (
        <ellipse rx={w / 2} ry={d / 2} />
      ) : (
        rectangle(-w / 2, -d / 2, w, d, k === "tub" ? 0.135 : 0.041)
      )}
      {k === "bed" && (
        <>
          {[-1, 1].map((i) => (
            <rect
              key={i}
              x={i * w * 0.228 - w * 0.2}
              y={-d * 0.45}
              width={w * 0.4}
              height=".416"
              rx=".082"
            />
          ))}
          {rectangle(-w / 2, -d * 0.187, w, d * 0.68, 0.03, "#ece9e1")}
          <path d={`M${-w / 2} -.19h${w}M${-w / 2} .65h${w}`} />
        </>
      )}
      {["sofa", "chair", "seat", "bench"].includes(k) && (
        <>
          {rectangle(
            -w * 0.405,
            -d * 0.32,
            w * 0.81,
            d * 0.786,
            0.07,
            "#e3e7df",
          )}
          {k === "sofa" && <path d="M-.4 -.32V.46 M.4 -.32V.46" />}
        </>
      )}
      {k === "plant" &&
        Array.from({ length: 8 }, (_, i) => (
          <ellipse
            key={i}
            cy={d * 0.197}
            rx={w * 0.104}
            ry={d * 0.238}
            fill="#cdd5c7"
            transform={`rotate(${i * 45})`}
          />
        ))}
      {["tub", "basin"].includes(k) &&
        rectangle(-w * 0.44, -d * 0.391, w * 0.88, d * 0.782, 0.142, "#e0e9e8")}
      {k === "kitchen" && (
        <>
          {rectangle(-1.27, -0.235, 0.6, 0.47)}
          {rectangle(0.02, -0.186, 0.53, 0.372, 0.036, "#e0e9e8")}
          {[-1, 1].map((i) =>
            [-1, 1].map((j) => (
              <circle
                key={i + ":" + j}
                cx={-0.97 + i * 0.134}
                cy={j * 0.113}
                r=".085"
              />
            )),
          )}
        </>
      )}
      {["wardrobe", "dresser", "console", "shelf", "fridge", "stove"].includes(k) && (
        <path
          d={`M${-w / 2} ${-d / 2}l${w} ${d}m0 ${-d}l${-w} ${d}`}
          strokeWidth=".012"
        />
      )}
      {k === "side" && <circle r=".122" />}
      {k === "desk" && rectangle(-0.37, -0.19, 0.74, 0.105)}
    </g>
  );
}
// Furniture sizes in centimetres, drawn like the wall dimensions: a line with
// oblique ticks at the piece's edges and the figure beside it. Width runs along
// the front edge and depth along the right side, both just inside the outline
// so they stay clear of walls and neighbouring pieces. A piece too thin for
// that, like the mirror or the TV, gets its width only, on a line in front of
// it. Plants have none.
const unsized = ["plant"];
const thin = 0.2;
// Furniture standing on rugs, which would hide a rug's dimension lines.
const standing = furniture.filter((f) => f.kind !== "rug").map(bounds);
// Room name labels, as drawn below, also hide a rug's figure.
const labels: Rect[] = rooms.map((r, i) => {
  const w = Math.max(1.3, r.name.length * 0.138 + 0.26),
    z = r.z + r.d / 2 + (i === 1 ? 0.403 : 0);
  return { x: r.x + r.w / 2 - w / 2, z: z - 0.42, w, d: 0.78 };
});
const inside = (rs: Rect[], x: number, z: number) =>
  rs.some((r) => x > r.x && x < r.x + r.w && z > r.z && z < r.z + r.d);
function Size({ f }: { f: Item }) {
  const { x, z, w, d, turn } = f,
    inset = Math.min(0.09, w / 5, d / 5),
    a = (-turn * Math.PI) / 2;
  // How much of a line, given in the piece's own frame, lies under furniture.
  const place = (u: number, v: number) => [
    x + u * Math.cos(a) - v * Math.sin(a),
    z + u * Math.sin(a) + v * Math.cos(a),
  ];
  const covered = (u1: number, v1: number, u2: number, v2: number) => {
    let n = 0;
    for (let i = 0; i <= 20; i++) {
      const u = u1 + ((u2 - u1) * i) / 20,
        v = v1 + ((v2 - v1) * i) / 20,
        px = x + u * Math.cos(a) - v * Math.sin(a),
        pz = z + u * Math.sin(a) + v * Math.cos(a);
      if (inside(standing, px, pz)) n++;
    }
    return n;
  };
  // A rug's lines take whichever opposite edge furniture covers less.
  const rug = f.kind === "rug",
    front =
      rug &&
      covered(-w / 2, -(d / 2 - inset), w / 2, -(d / 2 - inset)) <
        covered(-w / 2, d / 2 - inset, w / 2, d / 2 - inset)
        ? -1
        : 1,
    right =
      rug &&
      covered(-(w / 2 - inset), -d / 2, -(w / 2 - inset), d / 2) <
        covered(w / 2 - inset, -d / 2, w / 2 - inset, d / 2)
        ? -1
        : 1;
  // The figure sits on the inner side of the line. It turns half a revolution
  // when the line would leave it upside down on the turned drawing, and reads
  // from the bottom up when the line is vertical there.
  // A figure moves along its line, as little as it can, to the nearest spot
  // clear of room labels and, for a rug, of the furniture on it.
  const shift = (length: number, v: number, angle: number, half: number) => {
    for (let k = 0; k <= length / 2 - 0.3; k += 0.05)
      for (const t of [k, -k]) {
        // The whole figure, end to end, has to be clear.
        const clear = [-half, 0, half].every((e) => {
          const [px, pz] = angle ? place(v, -(t + e)) : place(t + e, v);
          return !(rug && inside(standing, px, pz)) && !inside(labels, px, pz);
        });
        if (clear) return t;
      }
    return 0;
  };
  // side is where the figure goes: -1 towards the middle of the piece, 1 away.
  const line = (
    length: number,
    along: number,
    angle: number,
    key: string,
    side = -1,
  ) => {
    const text = String(Math.round(length * 100)),
      // Small pieces get small figures, so width and depth clear each other
      // in the corner where their lines meet.
      size = Math.max(
        0.06,
        Math.min(0.12, length * 0.17, (length - 0.12) / (text.length * 0.6)),
      ),
      view = (((180 - turn * 90 + angle) % 360) + 540) % 360 - 180,
      flip = view >= 90 || view < -90,
      gap = size * 0.62,
      tick = 0.05;
    return (
      <g key={key} transform={`rotate(${angle}) translate(0 ${along})`}>
        <path
          d={`M${-length / 2} 0H${length / 2}` +
            [-1, 1]
              .map(
                (i) =>
                  `M${(i * length) / 2} ${-tick}v${2 * tick}` +
                  `m${-tick * 0.6} ${-tick * 0.4}l${tick * 1.2} ${-tick * 1.2}`,
              )
              .join("")}
          stroke="#55736a"
          strokeWidth=".011"
          fill="none"
        />
        <g
          transform={`translate(${shift(length, along + side * gap, angle, text.length * size * 0.31 + 0.02)} ${side * gap}) rotate(${flip ? 180 : 0})`}
        >
          <rect
            x={-text.length * size * 0.31 - 0.02}
            y={-size * 0.55}
            width={text.length * size * 0.62 + 0.04}
            height={size * 1.1}
            rx=".02"
            fill="#fffefb"
            opacity=".9"
          />
          <text
            fontSize={size}
            textAnchor="middle"
            dominantBaseline="central"
            fill="#305e51"
            fontWeight="600"
          >
            {text}
          </text>
        </g>
      </g>
    );
  };
  return (
    <g transform={`translate(${x} ${z}) rotate(${-turn * 90})`}>
      {d < thin ? (
        // The figure goes between the line and the piece, away from whatever
        // stands in front, like the chest of drawers under the TV.
        line(w, d / 2 + 0.15, 0, "w", -1)
      ) : (
        <>
          {line(w, front * (d / 2 - inset), 0, "w", -front)}
          {line(d, right * (w / 2 - inset), -90, "d", -right)}
        </>
      )}
    </g>
  );
}
// The drawing turns half a revolution about the viewBox centre so the
// entrance is at the bottom. Labels turn back about their centres to stay upright.
const turn = "rotate(180 6.725 4.785)";
const upright = (x: number, y: number) => `rotate(180 ${x} ${y})`;
function dim(
  x: number,
  y: number,
  col: number[],
  vertical = false,
  out = false,
) {
  const size = out ? 0.274 : 0.213;
  return (
    <g
      transform={`translate(${x} ${y}) rotate(${vertical ? -90 : 0})`}
      fontSize={size}
      textAnchor="middle"
      fill="#4b5351"
      fontWeight={out ? 600 : 500}
    >
      <path
        d={`M${col[0] - 0.123} 0H${col[col.length - 1] + 0.123}`}
        stroke="#7b817d"
        strokeWidth=".014"
      />
      {col.map((v, i) => (
        <g key={i}>
          <path
            d={`M${v} -.143v.286m-.078 -.066l.156 -.156`}
            stroke="#747c76"
            strokeWidth=".018"
          />
          {i > 0 && v - col[i - 1] > 0.5 && (
            <text
              x={(col[i - 1] + v) / 2}
              y="-.094"
              transform={upright((col[i - 1] + v) / 2, -0.094 - size * 0.36)}
            >
              {metres(v - col[i - 1])}
            </text>
          )}
        </g>
      ))}
    </g>
  );
}
// Rounds half up despite floating error, so a room label and its chain agree.
const metres = (v: number) =>
  (Math.round(v * 100 + 1e-6) / 100).toFixed(2).replace(".", ",");
type Chain = [x: number, y: number, col: number[], vertical?: boolean, out?: boolean];
const at = (name: string) => rooms.find((r) => r.name === name)!.clear;
const guest = at("Гостьова спальня"),
  hall = at("Передпокій"),
  kitchen = at("Кухня"),
  bath = at("Санвузол"),
  bedroom = at("Основна спальня"),
  study = at("Кабінет"),
  living = at("Вітальня-їдальня");
const right = (r: Rect) => r.x + r.w,
  bottom = (r: Rect) => r.z + r.d,
  mid = (a: Rect, b: Rect) => (right(a) + b.x) / 2;
// Outside dimensions follow outside edges and partition centre lines.
const outerChains: Chain[] = [
  [0, 10.47, [0, mid(bedroom, study), mid(study, living), W]],
  [0, 11.1, [0, W], false, true],
  [-0.43, D, [0, D - joint, D], true],
  [13.91, D, [0, D], true, true],
  [0, -0.324, [0, mid(guest, hall)]],
  [0, -0.324, [mid(hall, kitchen), mid(kitchen, bath), W]],
];
// Inside dimensions are the survey room sizes, between wall faces. Wall
// thicknesses stay unlabelled. Vertical chains count up from the back wall.
const up = (...z: number[]) => z.map((v) => D - v);
const innerChains: Chain[] = [
  [0, 10.47, [bedroom.x, right(bedroom), study.x, right(study), living.x, right(living)]],
  [-0.43, D, up(bottom(bedroom), bedroom.z, bottom(guest), guest.z), true],
  [13.91, D, up(bottom(living), living.z, bottom(bath), bath.z), true],
  [0, -0.324, [guest.x, right(guest)]],
  [0, -0.324, [kitchen.x, right(kitchen), bath.x, right(bath)]],
];
export const Plan = forwardRef<
  SVGSVGElement,
  { show: boolean; furn: boolean; inner: boolean; sizes: boolean }
>(
  ({ show, furn, inner, sizes }, ref) => (
    <svg
      ref={ref}
      style={{ display: show ? "block" : "none" }}
      viewBox="-1.35 -2.11 16.15 13.79"
      className="drawing"
      role="img"
      aria-label="План першого поверху з розмірами в метрах"
    >
      <g transform={turn}>
        <rect width={W} height={D} fill="#fffefb" />
        {rooms.map((r, i) => (
          <rect
            key={i}
            x={r.x}
            y={r.z}
            width={r.w}
            height={r.d}
            fill={r.finish === "oak" ? "#f8f6f1" : "#eef1ee"}
          />
        ))}
        {steps.map((r, i) => (
          <rect
            key={i}
            x={r.x}
            y={r.z}
            width={r.w}
            height={r.d}
            fill="#f7f6f2"
            stroke="#727671"
            strokeWidth=".024"
          />
        ))}
        <path
          d="M6.1 -1.74V-.22m-.086 -.18l.086 .18 .086 -.18"
          fill="none"
          stroke="#343d38"
          strokeWidth=".024"
        />
        {/* A rug's sizes go under the furniture standing on it. */}
        {furn &&
          furniture.map((f, i) => (
            <g key={i}>
              <Symbol f={f} />
              {sizes && f.kind === "rug" && <Size f={f} />}
            </g>
          ))}
        {walls.map((a, i) => {
          const cuts = [
            a.start,
            ...a.holes.flatMap((o) => [o.c - o.w / 2, o.c + o.w / 2]),
            a.end,
          ];
          return (
            <g key={i}>
              {cuts.map((start, j) => {
                if (j % 2 || j >= cuts.length - 1) return null;
                const r = footprint(a, start, cuts[j + 1]);
                return (
                  <rect
                    key={j}
                    x={r.x}
                    y={r.z}
                    width={r.w}
                    height={r.d}
                    fill="#303834"
                  />
                );
              })}
              {a.holes.map(({ kind, w, c, swing }, j) => (
                <g
                  key={j}
                  transform={`translate(${a.v ? a.p : c - w / 2} ${a.v ? c - w / 2 : a.p}) rotate(${a.v ? 90 : 0})`}
                  strokeWidth=".024"
                  stroke="#414c45"
                  fill="none"
                >
                  {kind === "window" ? (
                    <>
                      <rect
                        x="0"
                        y={-a.t / 2}
                        width={w}
                        height={a.t}
                        fill="#dce7e8"
                      />
                      <path d={`M0 0h${w} M${w / 2} -.12v.24`} />
                    </>
                  ) : (
                    <g transform={`scale(1 ${a.v ? -swing : swing})`}>
                      <path d={`M0 0v${w}`} strokeWidth=".043" />
                      <path
                        d={`M0 ${w} A${w} ${w} 0 0 0 ${w} 0`}
                        strokeWidth=".015"
                      />
                    </g>
                  )}
                </g>
              ))}
            </g>
          );
        })}
        {stoves.map((v, i) => {
          // Cooking rings sit in the low range part, on the room side.
          const ring = v.range
            ? v.face[1]
              ? { x: v.x + v.w / 2, z: v.face[1] < 0 ? v.z + v.range / 2 : v.z + v.d - v.range / 2, along: true }
              : { x: v.face[0] < 0 ? v.x + v.range / 2 : v.x + v.w - v.range / 2, z: v.z + v.d / 2, along: false }
            : null;
          return (
            <g key={i} stroke="#414c45" strokeWidth=".024" fill="none">
              <rect x={v.x} y={v.z} width={v.w} height={v.d} fill="#ece7dc" />
              <path d={`M${v.x} ${v.z + v.d}L${v.x + v.w} ${v.z}`} />
              {ring &&
                [-1, 1].map((j) => (
                  <circle
                    key={j}
                    cx={ring.x + (ring.along ? j * v.w * 0.22 : 0)}
                    cy={ring.z + (ring.along ? 0 : j * v.d * 0.22)}
                    r=".11"
                    fill="#ece7dc"
                  />
                ))}
            </g>
          );
        })}
        {rooms.map((r, i) => {
          const x = r.x + r.w / 2,
            // Inside dimensions are on the chains, so the label holds no size.
            z = r.z + r.d / 2 + (i === 1 ? 0.403 : 0);
          return (
            <g
              key={i}
              transform={`translate(${x} ${z}) rotate(180)`}
              textAnchor="middle"
              fill="#232c27"
            >
              <rect
                x={-Math.max(0.65, r.name.length * 0.069 + 0.13)}
                y="-.324"
                width={Math.max(1.3, r.name.length * 0.138 + 0.26)}
                height=".713"
                rx=".07"
                fill="#fffefb"
                opacity=".935"
              />
              <text y="-.04" fontWeight="600" fontSize=".232">
                {r.name}
              </text>
              <text y=".261" fontSize=".206">
                {r.area.toFixed(1).replace(".", ",")} м²
              </text>
            </g>
          );
        })}
        {(inner ? innerChains : outerChains).map((c, i) => (
          <g key={(inner ? "i" : "o") + i}>{dim(...c)}</g>
        ))}
        {furn &&
          sizes &&
          furniture
            .filter((f) => f.kind !== "rug" && !unsized.includes(f.kind))
            .map((f, i) => <Size key={i} f={f} />)}
        {/* Stoves are part of the house, but their sizes go with the rest. */}
        {furn &&
          sizes &&
          stoves.map((v, i) => (
            <Size
              key={"s" + i}
              f={{
                kind: "stove",
                x: v.x + v.w / 2,
                z: v.z + v.d / 2,
                w: v.w,
                d: v.d,
                turn: 0,
                style: 0,
              }}
            />
          ))}
        <text
          x="6.13"
          y="-1.799"
          fontSize=".185"
          textAnchor="middle"
          letterSpacing=".028"
          transform={upright(6.13, -1.866)}
        >
          ВХІД
        </text>
      </g>
    </svg>
  ),
);
