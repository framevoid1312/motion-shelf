// usage: node cap.js <outDir> [measure]
const { chromium } = require("playwright");
const path = require("path"), fs = require("fs");
(async () => {
  const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ["--no-sandbox", "--force-color-profile=srgb"] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 1080 }, deviceScaleFactor: 1 });
  const errs = []; pg.on("console", m => m.type() === "error" && errs.push(m.text())); pg.on("pageerror", e => errs.push(String(e)));
  await pg.goto("file://" + path.join(__dirname, "index.html") + "?capture");
  await pg.waitForFunction("window.READY===true");
  if (process.argv[3] === "measure") {
    await pg.evaluate(() => window.seek(142 / 30));
    const m = await pg.evaluate(() => {
      const r = id => { const e = document.querySelector(id); const range = document.createRange(); range.selectNodeContents(e); const b = range.getBoundingClientRect(); return [b.left, b.right, b.top, b.bottom]; };
      return { l1: r("#l1"), l2: r("#l2"), tag: r("#tag") };
    });
    console.log(JSON.stringify(m));
  }
  for (let n = 0; n < 143; n++) {
    await pg.evaluate(t => window.seek(t), n / 30);
    await pg.screenshot({ path: path.join(out, `f_${String(n + 1).padStart(3, "0")}.png`) });
  }
  if (errs.length) console.log("ERRORS", errs);
  await b.close();
})();
