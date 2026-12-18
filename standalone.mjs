import fs from "node:fs";
import vm from "node:vm";
const read = (file) => fs.readFileSync("dist/" + file, "utf8");
let html = read("app.html");
const logo =
  "data:image/svg+xml;base64," +
  Buffer.from(read("mark.svg")).toString("base64");
const bundle = read(html.match(/src="\/(assets\/[^"]+\.js)"/)[1]);
const css = read(html.match(/href="\/(assets\/[^"]+\.css)"/)[1]);
const lib = read("vendor/three.js");
new vm.Script(lib);
// All imports are bundled. Classic scripts avoid file-origin module loading
// and the function scope keeps the generated identifiers out of window.
const boot = `(function () {
  "use strict";
  ${bundle}
})();`;
new vm.Script(boot);
html = html
  .replace(/<script type="module"[^>]*><\/script>/, "")
  .replace(/<link rel="stylesheet"[^>]*>/, () => "<style>" + css + "</style>")
  .replace(
    '<script src="/vendor/three.js"></script>',
    () =>
      "<script>/*\n" +
      read("vendor/LICENSE") +
      "\n" +
      read("NOTICES.txt") +
      "\n*/\n" +
      lib +
      "</script>",
  )
  .replace(
    "</body>",
    () =>
      '<script>' +
      boot.replaceAll(/<\/script/gi, "<\\/script") +
      "</script></body>",
  )
  .replaceAll("/mark.svg", logo);
if (/(?:src|href)="\//.test(html)) throw Error("Unresolved assets");
fs.mkdirSync("preview", { recursive: true });
for (const output of ["index.html", "dist/index.html", "preview/Project-143.html"]) {
  fs.writeFileSync(output, html);
}
fs.rmSync("dist/app.html");
