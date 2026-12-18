// A planar mirror. Just before the mirror is drawn, the scene is drawn into a
// texture from the camera reflected in the mirror plane, as the three.js
// Reflector example does, which the bundled r94 build does not include. The
// orthographic 3D model and distant views show a soft glass gradient instead,
// so they cost no extra pass.
const T = THREE;
const vertexShader = `
uniform mat4 textureMatrix;
varying vec4 vUv;
varying vec2 vPos;
void main() {
  vUv = textureMatrix * vec4(position, 1.0);
  vPos = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const fragmentShader = `
uniform sampler2D map;
uniform float live;
uniform vec2 size;
varying vec4 vUv;
varying vec2 vPos;
void main() {
  vec2 p = vPos / size + 0.5;
  vec3 still = mix(vec3(0.58, 0.63, 0.64), vec3(0.93, 0.94, 0.93), p.y);
  vec3 c = live > 0.5 ? texture2DProj(map, vUv).rgb : still;
  // A slightly green-grey glass tint and a faint sheen across the top.
  c = c * vec3(0.93, 0.96, 0.95) + 0.05 * smoothstep(0.55, 1.0, p.y - 0.3 * p.x);
  gl_FragColor = vec4(c, 1.0);
}`;
// Rounded rectangle centred on the origin, in the XY plane. With flat set the
// top corners are square, for a mirror cut through by the wall section.
export function rounded(w: number, h: number, r: number, flat = false) {
  const s = new T.Shape(),
    x = w / 2,
    y = h / 2;
  s.moveTo(-x + r, -y);
  s.lineTo(x - r, -y);
  s.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
  if (flat) {
    s.lineTo(x, y);
    s.lineTo(-x, y);
  } else {
    s.lineTo(x, y - r);
    s.absarc(x - r, y - r, r, 0, Math.PI / 2, false);
    s.lineTo(-x + r, y);
    s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
  }
  s.lineTo(-x, -y + r);
  s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}
// The frame of a mirror cut through at its top: a U of width rim around the
// sides and the rounded bottom, open where the section cuts it.
export function cutFrame(w: number, h: number, r: number, rim: number) {
  const s = new T.Shape(),
    x = w / 2,
    y = h / 2,
    i = r - rim;
  s.moveTo(-x, y);
  s.lineTo(-x, -y + r);
  s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
  s.lineTo(x - r, -y);
  s.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x, y);
  s.lineTo(x - rim, y);
  s.lineTo(x - rim, -y + r);
  s.absarc(x - r, -y + r, i, 0, -Math.PI / 2, true);
  s.lineTo(-x + r, -y + rim);
  s.absarc(-x + r, -y + r, i, -Math.PI / 2, -Math.PI, true);
  s.lineTo(-x + rim, y);
  s.lineTo(-x, y);
  return s;
}
export function mirror(w: number, h: number, r: number, flat = false) {
  const target = new T.WebGLRenderTarget(1, 1, {
    minFilter: T.LinearFilter,
    magFilter: T.LinearFilter,
    format: T.RGBFormat,
  });
  const uniforms = {
    map: { value: target.texture },
    textureMatrix: { value: new T.Matrix4() },
    live: { value: 0 },
    size: { value: new T.Vector2(w, h) },
  };
  const m = new T.Mesh(
    new T.ShapeBufferGeometry(rounded(w, h, r, flat), 16),
    new T.ShaderMaterial({ uniforms, vertexShader, fragmentShader }),
  );
  m.castShadow = m.receiveShadow = false;
  const virtual = new T.PerspectiveCamera(),
    plane = new T.Plane(),
    clip = new T.Vector4(),
    q = new T.Vector4(),
    normal = new T.Vector3(),
    here = new T.Vector3(),
    eye = new T.Vector3(),
    view = new T.Vector3(),
    look = new T.Vector3(),
    aim = new T.Vector3(),
    rotation = new T.Matrix4();
  let busy = false;
  m.onBeforeRender = (renderer: any, scene: any, camera: any) => {
    if (busy) return;
    here.setFromMatrixPosition(m.matrixWorld);
    eye.setFromMatrixPosition(camera.matrixWorld);
    rotation.extractRotation(m.matrixWorld);
    normal.set(0, 0, 1).applyMatrix4(rotation);
    view.subVectors(here, eye);
    uniforms.live.value = 0;
    // Only a perspective camera in front of the mirror and near it.
    if (!camera.isPerspectiveCamera || view.dot(normal) > 0 || view.length() > 9)
      return;
    view.reflect(normal).negate().add(here);
    rotation.extractRotation(camera.matrixWorld);
    look.set(0, 0, -1).applyMatrix4(rotation).add(eye);
    aim.subVectors(here, look).reflect(normal).negate().add(here);
    virtual.position.copy(view);
    virtual.up.set(0, 1, 0).applyMatrix4(rotation).reflect(normal);
    virtual.lookAt(aim);
    virtual.far = camera.far;
    virtual.updateMatrixWorld();
    virtual.projectionMatrix.copy(camera.projectionMatrix);
    uniforms.textureMatrix.value
      .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
      .multiply(virtual.projectionMatrix)
      .multiply(virtual.matrixWorldInverse)
      .multiply(m.matrixWorld);
    // An oblique near plane on the mirror leaves out what is behind it.
    plane.setFromNormalAndCoplanarPoint(normal, here);
    plane.applyMatrix4(virtual.matrixWorldInverse);
    clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const p = virtual.projectionMatrix.elements;
    q.set(
      (Math.sign(clip.x) + p[8]) / p[0],
      (Math.sign(clip.y) + p[9]) / p[5],
      -1,
      (1 + p[10]) / p[14],
    );
    clip.multiplyScalar(2 / clip.dot(q));
    p[2] = clip.x;
    p[6] = clip.y;
    p[10] = clip.z + 1;
    p[14] = clip.w;
    const { width, height } = renderer.getSize(),
      ratio = renderer.getPixelRatio() * 0.75,
      tw = Math.max(1, Math.round(width * ratio)),
      th = Math.max(1, Math.round(height * ratio));
    if (target.width !== tw || target.height !== th) target.setSize(tw, th);
    const previous = renderer.getRenderTarget(),
      shadows = renderer.shadowMap.autoUpdate;
    busy = true;
    m.visible = false;
    renderer.shadowMap.autoUpdate = false;
    renderer.render(scene, virtual, target, true);
    renderer.shadowMap.autoUpdate = shadows;
    renderer.setRenderTarget(previous);
    m.visible = true;
    busy = false;
    uniforms.live.value = 1;
  };
  return m;
}
