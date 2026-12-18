import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Box,
  LayoutPanelTop,
  House,
  Footprints,
  Plus,
  Minus,
  Scan,
  Hand,
  Orbit,
  Maximize,
  Minimize,
  Sun,
  Moon,
  Layers,
  ChevronDown,
  CircleHelp,
  X,
  BrickWall,
  Sofa,
  PanelTop,
  Check,
  Mouse,
  MoveUp,
  MoveDown,
  MoveLeft,
  MoveRight,
  Sunset,
  MapPin,
  RotateCcw,
  Scissors,
  Ruler,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import {
  area,
  rooms,
  walls,
  stoves,
  footprint,
  type Settings,
  type Mode,
} from "./model";
import { View } from "./view";
import { Plan } from "./Plan";
import "./style.css";
const modes: [Mode, string, LucideIcon][] = [
  ["plan", "План", LayoutPanelTop],
  ["model", "3D-модель", Box],
  ["exterior", "Екстер’єр", House],
  ["walk", "Прогулянка", Footprints],
];
const directions: [string, LucideIcon, string][] = [
  ["w", MoveUp, "Крок уперед"],
  ["a", MoveLeft, "Крок ліворуч"],
  ["s", MoveDown, "Крок назад"],
  ["d", MoveRight, "Крок праворуч"],
];
// The walk starts in the master bedroom.
const bedroom = Math.max(
  0,
  rooms.findIndex((r) => r.name === "Основна спальня"),
);
// The open page is kept in the URL hash (#plan, #model, #exterior, #walk),
// so a reload opens the same page.
const fromHash = (): Mode | null => {
  const id = window.location.hash.slice(1);
  return modes.some(([m]) => m === id) ? (id as Mode) : null;
};
const initial = fromHash() ?? "model";
const start: Settings = {
  mode: initial,
  furniture: true,
  walls: true,
  roof: initial === "exterior" || initial === "walk",
  // The 3D model opens with walls cut at 1.2 m, to look into the rooms.
  section: true,
  time: 14,
  level: false,
  pan: false,
  room: bedroom,
};
const ts = (v: number) =>
  String(Math.floor(v)).padStart(2, "0") +
  ":" +
  String(Math.round((v % 1) * 60)).padStart(2, "0");
