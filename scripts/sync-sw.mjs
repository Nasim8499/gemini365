// VitePWA writes sw.js at the end of the build, after Nitro has copied public assets.
// This copies the finished worker into the Vercel prebuilt static output so /sw.js is real.
import { copyFileSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

const from = ".output/public";
const to = ".vercel/output/static";
if (!existsSync(to)) {
  console.log("sync-sw: no vercel prebuilt output, nothing to copy");
  process.exit(0);
}
const files = readdirSync(from).filter((f) => f === "sw.js" || f.startsWith("workbox-"));
for (const f of files) {
  copyFileSync(join(from, f), join(to, f));
  console.log("sync-sw: copied", f);
}
