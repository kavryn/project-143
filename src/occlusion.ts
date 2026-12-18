// A low-resolution, separably blurred volume provides contact shading on moving
// cameras. Each horizontal slice is packed into a WebGL 1 compatible atlas.
const T = THREE;
const X = 176,
  Z = 136,
  Y = 48,
  S = X * Z,
  N = S * Y;
export function makeOcclusion(materials: Record<string, any>, groups: any[]) {
  const fields = groups.map((root) => {
    const grid = new Uint8Array(N);
    root.updateMatrixWorld(true);
    root.traverse((m: any) => {
      if (!m.isMesh || m.material.transparent) return;
      const r = new T.Box3().setFromObject(m);
      const start = (a: number) => Math.max(0, Math.floor((a + 0.5) * 12));
      const end = (a: number, n: number) =>
        Math.min(n, Math.ceil((a + 0.5) * 12));
      const x0 = start(r.min.x),
        x1 = end(r.max.x, X),
        z0 = start(r.min.z),
        z1 = end(r.max.z, Z),
        y0 = start(r.min.y),
        y1 = end(r.max.y, Y);
      if (x0 >= x1 || z0 >= z1 || y0 >= y1) return;
      for (let y = y0; y < y1; y++)
        for (let z = z0; z < z1; z++)
          grid.fill(255, y * S + z * X + x0, y * S + z * X + x1);
    });
    return grid;
  });
  const output = new Uint8Array(N);
  const atlas = new T.DataTexture(
    output,
    8 * X,
    6 * Z,
    T.LuminanceFormat,
    T.UnsignedByteType,
  );
  atlas.minFilter = atlas.magFilter = T.LinearFilter;
  atlas.generateMipmaps = false;
  const varying = "varying vec3 vAmbientPoint;\n";
  const shader = (s: any) => {
    s.uniforms.occupancy = { value: atlas };
    s.vertexShader =
      varying +
      s.vertexShader.replace(
        "#include <project_vertex>",
        `#include <project_vertex>
  vAmbientPoint=(modelMatrix * vec4(transformed,1.0)).xyz + inverseTransformDirection(normalize(transformedNormal),viewMatrix)*0.205;`,
      );
    s.fragmentShader =
      varying +
      `
   uniform sampler2D occupancy;
   float occ(vec2 uv,float slice){
     vec2 ij=vec2(mod(slice,8.),floor(slice/8.));
     return texture2D(occupancy,(ij+uv)/vec2(8.,6.)).r;
   }
   float ambientFactor(vec3 position){
     vec3 cell=(position+0.5)*12.;
     vec2 uv=cell.xz / vec2(176.,136.);
     if(min(uv.x,uv.y)<.01 || max(uv.x,uv.y)>.99 || cell.y<.5 || cell.y>46.)return 1.;
     float base=floor(cell.y-.5);
     float density=mix(occ(uv,base),occ(uv,base+1.),fract(cell.y-.5));
     return clamp(1.112-density*.833,.608,1.045);
   }
  ` +
      s.fragmentShader
        .replace(
          "#include <alphatest_fragment>",
          "#include <alphatest_fragment>\n diffuseColor.a=1.0;",
        )
        .replace(
          "#include <aomap_fragment>",
          `#include <aomap_fragment>
     float contact=ambientFactor(vAmbientPoint);
     reflectedLight.indirectDiffuse*=contact;
     reflectedLight.directDiffuse*=mix(1.0,contact,0.54);`,
        );
  };
  for (const m of Object.values(materials))
    if (m.isMeshStandardMaterial) m.onBeforeCompile = shader;
  let current = "";
  const a = new Uint8Array(N),
    b = new Uint8Array(N);
  function blur(src: Uint8Array, dst: Uint8Array, h: number) {
    for (let i = 2 * h; i < N - 2 * h; i++)
      dst[i] =
        (src[i - 2 * h] + src[i - h] + src[i] + src[i + h] + src[i + 2 * h]) *
        0.2;
  }
  return () => {
    const key = groups.map((g) => +g.visible).join("");
    if (key === current) return;
    current = key;
    a.fill(0);
    b.fill(0);
    for (let g = 0; g < fields.length; g++)
      if (groups[g].visible) {
        const f = fields[g];
        for (let i = 0; i < N; i++) a[i] |= f[i];
      }
    blur(a, b, 1);
    blur(b, a, X);
    blur(a, b, S);
    blur(b, a, 1);
    blur(a, b, X);
    blur(b, a, S);
    for (let y = 0; y < Y; y++)
      for (let z = 0; z < Z; z++) {
        const start = y * S + z * X;
        output.set(
          a.subarray(start, start + X),
          ((y >> 3) * Z + z) * 8 * X + (y % 8) * X,
        );
      }
    atlas.needsUpdate = true;
  };
}
