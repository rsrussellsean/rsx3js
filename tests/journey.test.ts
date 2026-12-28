import { existsSync, readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { JOBS, PANELS, SKILLS } from "@/content/profile";
import { PROJECTS } from "@/content/projects";
import { panelStop, stops, timeline } from "@/journey/progress";

const read = (dir: string): string => readdirSync(dir, { withFileTypes: true }).map((f) => (f.isDirectory() ? read(`${dir}/${f.name}`) : /\.(tsx?|css)$/.test(f.name) ? readFileSync(`${dir}/${f.name}`, "utf8") : "")).join("\n");
const site = read("src/journey") + read("src/content") + readFileSync("src/app/layout.tsx", "utf8");

describe("what the page says", () => {
  it("lists the three jobs on the resume, newest first", () => {
    expect(JOBS.map((j) => [j.company, j.role, j.dates])).toEqual([
      ["LibC Technologies", "Software Engineer & QA Automation Lead", "Oct 2025 – Present"],
      ["Accenture", "Software Engineer", "Sep 2023 – Oct 2025"],
      ["Sun Asterisk Philippines", "Full Stack Web Developer Intern", "Jul 2022 – Aug 2022"],
    ]);
  });
  it("leaves out everything Russell or the resume does not support", () => {
    for (const banned of [/hatchit/i, /swisspki/i, /ezsign/i, /engineering marketplace/i, /banawa/i, /\+?63\s?976/, /concept (preview|illustration)/i]) expect(site).not.toMatch(banned);
  });
  it("shows the six projects in the agreed order, each with a real picture and link", () => {
    expect(PROJECTS.map((p) => p.name)).toEqual(["Likhenyo", "CalVision", "Kat & Perry Kitchenette", "Sereno", "Gym Trainer", "AI Chatbot"]);
    for (const p of PROJECTS) {
      expect(p.url).toMatch(/^https:\/\//); expect(p.shots.length).toBeGreaterThan(0);
      for (const s of p.shots) expect(existsSync("public" + s), s).toBe(true);
    }
  });
  it("covers all four skill groups", () => expect(SKILLS.map((s) => s.name)).toEqual(["Frontend", "Backend", "Automation", "Tools"]));
});

describe("scroll map", () => {
  it("opens every section from the menu at its first scene", () => {
    expect(stops.map((p) => timeline(p, false).section)).toEqual([0, 1, 2, 3]);
    expect(timeline(stops[1], false).panel).toBe(0); expect(timeline(stops[2], false).frame).toBe(0);
  });
  it("stops once on each About scene, before the slash begins", () => {
    PANELS.forEach((_, i) => { const t = timeline(panelStop(i), false); expect(t.panel).toBe(i); expect(t.slash).toBe(0); });
  });
  it("reaches all six projects and only moves forward", () => {
    const seen = new Set<number>(); let last = timeline(0, false);
    for (let p = 0; p <= 12.3; p += 0.01) { const t = timeline(p, false); if (t.section === 2) seen.add(t.frame); for (const k of ["section", "enter", "panel", "slash", "frame", "zoom"] as const) expect(t[k]).toBeGreaterThanOrEqual(last[k]); last = t; }
    expect([...seen]).toEqual([0, 1, 2, 3, 4, 5]);
  });
  it("shows no half-finished transition with reduced motion", () => {
    for (let p = 0; p <= 12.3; p += 0.05) { const t = timeline(p, true); for (const k of ["enter", "slash", "zoom"] as const) expect([0, 1]).toContain(t[k]); }
  });
});
