// Renders scripts/_svg/<dimension>.svg to public/figures/<dimension>.jpg (2x) with the site's serif font.
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const root = path.resolve(__dirname, "..");
const svgDir = path.join(root, "scripts/_svg"), out = path.join(root, "public/figures");
const font = path.join(root, "node_modules/@fontsource-variable/source-serif-4/files/source-serif-4-latin-wght-normal.woff2");
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1128, height: 610 } });
  for (const f of fs.readdirSync(svgDir).filter((n) => n.endsWith(".svg"))) {
    const html = `<style>@font-face{font-family:"Source Serif 4 Variable";src:url(data:font/woff2;base64,${fs.readFileSync(font).toString("base64")});font-weight:200 900}body{margin:0}</style>${fs.readFileSync(path.join(svgDir, f), "utf8")}`;
    await p.setContent(html);
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: path.join(out, f.replace(".svg", ".jpg")), type: "jpeg", quality: 90 });
  }
  await b.close();
})();
