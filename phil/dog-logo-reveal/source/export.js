const { chromium } = require("playwright");
const fs = require("fs");
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox", "--disable-background-networking"] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 1080 } });
  await pg.goto("file://" + __dirname + "/index.html?capture");
  await pg.waitForFunction("window.READY===true");
  const layout = await pg.evaluate(() => {
    window.seek(0);
    const ctx = document.createElement("canvas").getContext("2d");
    const out = { lines: [] };
    for (const id of ["l1", "l2"]) {
      const el = document.getElementById(id), cs = getComputedStyle(el), size = parseFloat(cs.fontSize);
      ctx.font = `700 ${size}px "Clone Sans"`;
      const m = ctx.measureText("Hg"), asc = m.fontBoundingBoxAscent, desc = m.fontBoundingBoxDescent;
      const top = parseFloat(el.style.top), left = parseFloat(el.style.left);
      const baseline = top + (size - (asc + desc)) / 2 + asc;
      out.lines.push({ size, baseline, letters: [...el.children].map(s => ({ ch: s.textContent, x: left + s.offsetLeft, w: s.offsetWidth })) });
    }
    const tag = document.getElementById("tag"), tcs = getComputedStyle(tag), tsize = parseFloat(tcs.fontSize);
    ctx.font = `500 ${tsize}px "Clone Sans"`; const tm = ctx.measureText("Hg");
    out.tag = { text: tag.textContent, size: tsize, baseline: parseFloat(tcs.top) + (30 - (tm.fontBoundingBoxAscent + tm.fontBoundingBoxDescent)) / 2 + tm.fontBoundingBoxAscent };
    return out;
  });
  const frames = [];
  for (let n = 0; n < 143; n++) {
    frames.push(await pg.evaluate(t => {
      window.seek(t);
      const g = id => document.getElementById(id), num = s => s.match(/-?\d+\.?\d*/g).map(Number);
      const subs = g("dog").getAttribute("d").split("M").filter(Boolean).map(s => { const v = num(s), o = []; for (let i = 0; i < v.length; i += 2) o.push([v[i], v[i + 1]]); return o; });
      const lidv = id => { const d = g(id).getAttribute("d"); return d ? num(d) : null; };
      const e = g("eye");
      return {
        dog: subs[0], nose: subs[1] || null,
        eye: [+e.getAttribute("cx"), +e.getAttribute("cy"), +e.getAttribute("rx"), +e.getAttribute("ry")],
        lid: lidv("lid"), lid2: lidv("lid2"),
        bubs: [...document.querySelectorAll(".bub")].map(c => [+c.getAttribute("cx"), +c.getAttribute("cy")]),
        ix: +g("icon").getAttribute("transform").match(/translate\(([-\d.]+)/)[1],
        scale: +g("lockup").style.transform.match(/scale\(([\d.]+)/)[1],
        tag: +g("tag").style.opacity,
        letters: ["l1", "l2"].map(id => [...g(id).children].map(s => {
          const tr = s.style.transform, bl = s.style.filter.match(/blur\(([\d.]+)/);
          return [+s.style.opacity, +tr.match(/translate3d\(([-\d.]+)/)[1], +tr.match(/scaleX\(([\d.]+)/)[1], bl ? +bl[1] : 0];
        }))
      };
    }, n / 30));
  }
  fs.writeFileSync(__dirname + "/aedata.json", JSON.stringify({ layout, frames }));
  console.log("frames", frames.length, "dog pts", frames[0].dog.length, "nose frames", frames.filter(f => f.nose).length, JSON.stringify(layout).slice(0, 400));
  await b.close();
})();
