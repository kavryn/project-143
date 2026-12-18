declare global {
  const THREE: any;
}
const T = THREE;
let seed = 137;
export function random() {
  seed = (1664525 * seed + 1013904223) >>> 0;
  return seed / 4294967296;
}
type Painter = (c: CanvasRenderingContext2D, n: number) => void;
function texture(paint: Painter, n = 512) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = n;
  const c = canvas.getContext("2d")!;
  paint(c, n);
  const map = new T.CanvasTexture(canvas);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 4;
  return map;
}
const noise = (c: CanvasRenderingContext2D, n: number, power: number) => {
  const img = c.getImageData(0, 0, n, n),
    data = img.data;
  for (let i = 0; i < data.length; i += 4) {
    const b = power * (random() + random() - 1);
    for (let j = 0; j < 3; j++) data[i + j] += b;
  }
  c.putImageData(img, 0, 0);
};
function grain(boards: boolean) {
  return texture((c, n) => {
    c.fillStyle = "#eed7b9";
    c.fillRect(0, 0, n, n);
    const h = boards ? 64 : n;
    for (let y = 0; y < n; y += h) {
      for (
        let x = boards ? -Math.floor(random() * 480) : 0;
        x < n;
        x += boards ? 512 : n
      ) {
        c.save();
        c.beginPath();
        c.rect(x, y, boards ? 512 : n, h);
        c.clip();
        c.fillStyle = "rgba(127,85,45," + (0.02 + random() * 0.17) + ")";
        c.fillRect(x, y, n, h);
        if (boards) {
          c.strokeStyle = "#927860";
          c.lineWidth = 1.9;
          c.strokeRect(x, y, 512, h);
          c.strokeStyle = "#fff1dd";
          c.lineWidth = 1;
          c.strokeRect(x + 1.4, y + 1.4, 509, h - 2.8);
        }
        const k = random() * 410 + x,
          m = y + random() * h;
        for (let j = 0; j < h * 2; j++) {
          const yy = y + random() * h;
          c.strokeStyle =
            random() > 0.45
              ? "rgba(97,49,25," + random() * 0.15 + ")"
              : "rgba(255,247,224," + random() * 0.31 + ")";
          c.lineWidth = random() * 1.8;
          c.beginPath();
          for (let i = x; i <= x + n; i += 5) {
            const r = Math.pow((i - k) / 40, 2) + Math.pow((yy - m) / 10, 2);
            c.lineTo(
              i,
              yy +
                Math.sin(i / 46 + yy / 41) * 1.3 +
                Math.sign(yy - m) * Math.exp(-r * 0.5) * 5 +
                random() * 0.8,
            );
          }
          c.stroke();
        }
        c.restore();
      }
    }
    noise(c, n, 12);
  }, 1024);
}
function mineral(tiled = false) {
  return texture((c, n) => {
    c.fillStyle = "#f5f1ea";
    c.fillRect(0, 0, n, n);
    for (let i = 0; i < 3600; i++) {
      c.fillStyle = "rgba(117,99,79," + random() * 0.055 + ")";
      c.beginPath();
      c.ellipse(
        random() * n,
        random() * n,
        random() * 28,
        random() * 9,
        -0.3,
        0,
        7,
      );
      c.fill();
    }
    if (tiled) {
      c.lineWidth = 2;
      c.strokeStyle = "#99958e";
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++) c.strokeRect(i * 128, j * 128, 128, 128);
    } else
      for (let i = 0; i < 24; i++) {
        let z = random() * n;
        c.beginPath();
        c.moveTo(0, z);
        for (let x = 0; x < n; x += 3) c.lineTo(x, (z += random() * 7 - 4.7));
        c.lineWidth = random() * 1.5;
        c.strokeStyle = "#84674730";
        c.stroke();
      }
    noise(c, n, 13);
  });
}
function textile(rug = false) {
  const t = texture((c, n) => {
    c.fillStyle = "#e5dfd5";
    c.fillRect(0, 0, n, n);
    for (let i = 0; i < n; i += 3) {
      c.fillStyle = "#fffaf390";
      c.fillRect(0, i, n, 1);
      c.fillStyle = "#4c3d2b22";
      c.fillRect(i, 0, 1, n);
    }
    if (rug)
      for (const d of [9, 13, 24, 26, 31]) {
        c.strokeStyle = "#76634866";
        c.lineWidth = d === 24 ? 5 : 2;
        c.strokeRect(d, d, n - 2 * d, n - 2 * d);
      }
    noise(c, n, 34);
  });
  if (!rug) t.repeat.set(2, 2);
  return t;
}
function art() {
  return texture((c, n) => {
    c.fillStyle = "#faf4e7";
    c.fillRect(0, 0, n, n);
    c.fillStyle = "#ad6642";
    c.beginPath();
    c.arc(328, 183, 112, 0, 7);
    c.fill();
    c.fillStyle = "#b9ac8f";
    c.beginPath();
    c.ellipse(46, 404, 391, 169, 0.29, 0, 7);
    c.fill();
    c.fillStyle = "#333f34";
    c.beginPath();
    c.ellipse(421, 486, 326, 157, -0.43, 0, 7);
    c.fill();
    c.strokeStyle = "#402f23";
    c.lineWidth = 3;
    for (let i = 0; i < 15; i++) {
      c.beginPath();
      c.arc(112, 285, 79 + i * 5.5, 3.3, 5.03);
      c.stroke();
    }
    noise(c, n, 14);
  });
}
export function materials() {
  const m: Record<string, any> = {};
  const add = (
    key: string,
    color: string,
    map?: any,
    roughness = 0.78,
    metalness = 0,
    bump = 0,
  ) => {
    m[key] = new T.MeshStandardMaterial({
      color,
      roughness,
      metalness,
      ...(map ? { map } : {}),
      ...(bump ? { bumpMap: map, bumpScale: bump } : {}),
    });
  };
  const oak = grain(true),
    wood = grain(false),
    cloth = textile(),
    stone = mineral(),
    tile = mineral(true);
  oak.repeat.set(4.4, 3.28);
  tile.repeat.set(1.55, 1.54);
  add("oak", "#f0dfca", oak, 0.61, 0, 0.012);
  add("wood", "#ccaa84", wood, 0.57, 0, 0.004);
  add("walnut", "#936346", wood, 0.52, 0, 0.006);
  add("darkwood", "#614637", wood, 0.58);
  add("stone", "#dad6cf", tile, 0.58, 0, 0.008);
  add("tile", "#b8bbb5", tile, 0.43, 0, 0.009);
  add("marble", "#fffcf4", stone, 0.34, 0, 0.006);
  add("kachel", "#f1e9dc", tile, 0.27, 0, 0.007);
  // Dark terracotta glazed tiles, like the main bedroom stove reference.
  add("terracotta", "#8a3f22", tile, 0.2, 0, 0.007);
  add("art", "#ffffff", art());
  add("rug", "#fffefa", textile(true), 0.97, 0, 0.025);
  add("rug2", "#babeb6", textile(true), 0.98, 0, 0.02);
  const fabric = {
    cream: "#fffef7",
    linen: "#e6d6bf",
    sage: "#89937e",
    forest: "#536b57",
    clay: "#c07d57",
    sand: "#ccae8c",
    ivory: "#fffcf5",
    slate: "#62676a",
  };
  for (const [key, color] of Object.entries(fabric))
    add(key, color, cloth, 0.92, 0, 0.018);
  const solid = {
    plaster: "#f5f1e9",
    cap: "#fffdfa",
    base: "#ded9d1",
    reveal: "#948778",
    black: "#222524",
    roof: "#43494a",
    soil: "#493629",
    paper: "#efeadf",
    pot: "#c7bbaa",
    earth: "#af6040",
    olive: "#758047",
    leaf: "#405e34",
    leaf2: "#23412a",
    leaf3: "#889962",
    green: "#526941",
    bark: "#6f5943",
    screen: "#141b20",
    water: "#87a9ac",
    curtain: "#fff9ed",
    ink: "#3c4140",
    // Matt painted fronts of the main bedroom wardrobe and chest of drawers.
    lacquer: "#e9dfd0",
  };
  for (const [k, v] of Object.entries(solid)) add(k, v);
  add(
    "grass",
    "#78905b",
    texture((c, n) => {
      c.fillStyle = "#e4eac9";
      c.fillRect(0, 0, n, n);
      noise(c, n, 76);
    }),
  );
  m.grass.map.repeat.set(40, 40);
  add("seam", "#363b3b", undefined, 0.72, 0.13);
  add("brass", "#b99256", undefined, 0.26, 0.43);
  add("metal", "#555b5e", undefined, 0.32, 0.54);
  add("steel", "#babfc0", undefined, 0.24, 0.31);
  m.glass = new T.MeshPhongMaterial({
    color: 0x9cc2cd,
    transparent: true,
    opacity: 0.19,
    shininess: 110,
    depthWrite: false,
    side: T.DoubleSide,
  });
  m.glow = new T.MeshStandardMaterial({
    color: 0xfff5de,
    emissive: 0xffbe72,
    emissiveIntensity: 0.18,
  });
  for (const [key, blur, opacity] of [
    ["ao", 24, 0.49],
    ["shade", 40, 0.28],
    ["baseShade", 32, 0.35],
  ] as const) {
    const map = texture((c, n) => {
      c.shadowBlur = blur;
      c.shadowColor = "#211809";
      c.fillStyle = "#211809";
      c.shadowOffsetX = n;
      c.fillRect(65 - n, 65, n - 130, n - 130);
    }, 256);
    m[key] = new T.MeshBasicMaterial({
      map,
      opacity,
      transparent: true,
      depthWrite: false,
    });
  }
  const greenery = texture((c, n) => {
    // A crown of overlapping sprays. Alpha testing keeps the openings between leaves.
    c.lineCap = "round";
    for (let i = 0; i < 76; i++) {
      const a = i * 2.39997,
        r = 0.33 * n * Math.sqrt(random());
      const x = n * 0.5 + Math.sin(a) * r,
        y = n * 0.5 + Math.cos(a) * r;
      c.strokeStyle = "#635844";
      c.lineWidth = 1.7;
      c.beginPath();
      c.moveTo(n * 0.5, n * 0.5);
      c.quadraticCurveTo(x, n * 0.5, x, y);
      c.stroke();
      const light = 42 + random() * 37 - (y / n) * 12;
      for (let j = 0; j < 53; j++) {
        const u = x + (random() + random() - 1) * 86,
          v = y + (random() + random() - 1) * 82;
        c.fillStyle =
          "hsl(" +
          (62 + random() * 36) +
          ", " +
          (19 + random() * 18) +
          "%, " +
          (light + random() * 18 - 14) +
          "%)";
        c.beginPath();
        c.ellipse(
          u,
          v,
          3 + random() * 8,
          2 + random() * 3,
          random() * 3.14,
          0,
          6.29,
        );
        c.fill();
      }
    }
  });
  for (const [k, color] of [
    ["crown", "#a8b882"],
    ["canopy", "#d6d099"],
    ["hedge", "#707e5c"],
  ]) {
    m[k] = new T.MeshStandardMaterial({
      map: greenery,
      alphaTest: 0.57,
      side: T.DoubleSide,
      color,
      roughness: 1,
    });
  }
  const pool = texture((c, n) => {
    const light = c.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
    light.addColorStop(0, "rgba(255,196,109,.98)");
    light.addColorStop(0.39, "rgba(255,156,60,.49)");
    light.addColorStop(1, "rgba(255,144,58,0)");
    c.fillStyle = light;
    c.fillRect(0, 0, n, n);
  });
  m.sconce = new T.MeshBasicMaterial({
    map: pool,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  return m;
}
