// Photograph teenage Russell. Usage: node scripts/head.mjs front:neutral full:smile:drawn ... (needs the dev server)
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
mkdirSync(".shots", { recursive: true }); const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"] }), p = await b.newPage({ viewport: { width: 900, height: 900 } });
p.on("pageerror", (e) => console.log("PAGE", e.message.slice(0, 400))); p.on("console", (m) => { if (m.type() === "error" || /ERROR:/i.test(m.text())) console.log(m.text().slice(0, 900)); });
await p.goto(`http://localhost:${process.env.PORT ?? 3000}/look-test/head/?view=front`, { waitUntil: "commit" }); await p.waitForSelector("html[data-look=ready]", { state: "attached", timeout: 40000 }); await p.addStyleTag({ content: "nextjs-portal,.keys{display:none!important}" });
for (const a of process.argv.slice(2)) { const [v, l = "neutral", pose = "stand"] = a.split(":"); await p.evaluate(([v, l, q]) => window.head(v, l, q), [v, l, pose]); await p.waitForTimeout(250); await p.screenshot({ path: `.shots/head-${v}-${l}${pose === "stand" ? "" : "-" + pose}.png` }); }
await Promise.race([b.close(), new Promise((r) => setTimeout(r, 2000))]); process.exit(0);
