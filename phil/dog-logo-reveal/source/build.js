const fs = require("fs");
const p = JSON.parse(fs.readFileSync(__dirname + "/params.json", "utf8"));
const b64 = w => fs.readFileSync(`${__dirname}/node_modules/@fontsource/${p.FONT}/files/${p.FONT}-latin-${w}-normal.woff2`).toString("base64");
let h = fs.readFileSync(__dirname + "/src.html", "utf8");
h = h.replace("__F700__", b64(p.W)).replace("__F400__", b64(p.W2)).replace("__SCALE__", fs.readFileSync(__dirname + "/scale.json", "utf8").trim());
h = h.replace("__DOG__", fs.readFileSync(__dirname + "/dog.json", "utf8"));
for (const [k, v] of Object.entries(p)) h = h.split(`__${k}__`).join(String(v));
fs.writeFileSync(__dirname + "/index.html", h);
console.log("built", h.length);
