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
  { show: boolean; furn: boolean; inner: boolean }
>(
  ({ show, furn, inner }, ref) => (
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
        {furn && furniture.map((f, i) => <Symbol key={i} f={f} />)}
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
            z = r.z + r.d / 2 + (i === 1 ? 0.403 : 0),
            c = r.clear,
            // The clear size adds a line, so the label moves up to stay centred.
            lift = inner ? 0.14 : 0;
          return (
            <g
              key={i}
              transform={`translate(${x} ${z}) rotate(180)`}
              textAnchor="middle"
              fill="#232c27"
            >
              <rect
                x={-Math.max(0.65, r.name.length * 0.069 + 0.13)}
                y={-0.324 - lift}
                width={Math.max(1.3, r.name.length * 0.138 + 0.26)}
                height={0.713 + 2 * lift}
                rx=".07"
                fill="#fffefb"
                opacity=".935"
              />
              <text y={-0.04 - lift} fontWeight="600" fontSize=".232">
                {r.name}
              </text>
              <text y={0.261 - lift} fontSize=".206">
                {r.area.toFixed(1).replace(".", ",")} м²
              </text>
              {inner && (
                <text y={0.545 - lift} fontSize=".19" fill="#305e51">
                  {metres(c.w)} × {metres(c.d)}
                </text>
              )}
            </g>
          );
        })}
        {(inner ? innerChains : outerChains).map((c, i) => (
          <g key={(inner ? "i" : "o") + i}>{dim(...c)}</g>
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
