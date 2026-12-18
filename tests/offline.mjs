import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import vm from "node:vm";

// The project must open by double-clicking index.html, with no Vite server.
const html = readFileSync("index.html", "utf8");
assert.ok(html.includes('id="root"'));
assert.ok(html.includes("<style>"));
assert.match(html, /<html lang="uk">/);
assert.match(html, /<title>Проект 143 · Форма<\/title>/);
assert.doesNotMatch(html, /<(?:script|link|img)\b[^>]*(?:src|href)="(?!data:)/i);
assert.doesNotMatch(html, /<script\b[^>]*type="module"|\/src\/main\.tsx/i);
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/gi)];
assert.equal(scripts.length, 2);
const context = vm.createContext({});
new vm.Script(scripts[0][1]).runInContext(context);
assert.ok(context.THREE.WebGLRenderer);
new vm.Script(scripts[1][1]);
for (const file of ["dist/index.html", "preview/Project-143.html"]) {
  if (existsSync(file)) assert.equal(readFileSync(file, "utf8") === html, true, file);
}
console.log("Offline index has embedded styles, Three.js and application code.");
