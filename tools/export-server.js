/* Tiny dev-only receiver for the post studio.
 *
 * The studio renders posts on a canvas in the browser, then POSTs each one
 * here with an X-Filename header. Browsers can't write to disk directly and
 * their download folder is sandboxed, so this is the simplest reliable way
 * to get generated assets into the repo.
 *
 *   node tools/export-server.js
 *   # then open tools/studio.html and hit "Export everything"
 */
const http = require("http");
const fs = require("fs");
const path = require("path");

const OUT = path.join(__dirname, "..", "social");
fs.mkdirSync(OUT, { recursive: true });

let written = 0;

http
  .createServer((req, res) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Headers", "*");
    if (req.method === "OPTIONS") return res.end();

    // Ignore any directory components a page might send.
    const name = path.basename(String(req.headers["x-filename"] || "post.png"));
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      fs.writeFileSync(path.join(OUT, name), Buffer.concat(chunks));
      written++;
      process.stdout.write(`\r${written} files written -> social/`);
      res.end("ok");
    });
  })
  .listen(4568, () => console.log("Export server ready on :4568 -> social/"));
