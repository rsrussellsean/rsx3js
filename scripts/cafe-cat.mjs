/** Checks picking up, carrying, dropping and petting the café cat, and every place it reacts to. Needs the dev server. `node scripts/cafe-cat.mjs places` or `carry` runs one half. */
import { chromium } from "playwright";
const PORT = process.env.PORT ?? 3000, URL_ = `http://localhost:${PORT}/look-test/contact/`; let bad = 0; const ok = (n, pass, more = "") => { console.log(pass ? "ok  " : "FAIL", n, more); if (!pass) bad++; };
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"] });
const open = async (size, extra = {}, q = "") => { const p = await (await b.newContext({ viewport: size, ...extra })).newPage(); p.on("pageerror", (e) => ok("no page error", false, e.message.slice(0, 160))); await p.goto(URL_ + q); await p.waitForSelector("html[data-look=ready]", { state: "attached", timeout: 60000 }); await p.evaluate(() => { window.shot.world.nextLook = Infinity; }); /* no curious visits here: see cafe-curious.mjs */ await p.addStyleTag({ content: "nextjs-portal{display:none}" }); await p.waitForTimeout(700); return p; };
const cat = (p) => p.evaluate(() => { const c = window.shot.world.cat.brain; return { x: c.x, y: c.y, z: c.z, doing: c.doing, carried: c.carried }; }), middle = async (p) => { const r = await p.locator(".cat").boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
const pace = (p) => p.evaluate(() => { window.pace = []; let last = performance.now(); const f = (n) => { window.pace.push(n - last); last = n; window.pacing = requestAnimationFrame(f); }; window.pacing = requestAnimationFrame(f); }), paced = (p) => p.evaluate(() => { cancelAnimationFrame(window.pacing); const l = window.pace.slice(2).sort((a, b) => a - b); return `${l.length} frames, ${l[l.length >> 1].toFixed(1)} median, ${l[Math.floor(l.length * 0.95)].toFixed(1)} p95`; });
const sit = async (p) => { await p.evaluate(() => { const c = window.shot.world.cat.brain; c.x = 4.65; c.y = 0; c.z = 5.2; c.perch = null; c.act([["sit", 60]], 0); }); await p.waitForTimeout(250);
  // On a busy computer the picture can lag: grab only once the cat's button is really where the cat is
  await p.waitForFunction(() => { const w = window.shot.world, b = document.querySelector(".cat"), v = w.cat.group.position.clone().set(4.65, 0.27, 5.2).project(w.camera); return !b.hidden && Math.abs(parseFloat(b.style.left) - (v.x / 2 + 0.5) * 100) < 1 && Math.abs(parseFloat(b.style.top) - (0.5 - v.y / 2) * 100) < 1; }, null, { timeout: 8000 }); };
const carry = async (p, to, shot, steps = 24) => { await sit(p); const from = await middle(p); await p.mouse.move(...from); await p.mouse.down(); await p.waitForTimeout(220); const lifted = (await cat(p)).carried; for (let i = 1; i <= steps; i++) { await p.mouse.move(from[0] + ((to[0] - from[0]) * i) / steps, from[1] + ((to[1] - from[1]) * i) / steps); await p.waitForTimeout(16); } await p.waitForTimeout(350); const at = await cat(p), spot = await middle(p); if (shot) await p.screenshot({ path: `.shots/carry-${shot}.png` }); return { lifted, at, spot }; };
const desktop = async () => {
  const p = await open({ width: 1440, height: 810 }); await pace(p); let c = await carry(p, [1130, 480], "near"); console.log("carrying", await paced(p)); ok("holding picks it up", c.lifted && c.at.doing === "held"); ok("it hangs from the pointer", Math.hypot(c.spot[0] - 1130, c.spot[1] - 480) < 75, c.spot.map(Math.round).join());
  await p.mouse.up(); await p.waitForTimeout(1100); c = await cat(p); ok("let go: it lands", c.y === 0 && !c.carried, c.doing); await p.waitForTimeout(9000); const later = await cat(p); ok("then it wanders off", Math.hypot(later.x - c.x, later.z - c.z) > 0.2, later.doing); await p.close();
};
const box = async () => {
  const p = await open({ width: 1440, height: 810 }, {}, "?view=box"); await p.waitForTimeout(300); const turn = () => p.evaluate(() => window.shot.world.turn), was = await turn(); let c = await carry(p, [1010, 470], "box"); ok("box: carried over the counter side", c.lifted && Math.hypot(c.spot[0] - 1010, c.spot[1] - 470) < 45, c.spot.map(Math.round).join()); ok("box: the room does not turn with it", (await turn()) === was);
  await p.mouse.up(); await p.waitForTimeout(1300); c = await cat(p); ok("box: it stays up on the counter", c.y > 0.9 && c.x > 9, `${c.x.toFixed(1)},${c.z.toFixed(1)}`); const [x, y] = await middle(p); await p.mouse.click(x, y); await p.waitForTimeout(300); ok("a tap pets it", (await cat(p)).doing === "happy"); await p.close();
};
const touch = async () => {
  const p = await open({ width: 844, height: 390 }, { hasTouch: true, isMobile: true }), cdp = await p.context().newCDPSession(p); await sit(p); const [x, y] = await middle(p), send = (type, a, c) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x: a, y: c }] });
  await send("touchStart", x, y); await p.waitForTimeout(250); for (let i = 1; i <= 15; i++) { await send("touchMove", x - i * 5, y - i * 4); await p.waitForTimeout(16); } await p.waitForTimeout(250); ok("touch: a finger carries it", (await cat(p)).carried); await send("touchEnd"); await p.waitForTimeout(1000); ok("touch: it lands", (await cat(p)).y === 0); await p.close();
};
const calm = async () => {
  const p = await open({ width: 1440, height: 810 }, { reducedMotion: "reduce" }), a = await cat(p); await p.waitForTimeout(1500); const s = await cat(p); ok("reduced motion: it stays put", s.x === a.x && s.doing === a.doing); const c = await carry(p, [1100, 700]); await p.mouse.up(); await p.waitForTimeout(150); ok("reduced motion: still carried and set down", c.lifted && (await cat(p)).y === 0); await p.close();
};
const petting = (p) => p.evaluate(() => { const w = window.shot.world, c = w.cat.brain; return { perch: c.perch?.name, doing: c.doing, y: c.y, hand: w.petting }; });
const desk = async () => {
  const p = await open({ width: 1440, height: 810 }); await pace(p); for (const [x, y] of [[330, 430], [250, 600]]) { await carry(p, [x, y]); await p.mouse.up(); await p.waitForTimeout(1900); const s = await petting(p); ok(`desk: dropped at ${x},${y} he pets it`, s.perch === "desk" && s.doing === "petted" && s.hand === 1, JSON.stringify(s)); }
  await p.screenshot({ path: ".shots/carry-desk.png" }); const [x, y] = await middle(p); await p.mouse.move(x, y); await p.mouse.down(); await p.waitForTimeout(250); await p.mouse.move(980, 500, { steps: 12 }); await p.waitForTimeout(700); let s = await petting(p); ok("desk: picked up mid-pet, his hand goes back", s.doing === "held" && s.hand === 0, JSON.stringify(s)); await p.mouse.up(); console.log("petting", await paced(p)); await p.close();
};
const deskBox = async () => {
  const p = await open({ width: 1440, height: 810 }, {}, "?view=box"); await p.waitForTimeout(300); const to = await p.evaluate(() => { const w = window.shot.world, v = w.cat.group.position.clone().set(0.95, 1.4, 5.7).project(w.camera); return [(v.x / 2 + 0.5) * 1440, (0.5 - v.y / 2) * 810]; });
  await carry(p, to); await p.mouse.up(); await p.waitForTimeout(1900); const s = await petting(p); ok("box: on the desk he pets it", s.perch === "desk" && s.doing === "petted", JSON.stringify(s)); await p.screenshot({ path: ".shots/carry-deskbox.png" }); await p.close();
};
const deskCalm = async () => {
  const p = await open({ width: 1440, height: 810 }, { reducedMotion: "reduce" }); await carry(p, [330, 430]); await p.mouse.up(); await p.waitForTimeout(500); const a = await petting(p); await p.waitForTimeout(1500); const s = await petting(p); ok("reduced motion: his hand rests on it", a.hand === 1 && s.hand === 1 && s.doing === a.doing && Math.abs(s.y - 0.62) < 0.01, JSON.stringify(s)); await p.close();
};
// Real drags to every place; `names` as in perches.ts, with the table's number
const spots = async (view, names) => {
  const p = await open({ width: 1440, height: 810 }, {}, view === "box" ? "?view=box" : ""); await p.waitForTimeout(300);
  for (const [name, at, y] of names) {
    const to = await p.evaluate(([[x, z], y]) => { const w = window.shot.world, v = w.cat.group.position.clone().set(x, y, z).project(w.camera); return [(v.x / 2 + 0.5) * 1440, (0.5 - v.y / 2) * 810]; }, [at, y]);
    await carry(p, to, null, 14); await p.mouse.up(); await p.waitForTimeout(1100); const s = await p.evaluate(() => { const { perch: k, y, doing } = window.shot.world.cat.brain; return { at: k && k.name + (k.part ?? ""), y: +y.toFixed(2), top: k?.top, doing }; }); ok(`${view}: ${name}`, s.at === name && Math.abs(s.y - s.top) < 0.02, JSON.stringify(s));
  }
  await p.close();
};
const touchDesk = async () => {
  const p = await open({ width: 844, height: 390 }, { hasTouch: true, isMobile: true }), cdp = await p.context().newCDPSession(p); await sit(p); const [x, y] = await middle(p), send = (type, a, c) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x: a, y: c }] });
  await send("touchStart", x, y); await p.waitForTimeout(250); for (let i = 1; i <= 15; i++) { await send("touchMove", x + ((190 - x) * i) / 15, y + ((215 - y) * i) / 15); await p.waitForTimeout(16); } await p.waitForTimeout(300); await send("touchEnd"); await p.waitForTimeout(2400); const s = await petting(p); ok("touch: he pets it on the desk", s.perch === "desk" && s.hand === 1, JSON.stringify(s)); await p.close();
};
const half = process.argv[2];
if (half !== "places") { await Promise.all([desktop(), box()]); await Promise.all([touch(), calm()]); await Promise.all([desk(), deskBox()]); await deskCalm(); }
if (half !== "carry") { await Promise.all([spots("near", [["him", [1.9, 5.15], 0.8], ["sofa", [1, 2.9], 1.1], ["fire", [1.6, 0.72], 0.75], ["table3", [2.6, 2.3], 0.95], ["desk", [1, 5.62], 1.3]]), spots("box", [["piano", [6.5, 1.05], 1.7], ["record", [8.2, 1.05], 1.5], ["counter", [9.7, 3], 1.75], ["table1", [6, 3.3], 1.42], ["table2", [7, 6.1], 1.42], ["table3", [2.5, 2.45], 1.22]])]); await Promise.all([spots("box", [["sofa", [0.7, 2.4], 1.3], ["fire", [1.5, 1.05], 0.9], ["him", [1.85, 5.4], 0.8], ["table0", [8, 3.3], 1.42]]), touchDesk()]); }
await Promise.race([b.close(), new Promise((r) => setTimeout(r, 4000))]); process.exit(bad ? 1 : 0);
