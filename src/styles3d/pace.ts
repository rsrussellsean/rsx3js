/** Keeps a scene near 60 drawings a second: skips extra frames on fast screens and lowers sharpness when the graphics card falls behind. */
export class Pace {
  private last = 0; private due = 0; private gaps: number[] = []; private seen = 0;
  /** `steps` go from sharpest to fastest; it starts at `at`. */
  constructor(private steps = [1.5, 1.25, 1], private at = 1) {}
  get detail() { return this.steps[this.at]; }
  /** Call every browser frame with its time in ms. True when it is time to draw. */
  tick(now: number) {
    if (now < this.due - 3) return false;
    const gap = now - this.last; this.last = now; this.due = Math.max(this.due + 1000 / 60, now + 1000 / 60 - 8);
    if (gap > 250) { this.gaps.length = 0; return true; } // first frame, or back from another tab
    if (this.seen++ < 60) return true; // still warming up
    this.gaps.push(gap); if (this.gaps.length < 45) return true;
    const mean = this.gaps.reduce((a, b) => a + b, 0) / this.gaps.length, late = this.gaps.filter((g) => g > 28).length; this.gaps.length = 0;
    if ((mean > 20.5 || late > 9) && this.at < this.steps.length - 1) this.at++;
    return true;
  }
}
