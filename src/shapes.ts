import { materials, random } from "./materials";
const T = THREE;
export const M = materials();
export const pi = Math.PI;
const boxCache = new Map<string, any>();
const cube = new T.BoxBufferGeometry(1, 1, 1);
const ball = new T.SphereBufferGeometry(1, 16, 11);
const disk = new T.CylinderBufferGeometry(1, 1, 1, 32);
export function group(parent: any, x = 0, y = 0, z = 0, ry = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;
  parent.add(g);
  return g;
}
export function mesh(
  p: any,
  geo: any,
  k: string,
  x: number,
  y: number,
  z: number,
) {
  if (!M[k]) throw Error("Не знайдено матеріал " + k);
  const m = new T.Mesh(geo, M[k]);
  m.position.set(x, y, z);
  p.add(m);
  m.castShadow = !M[k].transparent;
  m.receiveShadow = !M[k].transparent;
  return m;
}
export function box(
  p: any,
  k: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  r = 0,
) {
  if (!r) {
    const m = mesh(p, cube, k, x, y, z);
    m.scale.set(w, h, d);
    return m;
  }
  r = Math.min(r, w * 0.495, h * 0.495, d * 0.495);
  const key = [w, h, d, r].join();
  let geo = boxCache.get(key);
  if (!geo) {
    geo = new T.BoxBufferGeometry(w, h, d, 6, 6, 6);
    const { position: a, normal: b } = geo.attributes;
    const v = new T.Vector3(),
      half = new T.Vector3(w / 2 - r, h / 2 - r, d / 2 - r),
      n = half.clone().negate();
    for (let i = 0; i < a.count; i++) {
      v.fromBufferAttribute(a, i);
      const q = v.clone().clamp(n, half);
      v.sub(q).normalize();
      b.setXYZ(i, v.x, v.y, v.z);
      q.addScaledVector(v, r);
      a.setXYZ(i, q.x, q.y, q.z);
    }
    boxCache.set(key, geo);
  }
  return mesh(p, geo, k, x, y, z);
}
export function cyl(
  p: any,
  k: string,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  b = r,
) {
  const m = mesh(
    p,
    b === r ? disk : new T.CylinderBufferGeometry(r, b, h, 28),
    k,
    x,
    y,
    z,
  );
  if (b === r) m.scale.set(r, h, r);
  return m;
}
export function oval(
  p: any,
  k: string,
  x: number,
  y: number,
  z: number,
  a: number,
  b: number,
  c: number,
) {
  const m = mesh(p, ball, k, x, y, z);
  m.scale.set(a, b, c);
  return m;
}
export function shadow(
  p: any,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  k = "ao",
) {
  const m = mesh(p, new T.PlaneBufferGeometry(w * 1.88, d * 1.88), k, x, y, z);
  m.rotation.x = -pi / 2;
  return m;
}
export function stem(p: any, k: string, a: number[], b: number[], r: number) {
  const s = new T.Vector3(...a),
    t = new T.Vector3(...b),
    q = t.clone().sub(s);
  const m = cyl(
    p,
    k,
    (a[0] + b[0]) / 2,
    (a[1] + b[1]) / 2,
    (a[2] + b[2]) / 2,
    r,
    q.length(),
  );
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), q.normalize());
  return m;
}
export function plant(
  p: any,
  x: number,
  y: number,
  z: number,
  size: number,
  small = false,
) {
  const g = group(p, x, y, z);
  g.scale.setScalar(size);
  cyl(g, small ? "earth" : "pot", 0, 0.239, 0, 0.255, 0.48, 0.2);
  cyl(g, "soil", 0, 0.481, 0, 0.234, 0.01);
  cyl(g, small ? "earth" : "pot", 0, 0.45, 0, 0.266, 0.05);
  const h = small ? 0.76 : 1.4;
  for (let j = 0; j < 7; j++) {
    const a = j * 2.398,
      rad = 0.25 + random() * 0.23,
      top = 0.51 + h * (0.42 + random() * 0.62);
    const u = group(g, 0, 0, 0, a);
    stem(u, "leaf2", [0, 0.46, 0], [rad, top, 0], 0.009);
    for (let i = 0; i < 5; i++) {
      const l = 0.45 + i * 0.132;
      const leaf = oval(
        u,
        ["olive", "leaf", "leaf2", "leaf3"][Math.floor(random() * 4)],
        rad * l + 0.066,
        0.45 + (top - 0.45) * l,
        (i % 2 ? 1 : -1) * 0.082,
        0.205,
        0.023,
        0.079,
      );
      leaf.rotation.set(
        random() * 0.67,
        (i % 2 ? 1 : -1) * 0.59,
        0.07 + random() * 0.86,
      );
    }
  }
}
