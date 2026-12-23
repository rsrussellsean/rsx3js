// Opens the production film held at full resolution, with its clock under the script's control.
// The served copy of the code is patched on the way to the browser; nothing in out/ or src/ changes.
export const GPU = ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"];
export async function openFilm(browser, url, ctx = {}, before) {
  const c = await browser.newContext(ctx), p = await c.newPage(); let patched = 0;
  await p.route("**/*.js", async (r) => { const res = await r.fetch(), src = await res.text(); await r.fulfill({ response: res, body: src.replace(/(\w+)\.soften=\(\)=>!\(/, (m, d) => { patched++; return `window.__d=${d},${d}.soften=()=>!1&&!(`; }) }); });
  if (before) await before(p);
  await p.goto(url); await p.waitForSelector('#rsx-intro[data-ready="true"]', { timeout: 14000 }); if (!patched) throw new Error("the built code no longer matches the patch in scripts/film.mjs");
  // Pause the way a hidden tab does.
  await p.evaluate(() => { Object.defineProperty(document, "hidden", { get: () => true }); document.dispatchEvent(new Event("visibilitychange")); });
  p.seek = (t, frames = 4) => p.evaluate(async ([s, n]) => { window.__d.clock.t = s; while (n--) await new Promise((r) => requestAnimationFrame(r)); }, [t, frames]);
  return p;
}