function Toggle({
  text,
  object = text.toLowerCase(),
  icon: Icon,
  on,
  action,
}: {
  text: string;
  object?: string;
  icon: LucideIcon;
  on: boolean;
  action: () => void;
}) {
  return (
    <button
      className="toggle"
      aria-pressed={on}
      onClick={action}
      title={(on ? "Приховати " : "Показати ") + object}
    >
      <Icon />
      {text}
      <i />
    </button>
  );
}
function App() {
  const [s, set] = useState(start),
    [menu, show] = useState(false),
    [fs, setFs] = useState(false),
    [fail, setFail] = useState(false),
    // The plan opens with inside dimensions and furniture sizes.
    [inner, setInner] = useState(true),
    [sizes, setSizes] = useState(true);
  const element = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    svg = useRef<SVGSVGElement>(null),
    view = useRef<View | null>(null),
    dial = useRef<HTMLSpanElement>(null),
    percent = useRef<HTMLSpanElement>(null),
    marker = useRef<SVGGElement>(null),
    dialog = useRef<HTMLDialogElement>(null),
    picker = useRef<HTMLDivElement>(null);
  const [location, setLocation] = useState(bedroom);
  const walk = s.mode === "walk",
    plan = s.mode === "plan",
    model = s.mode === "model",
    outside = s.mode === "exterior";
  const patch = (value: Partial<Settings>) =>
    set((old) => ({ ...old, ...value }));
  function mode(m: Mode) {
    show(false);
    if (m === s.mode && !s.level) {
      view.current?.reset();
      return;
    }
    patch({
      mode: m,
      level: false,
      walls: true,
      roof: m === "exterior" || m === "walk",
      pan: false,
    });
  }
  useEffect(() => {
    const v = new View(
      element.current!,
      canvas.current!,
      svg.current!,
      start,
      (yaw, zoom, x, z) => {
        if (dial.current)
          dial.current.style.transform = "rotate(" + yaw + "rad)";
        if (percent.current)
          percent.current.textContent = Math.round(zoom * 100) + "%";
        if (marker.current) {
          const at = rooms.findIndex(
            (r) => x > r.x && x < r.x + r.w && z > r.z && z < r.z + r.d,
          );
          if (at !== -1) setLocation(at);
        }
        marker.current?.setAttribute(
          "transform",
          `translate(${x} ${z}) rotate(${(-yaw * 180) / Math.PI})`,
        );
      },
      () => {
        setFail(true);
        patch({ mode: "plan" });
      },
    );
    view.current = v;
    const click = (e: Event) => {
      if (!picker.current?.contains(e.target as Node)) show(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        show(false);
        setFs(!!document.fullscreenElement);
      }
    };
    const full = () => setFs(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", full);
    document.addEventListener("pointerdown", click);
    document.addEventListener("keydown", esc);
    return () => {
      v.dispose();
      document.removeEventListener("fullscreenchange", full);
      document.removeEventListener("pointerdown", click);
      document.removeEventListener("keydown", esc);
    };
  }, []);
  // The 3D model has no time of day control, so it keeps the default
  // afternoon light whatever time the exterior or walk was left at.
  useEffect(
    () => view.current?.update(s.mode === "model" ? { ...s, time: start.time } : s),
    [s],
  );
  useEffect(() => {
    if (window.location.hash !== "#" + s.mode)
      history.replaceState(null, "", "#" + s.mode);
  }, [s.mode]);
  useEffect(() => {
    // A hash typed or pasted into the address bar switches the page.
    const change = () => {
      const m = fromHash();
      if (m) mode(m);
    };
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  });
  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (fs) setFs(false);
      else await document.documentElement.requestFullscreen();
    } catch {
      setFs(!fs);
    }
  }
  const choose = (i: number) => {
    show(false);
    if (walk) {
      patch({ room: i });
      if (s.room === i) view.current?.reset();
    } else if (i === 1)
      patch({
        mode: "model",
        level: true,
        roof: true,
        walls: true,
        pan: false,
      });
    else if (s.level)
      patch({ mode: "model", level: false, roof: false, pan: false });
    else view.current?.reset();
  };
  const icon = (
    name: string,
    Icon: LucideIcon,
    fn: () => void,
    active?: boolean,
  ) => (
    <button
      type="button"
      className="icon"
      aria-label={name}
      title={name}
      aria-pressed={active}
      onClick={fn}
    >
      <Icon />
    </button>
  );
  const timeIcon =
    s.time >= 19.75 || s.time < 6 ? (
      <Moon />
    ) : s.time >= 17 || s.time < 8 ? (
      <Sunset />
    ) : (
      <Sun />
    );
  return (
    <div className={"app " + s.mode + (fs ? " wide" : "")}>
      <header>
        <div className="brand">
          <img src="/mark.svg" alt="" />
          Форма
        </div>
        <nav aria-label="Режим перегляду">
          {modes.map(([id, title, Icon]) => (
            <button
              key={id}
              disabled={fail && id !== "plan"}
              className={id === s.mode ? "chosen" : ""}
              aria-pressed={id === s.mode}
              onClick={() => mode(id)}
            >
              <Icon />
              {title}
            </button>
          ))}
        </nav>
        <div className="headTools">
          {icon("Як керувати переглядом", CircleHelp, () => {
            view.current?.keys.clear();
            dialog.current?.showModal();
          })}
          <i />
          {icon(
            fs ? "Вийти з повноекранного режиму" : "На весь екран",
            fs ? Minimize : Maximize,
            fullscreen,
          )}
        </div>
      </header>
      <main>
        <div className={"viewport " + (s.pan ? "pan" : "")} ref={element}>
          <canvas
            ref={canvas}
            style={{ display: plan ? "none" : "block" }}
            aria-label="Інтерактивна 3D-модель будинку"
          />
          <Plan
            ref={svg}
            show={plan}
            furn={s.furniture}
            inner={inner}
            sizes={sizes}
          />
        </div>
        <section className="info">
          {!walk && (
            <div className="summary">
              <h1>Проект 143</h1>
              <div>
                {area.replace(".", ",")} м² <b /> {rooms.length} приміщень <b />{" "}
                1 поверх
              </div>
            </div>
          )}
          <div className="picker" ref={picker}>
            <button
              className="select panel"
              aria-expanded={menu}
              onClick={() => show(!menu)}
            >
              {walk ? <MapPin /> : <Layers />}
              {walk ? rooms[location].name : s.level ? "Дах" : "Перший поверх"}
              <ChevronDown />
            </button>
            {menu && (
              <div className="options panel">
                {(walk
                  ? rooms.map((r) => r.name)
                  : ["Перший поверх", "Дах"]
                ).map((label, i) => (
                  <button
                    key={label}
                    disabled={fail && i === 1}
                    onClick={() => choose(i)}
                  >
                    {label}
                    {(walk ? location === i : i === Number(s.level)) && (
                      <Check />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>
        {fail && (
          <div className="notice panel">
            Для перегляду 3D-моделі потрібен WebGL. Увімкніть апаратне
            прискорення у браузері й оновіть сторінку.
          </div>
        )}
        {walk ? (
          <svg
            className="mini panel"
            viewBox="-.55 -.55 14.3 10.95"
            aria-label="Ваше положення на плані"
          >
            {/* Turned like the plan drawing, so the entrance is at the bottom. */}
            <g transform="rotate(180 6.6 4.925)">
              {walls.map((a, i) => {
                const v = [
                  a.start,
                  ...a.holes
                    .filter((o) => o.kind === "door")
                    .flatMap((o) => [o.c - o.w / 2, o.c + o.w / 2]),
                  a.end,
                ];
                return v.map((t, j) => {
                  if (j % 2) return null;
                  const r = footprint(a, t, v[j + 1]);
                  return (
                    <rect
                      key={i + "-" + j}
                      x={r.x}
                      y={r.z}
                      width={r.w}
                      height={r.d}
                      fill="#59635d"
                    />
                  );
                });
              })}
              {stoves.map((v, i) => (
                <rect
                  key={"s" + i}
                  x={v.x}
                  y={v.z}
                  width={v.w}
                  height={v.d}
                  fill="#9aa19c"
                />
              ))}
              <g ref={marker}>
                <path
                  d="M0 0L-1.3 -2.1Q0 -2.9 1.3 -2.1Z"
                  fill="#559580"
                  opacity=".41"
                />
                <circle r=".4" fill="#175a45" stroke="white" strokeWidth=".13" />
              </g>
            </g>
          </svg>
        ) : (
          <button
            aria-label={plan ? "Відцентрувати план" : "Зорієнтувати на північ"}
            title={plan ? "Відцентрувати план" : "Зорієнтувати на північ"}
            className="compass"
            onClick={() =>
              plan ? view.current?.reset() : view.current?.north()
            }
          >
            <span ref={dial}>
              <b>Пн</b>
              <svg viewBox="0 0 60 60">
                <circle
                  cx="30"
                  cy="30"
                  r="26"
                  stroke="currentColor"
                  strokeOpacity=".45"
                  fill="none"
                />
                <path
                  d="M30 4V9M4 30H9M51 30H56M30 51V56"
                  stroke="currentColor"
                />
                <path d="M30 12L36 34L30 31L24 34Z" fill="currentColor" />
                <path
                  d="M30 48L36 34L30 31L24 34Z"
                  fill="currentColor"
                  opacity=".34"
                />
              </svg>
            </span>
          </button>
        )}
        <aside>
          {(model || outside) && (
            <div className="panel tool">
              {icon("Обертання", Orbit, () => patch({ pan: false }), !s.pan)}
              {icon("Переміщення", Hand, () => patch({ pan: true }), s.pan)}
            </div>
          )}
          <div className="panel tool">
            {icon("Збільшити", Plus, () => view.current?.magnify(1.18))}
            <span ref={percent}>100%</span>
            {icon("Зменшити", Minus, () => view.current?.magnify(1 / 1.18))}
            <hr />
            {icon(
              walk
                ? "Повернутися до вибраного приміщення"
                : "Відновити початковий вигляд",
              walk ? RotateCcw : Scan,
              () => view.current?.reset(),
            )}
          </div>
        </aside>
        {walk && (
          <div className="moveKeys">
            {directions.map(([key, Icon, label]) => (
              <button
                key={key}
                className="panel"
                aria-label={label}
                title={label}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  view.current?.keys.add(key);
                }}
                onLostPointerCapture={() => view.current?.keys.delete(key)}
              >
                <Icon />
              </button>
            ))}
          </div>
        )}
        <div className="bottom">
          <div className="panel controls">
            <div className="switches">
              {!plan && !walk && (
                <>
                  <Toggle
                    text="Стіни"
                    icon={BrickWall}
                    on={s.walls}
                    action={() => patch({ walls: !s.walls })}
                  />
                  {outside && (
                    <Toggle
                      text="Стеля"
                      object="стелю"
                      icon={PanelTop}
                      on={s.roof}
                      action={() =>
                        // The section belongs to the 3D model, so the exterior
                        // roof leaves it as it is.
                        patch({ roof: !s.roof, level: false })
                      }
                    />
                  )}
                  {model && (
                    <Toggle
                      text="Зріз"
                      object="зріз стін"
                      icon={Scissors}
                      on={s.section}
                      action={() =>
                        patch({ section: !s.section, roof: false, level: false })
                      }
                    />
                  )}
                </>
              )}
              <Toggle
                text="Меблі"
                icon={Sofa}
                on={s.furniture}
                action={() => patch({ furniture: !s.furniture })}
              />
              {plan && (
                <Toggle
                  text="Габарити"
                  object="габарити меблів, см"
                  icon={Ruler}
                  on={sizes && s.furniture}
                  action={() => {
                    // Sizes are drawn on the furniture, so they bring it back.
                    const on = !(sizes && s.furniture);
                    setSizes(on);
                    if (on) patch({ furniture: true });
                  }}
                />
              )}
            </div>
            {plan ? (
              <div className="units" role="group" aria-label="Розміри в метрах">
                <span>Розміри, м</span>
                <div className="segments">
                  {(
                    [
                      [false, "Зовнішні", "Зовнішні габарити й розміри по осях стін"],
                      [true, "Внутрішні", "Чисті розміри між стінами всередині"],
                    ] as const
                  ).map(([value, label, hint]) => (
                    <button
                      key={label}
                      type="button"
                      aria-pressed={inner === value}
                      title={hint}
                      onClick={() => setInner(value)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              !model && (
                <label className="time">
                  {timeIcon}
                  <input
                    type="range"
                    min="5"
                    max="22"
                    step=".25"
                    value={s.time}
                    aria-label="Час доби"
                    aria-valuetext={ts(s.time)}
                    style={
                      {
                        "--value": ((s.time - 5) * 100) / 17 + "%",
                      } as React.CSSProperties
                    }
                    onInput={(e) =>
                      patch({ time: Number(e.currentTarget.value) })
                    }
                  />
                  <time>{ts(s.time)}</time>
                </label>
              )
            )}
          </div>
          <div className="hint">
            {walk ? (
              <>
                <strong>W A S D</strong> — рух <b /> Перетягуйте, щоб озирнутися{" "}
                <b /> Утримуйте Shift, щоб іти швидше
              </>
            ) : (
              <>
                <Mouse />{" "}
                {s.pan || plan
                  ? "Перетягуйте зображення"
                  : "Перетягуйте, щоб обертати"}{" "}
                <b /> Коліщатко — масштаб
                {!plan && !s.pan && (
                  <>
                    <b /> Права кнопка — переміщення
                  </>
                )}
              </>
            )}
          </div>
        </div>
      </main>
      <dialog
        ref={dialog}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <article>
          <div className="row">
            <h2>Як керувати переглядом</h2>
            {icon("Закрити", X, () => dialog.current?.close())}
          </div>
          <h3>Огляд моделі</h3>
          <p>
            Щоб обертати модель, перетягуйте її мишею. Щоб змістити зображення,
            перетягніть його правою кнопкою миші або проведіть двома пальцями.
            Також можна вибрати інструмент із долонею. Змінюйте масштаб
            коліщатком або зводьте й розводьте пальці. Клавіша 0 відновлює
            початковий вигляд. Без стелі стіни мають повну висоту. Перемикач
            «Зріз» обрізає їх на висоті 1,2 м, щоб зазирнути в кімнати.
          </p>
          <h3>Прогулянка будинком</h3>
          <p>
            Виберіть приміщення. Щоб озирнутися, перетягуйте зображення. Для
            руху використовуйте клавіші W, A, S, D або кнопки на екрані. Стрілки
            вгору й униз відповідають за рух, ліворуч і праворуч — за повороти.
            Міжкімнатні двері відчинені.
          </p>
          <h3>Проект 143</h3>
          <p>
            Загальна площа восьми приміщень за планом становить{" "}
            {area.replace(".", ",")} м². Площа під печами до неї не входить.
            Будинок має 13,20 × 9,85 м, висота стель — 2,55 і 3,00 м. Розміри
            кімнат узято з обміру, а товщина стін і розміри прорізів орієнтовні.
          </p>
          <p>
            Дах, вхідні сходи, оздоблення, призначення приміщень та озеленення
            запропоновано для цієї візуалізації. Північ умовно позначено внизу
            плану, бо план показано входом донизу. Освітлення показує приблизний рух сонця протягом дня. Перед
            будівництвом перевірте розміри на місці.
          </p>
        </article>
      </dialog>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
