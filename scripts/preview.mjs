// Screenshot /avatar-preview in each pose: proof the avatar works without the intro.
import { chromium } from "playwright";
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"] }), p = await b.newPage({ viewport: { width: 640, height: 640 } });
p.on("pageerror", (e) => console.log("PAGE", e.message)); await p.goto("http://localhost:3000/avatar-preview/"); await p.waitForSelector("#pose-idle"); await p.waitForTimeout(6000);
for (const [pose, face] of [["idle", "neutral"], ["reach", "focused"], ["hold", "smirk"], ["seated", "neutral"]]) { await p.click(`#pose-${pose}`); await p.click(`#face-${face}`); await p.waitForTimeout(400); await p.screenshot({ path: `.shots/pv-${pose}.png` }); }
await b.close();
