// Copies the web app assets into www/ for Capacitor Android packaging.
const fs = require("fs");
const path = require("path");

const root = __dirname;
const out = path.join(root, "www");

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

const files = ["index.html", "style.css", "app.js", "manifest.json", "sw.js"];
const dirs = ["js", "icons"];

for (const file of files) {
  const src = path.join(root, file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(out, file));
  }
}

for (const dir of dirs) {
  const srcDir = path.join(root, dir);
  if (fs.existsSync(srcDir)) {
    fs.cpSync(srcDir, path.join(out, dir), { recursive: true });
  }
}

console.log("Copied web assets to www/");
