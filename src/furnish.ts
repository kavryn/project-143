import { box, group, cyl, oval, shadow, pi, plant, stem, mesh } from "./shapes";
import { mirror, rounded, cutFrame } from "./mirror";
import { random } from "./materials";
const T = THREE;
import { sectionHeight, type Item } from "./model";
export function furnish(parent: any, f: Item, cut: boolean) {
  const { w, d, style: s } = f,
    g = group(parent, f.x, 0, f.z, (f.turn * pi) / 2);
  const b = (
    k: string,
    x: number,
    y: number,
    z: number,
    W: number,
    H: number,
    D: number,
    r = 0,
  ) => box(g, k, x, y, z, W, H, D, r);
  const c = (
    k: string,
    x: number,
    y: number,
    z: number,
    R: number,
    H: number,
    B = R,
  ) => cyl(g, k, x, y, z, R, H, B);
  function legs(h: number, r = 0.028, k = "walnut", offset = 0.07) {
    for (const i of [-1, 1])
      for (const j of [-1, 1])
        c(k, (w / 2 - offset) * i, h / 2, (d / 2 - offset) * j, r, h, r * 0.78);
  }
  function books(x: number, y: number, z: number) {
    for (let i = 0; i < 3; i++)
      b(
        ["darkwood", "paper", "earth"][i],
        x,
        y + i * 0.034 + 0.017,
        z,
        0.27,
        0.033,
        0.19,
      ).rotation.y = 0.1 * i;
  }
  function pillows(x: number, y: number, z: number, k: string, a = 0) {
    const u = group(g, x, y, z, a);
    box(u, k, 0, 0, 0, 0.47, 0.45, 0.19, 0.09).rotation.set(-0.19, 0, 0.16);
  }
  if (!["rug", "mirror", "tv"].includes(f.kind))
    shadow(g, 0, 0.033, 0, w * 1.04, d * 1.04);
  switch (f.kind) {
    case "rug":
      b(s ? "rug2" : "rug", 0, 0.015, 0, w, 0.027, d, 0.012);
      shadow(g, 0, 0.007, 0, w * 0.99, d * 0.99, "shade");
      break;
    case "bed": {
      const color = s ? "sage" : "sand";
      b("walnut", 0, 0.15, 0, w - 0.19, 0.25, d - 0.14, 0.035);
      b("linen", 0, 0.302, 0, w, 0.29, d, 0.073);
      b("cream", 0, 0.506, 0, w - 0.035, 0.23, d - 0.043, 0.094);
      b(color, 0, 0.656, -d / 2 + 0.038, w + 0.14, 1.23, 0.155, 0.063);
      for (const i of [-1, 1]) {
        b(
          "cream",
          i * w * 0.236,
          0.746,
          -d / 2 + 0.41,
          w * 0.44,
          0.25,
          0.53,
          0.122,
        ).rotation.set(0.25, i * 0.03, 0);
        b(
          s ? "linen" : "ivory",
          i * w * 0.231,
          0.753,
          -d / 2 + 0.588,
          w * 0.414,
          0.214,
          0.43,
          0.104,
        ).rotation.set(0.34, i * 0.045, 0);
      }
      b("cream", 0, 0.606, 0.373, w + 0.065, 0.205, d - 0.655, 0.099);
      b("ivory", 0, 0.721, -0.191, w + 0.061, 0.088, 0.29, 0.042);
      b(color, 0, 0.712, 0.732, w + 0.109, 0.052, 0.613, 0.026);
      for (let i = 0; i < 7; i++)
        b(
          i % 2 ? "linen" : color,
          0,
          0.74,
          0.9 + i * 0.015,
          w + 0.1,
          0.009,
          0.009,
        );
      for (const i of [-1, 1])
        b(color, i * (w / 2 + 0.043), 0.56, 0.732, 0.046, 0.31, 0.61, 0.022);
      b(
        s ? "cream" : "clay",
        0,
        0.856,
        -0.29,
        0.78,
        0.2,
        0.298,
        0.09,
      ).rotation.z = 0.037;
      break;
    }
    case "side":
      b("darkwood", 0, 0.24, 0, w - 0.08, 0.46, d - 0.05);
      b("wood", 0, 0.324, 0, w, 0.413, d, 0.028);
      b("walnut", 0, 0.339, d / 2, 0.17, 0.015, 0.025);
      c("brass", 0, 0.58, 0, 0.107, 0.084);
      c("brass", 0, 0.71, 0, 0.014, 0.25);
      c("glow", 0, 0.865, 0, 0.137, 0.239, 0.194);
      break;
    case "wardrobe":
    case "bench":
    case "console":
    case "kitchen": {
      const bench = f.kind === "bench",
        tv = f.kind === "console",
        kit = f.kind === "kitchen";
      // Style 1 is the painted wardrobe of the main bedroom: 2.40 m tall with
      // pairs of doors about 0.48 m wide and wooden handles.
      const painted = s === 1 && f.kind === "wardrobe";
      const h = bench
        ? 0.445
        : tv
          ? 0.52
          : kit
            ? 0.89
            : cut
              ? 1.27
              : painted
                ? 2.4
                : 2.43;
      b("darkwood", 0, h * 0.5, 0, w - 0.06, h - 0.03, d - 0.04);
      const n = painted ? 2 * Math.round(w / 0.96) : Math.ceil(w / 0.58);
      for (let i = 0; i < n; i++) {
        const x = ((i + 0.5) * w) / n - w * 0.5;
        b(
          tv ? "walnut" : kit ? "sage" : painted ? "lacquer" : "wood",
          x,
          h * 0.5 + 0.035,
          0,
          w / n - 0.012,
          h - 0.093,
          d,
          0.008,
        );
        if (!tv && !bench)
          b(
            painted ? "walnut" : "metal",
            x + (((i % 2 ? -1 : 1) * w) / n) * 0.34,
            Math.min(0.99, h - 0.137),
            d / 2 + 0.013,
            0.013,
            kit ? 0.114 : 0.27,
            0.024,
          );
      }
      b(
        bench ? "linen" : kit ? "marble" : tv ? "walnut" : painted ? "lacquer" : "wood",
        0,
        h,
        0,
        w + 0.025,
        bench ? 0.087 : 0.047,
        d + 0.022,
        bench ? 0.04 : 0.008,
      );
      if (kit) {
        b("black", -0.97, h + 0.031, 0, 0.62, 0.014, 0.48, 0.006);
        for (const i of [-1, 1])
          for (const j of [-1, 1])
            c("roof", -0.97 + 0.142 * i, h + 0.042, 0.116 * j, 0.089, 0.007);
        b("steel", 0.29, h + 0.039, 0, 0.654, 0.03, 0.399, 0.014);
        b("ink", 0.29, h + 0.057, 0, 0.561, 0.01, 0.337);
        c("steel", 0.29, h + 0.21, -0.231, 0.025, 0.391);
        b("steel", 0.29, h + 0.4, -0.112, 0.045, 0.046, 0.26, 0.016);
        plant(g, 1.26, 0.92, 0.02, 0.246, true);
        if (!cut)
          for (const sign of [-1, 1])
            b("wood", sign * 1.33, 1.984, -0.115, 0.805, 0.892, 0.389);
      }
      if (tv) {
        const screen = cut ? 0.78 : 1.25;
        b("black", 0, screen, -d * 0.41, 1.48, cut ? 0.45 : 0.85, 0.052, 0.019);
        b(
          "screen",
          0,
          screen,
          -d * 0.41 + 0.029,
          1.45,
          cut ? 0.42 : 0.814,
          0.011,
        );
        books(-0.49, 0.545, 0.048);
        plant(g, 0.692, 0.545, 0.045, 0.207, true);
      }
      if (bench)
        b("forest", -w * 0.29, 0.588, 0, 0.4, 0.165, 0.367, 0.079).rotation.y =
          0.12;
      break;
    }
    case "dresser": {
      // A chest of drawers: two columns of three drawers, with a lamp, books
      // and a plant on top.
      const h = 0.8;
      b("darkwood", 0, h * 0.5, 0, w - 0.06, h - 0.03, d - 0.04);
      for (const i of [-1, 1])
        for (let j = 0; j < 3; j++) {
          const y = 0.1 + ((j + 0.5) * (h - 0.13)) / 3;
          const front = (h - 0.13) / 3 - 0.014;
          b("lacquer", (i * w) / 4, y, 0.004, w / 2 - 0.014, front, d, 0.008);
          b("brass", (i * w) / 4, y + 0.05, d / 2 + 0.012, 0.32, 0.014, 0.02);
        }
      b("lacquer", 0, h, 0, w + 0.02, 0.04, d + 0.02, 0.008);
      c("cream", w * 0.37, h + 0.13, 0.02, 0.08, 0.24, 0.1);
      c("glow", w * 0.37, h + 0.37, 0.02, 0.17, 0.17, 0.12);
      books(-w * 0.12, h + 0.02, 0.04);
      plant(g, -w * 0.38, h + 0.02, 0.03, 0.22, true);
      break;
    }
    case "tv":
      // A flat screen on the wall, its centre 1.70 m above the floor.
      if (cut) break;
      b("black", 0, 1.7, 0, w, 0.85, d - 0.01, 0.019);
      b("screen", 0, 1.7, d / 2 - 0.004, w - 0.03, 0.814, 0.011);
      break;
    case "mirror": {
      // A full-length wall mirror, 1.90 m tall from 0.25 m above the floor,
      // with rounded corners, a slim brass frame and a warm light behind it.
      // The wall section cuts it at the wall's cut height, leaving its lower
      // part with a flat top and the frame open there.
      const bottom = 0.25,
        top = cut ? sectionHeight : bottom + 1.9,
        h = top - bottom,
        r = 0.3,
        y = bottom + h / 2,
        back = -d / 2,
        rim = 0.028;
      // The glow reaches 4 cm past the frame, except above a cut.
      const glow = cut ? h + 0.04 : h + 0.08,
        halo = rounded(w + 0.08, glow, r + 0.04, cut);
      mesh(
        g,
        new T.ShapeBufferGeometry(halo, 16),
        "glow",
        0,
        cut ? top - glow / 2 : y,
        back + 0.003,
      );
      let ring;
      if (cut) ring = cutFrame(w, h, r, rim);
      else {
        ring = rounded(w, h, r);
        ring.holes.push(rounded(w - 2 * rim, h - 2 * rim, r - rim));
      }
      mesh(
        g,
        new T.ExtrudeBufferGeometry(ring, {
          depth: 0.032,
          bevelEnabled: false,
          curveSegments: 16,
        }),
        "brass",
        0,
        y,
        back + 0.008,
      );
      const board = cut ? h - 0.02 : h - 0.04;
      b("darkwood", 0, cut ? y - 0.01 : y, back + 0.016, w - 0.04, board, 0.012, r - 0.02);
      const inner = (v: number) => v - 2 * rim + 0.004,
        glassH = cut ? h - rim + 0.002 : inner(h);
      const glass = mirror(inner(w), glassH, r - rim + 0.002, cut);
      glass.position.set(0, cut ? top - glassH / 2 : y, back + 0.028);
      g.add(glass);
      break;
    }
    case "sofa":
      legs(0.185, 0.047, "black", 0.15);
      b("sage", 0, 0.277, 0, w, 0.311, d, 0.136);
      b("sage", 0, 0.586, -0.399, w, 0.68, 0.222, 0.103);
      for (let i = -1; i <= 1; i++) {
        b(
          "sage",
          (i * (w - 0.398)) / 3,
          0.471,
          0.095,
          (w - 0.423) / 3,
          0.208,
          0.802,
          0.084,
        );
        b(
          "sage",
          (i * (w - 0.398)) / 3,
          0.754,
          -0.226,
          (w - 0.423) / 3,
          0.551,
          0.245,
          0.117,
        ).rotation.x = -0.13;
      }
      for (const i of [-1, 1]) {
        b("sage", i * (w / 2 - 0.097), 0.548, 0.04, 0.194, 0.44, 0.927, 0.086);
        pillows(i * 1.01, 0.78, 0.059, "cream", -0.52 * i);
      }
      pillows(-0.67, 0.741, 0.134, "clay", 0.28);
      pillows(0.617, 0.75, 0.05, "forest", -0.22);
      break;
    case "chair":
      legs(0.34, 0.036, "walnut", 0.173);
      b("linen", 0, 0.39, 0, w - 0.124, 0.25, d - 0.124, 0.12);
      b("cream", 0, 0.516, 0.058, w - 0.17, 0.182, d - 0.23, 0.089);
      b("linen", 0, 0.63, -d * 0.36, w - 0.065, 0.56, 0.22, 0.109).rotation.x =
        -0.134;
      for (const i of [-1, 1])
        b(
          "linen",
          i * (w * 0.5 - 0.081),
          0.498,
          0.019,
          0.157,
          0.427,
          d - 0.08,
          0.077,
        );
      pillows(0, 0.676, -0.109, s ? "sand" : "sage");
      break;
    case "coffee":
      c("walnut", -0.091, 0.227, 0, 0.339, 0.365, 0.29);
      oval(g, "marble", -0.091, 0.424, 0, 0.597, 0.068, 0.431);
      c("darkwood", 0.452, 0.164, 0.28, 0.171, 0.288);
      c("walnut", 0.452, 0.315, 0.28, 0.323, 0.044);
      books(-0.257, 0.485, 0.028);
      c("pot", 0.136, 0.554, -0.063, 0.105, 0.146, 0.066);
      break;
    case "plant":
      plant(g, 0, 0, 0, w * 1.3);
      break;
    case "table":
      for (const i of [-1, 1])
        c("walnut", i * 0.635, 0.374, 0, 0.206, 0.707, 0.234);
      b("wood", 0, 0.761, 0, w, 0.1, d, 0.049);
      for (let i = -1; i <= 1; i++)
        for (const j of [-1, 1]) {
          c("paper", i * 0.757, 0.819, 0.266 * j, 0.141, 0.014);
          c("marble", i * 0.757, 0.83, 0.266 * j, 0.107, 0.012);
          b("steel", i * 0.757 + 0.176, 0.824, 0.266 * j, 0.014, 0.014, 0.224);
        }
      plant(g, 0, 0.819, 0, 0.313, true);
      break;
    case "seat": {
      const h = s ? 0.64 : 0.449;
      legs(h, 0.024, "walnut", 0.06);
      b("linen", 0, h, 0, w, 0.097, d, 0.043);
      for (const i of [-1, 1])
        b(
          "walnut",
          i * (w / 2 - 0.054),
          h + 0.146,
          -d * 0.42,
          0.031,
          0.352,
          0.033,
        );
      b("walnut", 0, h + 0.32, -d * 0.45, w, 0.18, 0.064, 0.031);
      break;
    }
    case "desk":
      legs(0.748, 0.028, "metal");
      b("wood", 0, 0.76, 0, w, 0.065, d, 0.017);
      b("metal", 0, 0.811, -0.143, 0.31, 0.03, 0.168);
      b("metal", 0, 0.945, -0.143, 0.076, 0.27, 0.043);
      b("metal", 0, 1.146, -0.143, 0.758, 0.445, 0.043, 0.021);
      b("screen", 0, 1.147, -0.118, 0.729, 0.411, 0.01);
      b("steel", 0, 0.813, 0.149, 0.418, 0.027, 0.14, 0.01);
      books(0.58, 0.805, 0.061);
      plant(g, -0.674, 0.805, 0, 0.235, true);
      break;
    case "shelf":
      for (let i = 0; i <= (cut ? 3 : 6); i++) {
        b("wood", 0, 0.08 + 0.349 * i, 0, w, 0.037, d);
        if (i === (cut ? 3 : 6)) break;
        for (let j = 0; j < 12; j++) {
          const h = 0.167 + random() * 0.136;
          b(
            ["cream", "walnut", "forest", "earth", "paper", "ink"][
              Math.floor(random() * 6)
            ],
            -0.586 + j * 0.083,
            h / 2 + 0.106 + i * 0.349,
            0,
            0.076,
            h,
            0.224,
          );
        }
      }
      for (const i of [-1, 1])
        b(
          "wood",
          i * (w / 2 - 0.023),
          cut ? 0.6 : 1.11,
          0,
          0.043,
          cut ? 1.17 : 2.2,
          d,
        );
      break;
    case "island":
      b("walnut", 0, 0.443, -0.066, w - 0.098, 0.885, d - 0.171);
      for (let i = 0; i < 36; i++)
        b("wood", -0.788 + i * 0.045, 0.442, 0.222, 0.026, 0.823, 0.038);
      b("marble", 0, 0.918, 0, w, 0.071, d, 0.025);
      c("earth", 0.421, 0.997, 0, 0.179, 0.098, 0.094);
      for (let i = 0; i < 5; i++)
        oval(
          g,
          i % 2 ? "olive" : "sand",
          0.42 + Math.cos(i * 1.26) * 0.09,
          1.058,
          Math.sin(i * 1.26) * 0.09,
          0.06,
          0.06,
          0.06,
        );
      break;
    case "fridge":
      b("steel", 0, cut ? 0.63 : 1.014, 0, w, cut ? 1.25 : 2.02, d, 0.026);
      b("black", 0, 0.677, d / 2, w - 0.03, 0.027, 0.018);
      b("metal", -0.249, 1, d / 2 + 0.019, 0.027, 0.396, 0.051);
      break;
    case "wc":
      b("cap", 0, 0.409, -0.25, w, 0.813, 0.183, 0.059);
      oval(g, "cap", 0, 0.25, 0.063, 0.246, 0.237, 0.326);
      oval(g, "paper", 0, 0.469, 0.069, 0.239, 0.028, 0.312);
      break;
    case "basin":
      b("wood", 0, 0.525, 0, w, 0.587, d, 0.026);
      b("marble", 0, 0.834, 0, w, 0.063, d);
      c("cap", 0, 0.908, 0.049, 0.189, 0.122, 0.148);
      c("stone", 0, 0.97, 0.049, 0.15, 0.009);
      c("brass", 0, 1.013, -0.179, 0.023, 0.313);
      b("brass", 0, 1.16, -0.091, 0.038, 0.039, 0.194);
      if (!cut) {
        const mirror = c("steel", 0, 1.63, -0.252, 0.43, 0.033);
        mirror.rotation.x = pi / 2;
      }
      break;
    case "tub":
      b("cap", 0, 0.291, 0, w, 0.564, d, 0.231);
      b("stone", 0, 0.561, 0, w - 0.132, 0.042, d - 0.139, 0.02);
      b("water", 0, 0.583, 0, w - 0.216, 0.01, d - 0.214);
      c("brass", 0.624, 0.652, -0.321, 0.027, 0.317);
      b("wood", -0.437, 0.621, 0, 0.279, 0.042, d);
      break;
    case "stove":
      b("stone", 0, 0.079, 0, w, 0.154, d);
      b("ink", 0, 0.609, 0, w - 0.094, 0.984, d - 0.125, 0.036);
      b("black", 0, 0.632, d / 2 - 0.05, 0.564, 0.623, 0.041);
      for (let i = -1; i <= 1; i++)
        stem(
          g,
          "walnut",
          [-0.214, 0.395, 0.355],
          [0.213, 0.41 + i * 0.056, 0.355],
          0.043,
        );
      if (!cut) c("black", 0, 2.041, 0, 0.101, 1.908);
      break;
  }
}
