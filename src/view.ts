import { house } from "./house";
import { blocked, joint, rooms, type Settings } from "./model";
import { M, pi } from "./shapes";
const T = THREE;
const clamp = (a: number, b: number, c: number) => Math.max(b, Math.min(c, a));
type Sink = (yaw: number, zoom: number, x: number, z: number) => void;
export class View {
  scene = new T.Scene();
  ortho = new T.OrthographicCamera(-10, 10, 10, -10, 0.08, 120);
  perspective = new T.PerspectiveCamera(54, 1, 0.035, 125);
  sceneModel: ReturnType<typeof house> | undefined;
  renderer: any;
  sun = new T.DirectionalLight(0xffefd8, 1);
  hemi = new T.HemisphereLight(0xfffaff, 0xf3e4d5, 0.825);
  lights: any[] = [];
  width = 0;
  height = 0;
  angle = 0.474;
  pitch = 0.897;
  zoom = 1;
  x = 6.6;
  z = 4.87;
  px = 0;
  py = 0;
  keys = new Set<string>();
  settings: Settings;
  dirty = true;
  last = 0;
  frame = 0;
  pointers = new Map<number, number[]>();
  cleanup = new AbortController();
  observer: ResizeObserver;
  constructor(
    public area: HTMLElement,
    public canvas: HTMLCanvasElement,
    public svg: SVGSVGElement,
    initial: Settings,
    public sink: Sink,
    public unavailable: () => void,
  ) {
    this.settings = initial;
    try {
      this.renderer = new T.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = T.PCFSoftShadowMap;
      this.sceneModel = house(this.scene);
      this.scene.add(this.sun, this.hemi, this.sun.target);
      this.sun.castShadow = true;
      this.sun.shadow.mapSize.set(2048, 2048);
      Object.assign(this.sun.shadow.camera, {
        left: -12,
        right: 12,
        top: 12,
        bottom: -12,
        near: 1,
        far: 60,
      });
      this.sun.shadow.camera.updateProjectionMatrix();
      this.renderer.shadowMap.autoUpdate = false;
      this.sun.shadow.bias = -0.00019;
      this.sun.target.position.set(6.6, 0, 4.9);
      for (const r of rooms) {
        const lamp = new T.PointLight(0xffbf81, 0, 5.6, 2);
        lamp.position.set(
          r.x + r.w / 2,
          r.z < joint ? 2.28 : 2.65,
          r.z + r.d / 2,
        );
        this.lights.push(lamp);
        this.scene.add(lamp);
      }
    } catch (error) {
      console.error(error);
      this.renderer = null;
      unavailable();
    }
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(area);
    const on = (target: EventTarget, key: string, fn: (e: any) => void) =>
      target.addEventListener(key, fn, {
        signal: this.cleanup.signal,
        passive: false,
      });
    on(area, "contextmenu", (e) => e.preventDefault());
    on(area, "pointerdown", (e) => {
      this.pointers.set(e.pointerId, [e.clientX, e.clientY]);
      area.setPointerCapture(e.pointerId);
      area.classList.add("dragging");
    });
    on(area, "pointermove", (e) => {
      const pt = this.pointers.get(e.pointerId);
      if (!pt) return;
      const dx = e.clientX - pt[0],
        dy = e.clientY - pt[1];
      const other = Array.from(this.pointers.entries()).find(
        ([id]) => id !== e.pointerId,
      )?.[1];
      if (other) {
        const dist = (x: number, y: number) =>
          Math.hypot(other[0] - x, other[1] - y);
        this.magnify(
          dist(e.clientX, e.clientY) /
            Math.max(1, dist(...(pt as [number, number]))),
        );
        if (this.settings.mode !== "walk") this.move(dx * 0.5, dy * 0.5);
      } else if (this.settings.mode === "walk") {
        this.angle -= dx * 0.005;
        this.pitch = clamp(this.pitch + dy * 0.004, -1.29, 1.29);
      } else if (
        this.settings.mode === "plan" ||
        this.settings.pan ||
        e.buttons !== 1 ||
        e.shiftKey
      )
        this.move(dx, dy);
      else {
        this.angle -= dx * 0.007;
        this.pitch = clamp(
          this.pitch + dy * 0.005,
          this.settings.mode === "model" ? 0.09 : 0.043,
          1.565,
        );
      }
      this.pointers.set(e.pointerId, [e.clientX, e.clientY]);
      this.dirty = true;
    });
    const end = (e: PointerEvent) => {
      this.pointers.delete(e.pointerId);
      if (!this.pointers.size) area.classList.remove("dragging");
    };
    on(area, "pointerup", end);
    on(area, "pointercancel", end);
    on(area, "lostpointercapture", end);
    on(area, "wheel", (e) => {
      e.preventDefault();
      this.magnify(Math.exp(-clamp(e.deltaY, -180, 180) * 0.0017));
    });
    on(window, "keydown", (e) => {
      if (
        e.target.closest?.("dialog,select") ||
        (e.target.closest?.("input") && e.key.startsWith("Arrow")) ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey
      )
        return;
      const key = e.code?.startsWith("Key")
        ? e.code.slice(3).toLowerCase()
        : e.key.toLowerCase();
      if (key === "0") this.reset();
      if (key === "+" || key === "=") this.magnify(1.16);
      if (key === "-") this.magnify(0.862);
      if (
        this.settings.mode === "walk" &&
        [
          "w",
          "a",
          "s",
          "d",
          "arrowup",
          "arrowdown",
          "arrowleft",
          "arrowright",
          "shift",
        ].includes(key)
      ) {
        e.preventDefault();
        this.keys.add(key);
      }
    });
    on(window, "keyup", (e) =>
      this.keys.delete(
        e.code?.startsWith("Key")
          ? e.code.slice(3).toLowerCase()
          : e.key.toLowerCase(),
      ),
    );
    on(window, "blur", () => this.keys.clear());
    this.resize();
    this.reset();
    this.update(initial);
    this.tick(0);
  }
  resize() {
    this.width = this.area.clientWidth || 1;
    this.height = this.area.clientHeight || 1;
    this.renderer?.setSize(this.width, this.height, false);
    this.dirty = true;
  }
  reset() {
    this.zoom = 1;
    this.px = this.py = 0;
    this.x = 6.6;
    this.z = 4.78;
    // Default views look from the entrance side, which puts the entrance at the
    // bottom of the screen. The plan drawing is turned to match.
    this.angle = pi + 0.45;
    this.pitch = 0.79;
    if (this.settings.mode === "exterior") {
      this.angle = pi + 0.51;
      this.pitch = 0.224;
    }
    if (this.settings.level) {
      this.pitch = 1.565;
      this.angle = pi;
    }
    if (this.settings.mode === "plan") this.angle = pi;
    if (this.settings.mode === "walk") {
      const [x, z, a, b] = rooms[this.settings.room].eye;
      this.x = x;
      this.z = z;
      this.angle = Math.atan2(x - a, z - b);
      this.pitch = 0.189;
    }
    this.dirty = true;
    this.keys.clear();
  }
  north() {
    this.angle = 0;
    this.dirty = true;
  }
  magnify(factor: number) {
    const old = this.zoom;
    this.zoom = clamp(
      this.zoom * factor,
      this.settings.mode === "walk" ? 0.74 : 0.45,
      this.settings.mode === "walk" ? 1.86 : 5.5,
    );
    this.px *= this.zoom / old;
    this.py *= this.zoom / old;
    this.dirty = true;
  }
  move(dx: number, dy: number) {
    if (this.settings.mode === "plan") {
      this.px += dx;
      this.py += dy;
      return;
    }
    const k = this.span() / this.height / this.zoom;
    const u = dy / Math.max(0.34, Math.sin(this.pitch));
    this.x -= k * (dx * Math.cos(this.angle) + u * Math.sin(this.angle));
    this.z -= k * (-dx * Math.sin(this.angle) + u * Math.cos(this.angle));
  }
  span() {
    const narrow = this.width < 760;
    const avail = Math.max(
      this.height * 0.52,
      this.height - (narrow ? 249 : 120),
    );
    return Math.max(
      ((this.settings.level ? 12.88 : 12.49) * this.height) / avail,
      (17.23 * this.height) / (this.width * (narrow ? 0.94 : 0.85)),
    );
  }
  update(s: Settings) {
    const old = this.settings;
    this.settings = s;
    if (old.mode !== s.mode || old.room !== s.room || old.level !== s.level)
      this.reset();
    if (
      s.mode === "walk" &&
      s.furniture &&
      !old.furniture &&
      blocked(this.x, this.z, true)
    )
      this.reset();
    const h = this.sceneModel;
    if (h && s.mode !== "plan") {
      const cut = s.mode === "model" && s.section && !s.roof;
      h.slice.visible = cut && s.walls;
      h.full.visible = !cut && s.walls;
      h.ceiling.visible = s.roof;
      h.decor.visible = !cut && s.furniture && s.walls;
      h.furn.visible = s.furniture && !cut;
      h.mini.visible = s.furniture && cut;
      h.land.visible = s.mode !== "model";
      h.pad.visible = !h.land.visible;
      if (h.land.visible) h.plantGarden();
      h.shade();
      this.renderer.shadowMap.needsUpdate = true;
      const t = s.time,
        day = clamp(Math.sin(((t - 5.75) / 14.4) * pi) * 2.38, 0, 1);
      const elev = Math.max(0.045, Math.sin(((t - 5.75) / 14.4) * pi) * 1.057);
      const a = (t - 13.1) * 0.233;
      this.sun.position.set(
        6.6 - Math.sin(a) * 24 * Math.cos(elev),
        24 * Math.sin(elev),
        4.9 + Math.cos(a) * 24 * Math.cos(elev),
      );
      this.sun.color.set(0xffab64).lerp(new T.Color(0xfff5e6), elev * 0.92);
      this.sun.intensity = day * (h.land.visible ? 0.67 : 0.427);
      this.hemi.color.set(0x8fa2d9).lerp(new T.Color(0xfffaff), day);
      this.hemi.intensity = 0.37 + day * (s.mode === "model" && !s.roof ? 0.431 : 0.382);
      this.lights.forEach(
        (l, i) =>
          (l.intensity =
            (1 - day) * (i === 1 || i === 3 ? 1.95 : 1.15) +
            (s.mode === "walk" ? 0.63 : 0)),
      );
      M.glow.emissiveIntensity = 0.21 + 1.33 * (1 - day);
      M.sconce.opacity = (1 - day) * 0.97;
      const sky = new T.Color(0x172237)
        .lerp(new T.Color(0xf6c6a3), Math.min(day * 1.91, 1))
        .lerp(new T.Color(0xd0e4f0), Math.max(day * 2 - 1, 0));
      this.scene.background = h.land.visible ? sky : null;
      this.scene.fog = h.land.visible ? new T.Fog(sky, 19, 49) : null;
    }
    this.dirty = true;
  }
  walk(dt: number) {
    const held = (s: string) => (this.keys.has(s) ? 1 : 0);
    const f = held("w") + held("arrowup") - held("s") - held("arrowdown"),
      r = held("d") - held("a");
    this.angle += dt * 1.81 * (held("arrowleft") - held("arrowright"));
    const speed =
      (dt * (held("shift") ? 3.1 : 1.82)) / Math.max(1, Math.hypot(f, r));
    const dx = speed * (r * Math.cos(this.angle) - f * Math.sin(this.angle)),
      dz = speed * (-r * Math.sin(this.angle) - f * Math.cos(this.angle));
    const count = Math.max(1, Math.ceil(speed / 0.05));
    for (let j = 0; j < count; j++) {
      if (!blocked(this.x + dx / count, this.z, this.settings.furniture))
        this.x += dx / count;
      if (!blocked(this.x, this.z + dz / count, this.settings.furniture))
        this.z += dz / count;
    }
    this.dirty = true;
  }
  render() {
    const {
        width: w,
        height: h,
        angle: a,
        pitch: p,
        x,
        z,
        zoom,
        settings: s,
      } = this,
      ratio = w / h;
    if (s.mode === "plan") {
      this.svg.style.transform =
        "translate(" + this.px + "px," + this.py + "px) scale(" + zoom + ")";
    } else if (this.renderer) {
      const iso = s.mode === "model",
        walk = s.mode === "walk";
      const cam = iso ? this.ortho : this.perspective;
      let distance = 0,
        eye = 1.57;
      if (iso) {
        const v = this.span() / (2 * zoom),
          u = v * ratio;
        Object.assign(cam, { left: -u, right: u, top: v, bottom: -v });
        distance = 38;
        eye = (s.roof ? 1.24 : 0.36) - Math.min(1.28, (56 * v * 2) / h);
        if (w < 760) eye += 0.67;
      } else {
        cam.aspect = ratio;
        cam.fov = walk ? clamp(76 / Math.sqrt(ratio), 59, 87) / zoom : 48;
        distance = walk ? 0 : Math.max(17.05, 20.3 / ratio) / zoom;
        if (!walk) {
          eye = 1.13;
          const wanted = distance;
          distance = clamp(distance, 9.35, 17.8);
          cam.fov = clamp(
            (2 *
              Math.atan((Math.tan((pi * 48) / 360) * wanted) / distance) *
              180) /
              pi,
            7,
            135,
          );
        }
      }
      cam.updateProjectionMatrix();
      const dir = new T.Vector3(
        Math.sin(a) * Math.cos(p),
        Math.sin(p),
        Math.cos(a) * Math.cos(p),
      );
      cam.position.set(x, eye, z).addScaledVector(dir, distance);
      cam.lookAt(new T.Vector3(x, eye, z).addScaledVector(dir, -1));
      this.renderer.render(this.scene, cam);
    }
    this.sink(a, zoom, x, z);
  }
  tick = (time: number) => {
    if (this.settings.mode === "walk" && this.keys.size)
      this.walk(Math.min(0.07, (time - this.last) * 0.001));
    this.last = time;
    if (this.dirty) {
      this.dirty = false;
      this.render();
    }
    this.frame = requestAnimationFrame(this.tick);
  };
  dispose() {
    cancelAnimationFrame(this.frame);
    this.cleanup.abort();
    this.observer.disconnect();
    this.renderer?.dispose();
  }
}
