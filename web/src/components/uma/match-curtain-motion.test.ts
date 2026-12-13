import { expect, it } from "vitest";
import { CenterWave, ClosingWave, MarqueeClock, openingAt } from "./match-curtain-motion";

it("changes speed from the current position and holds it for reduced motion", () => {
  const clock = new MarqueeClock();
  clock.advance(60000, 0, false);
  const start = clock.phase;
  clock.advance(60016, 1, false);
  expect(clock.phase).toBeGreaterThan(start);
  expect(clock.phase - start).toBeLessThanOrEqual(0.225 * 0.016);
  const after = clock.phase;
  clock.advance(60032, 1, true);
  expect(clock.phase).toBe(after);
  expect(clock.warmth).toBe(1);
  clock.advance(60048, 0, true);
  expect(clock.phase).toBe(after);
  expect(clock.warmth).toBe(0);
});

it("lets the confirmation impulse settle without a second burst on a ticket refresh", () => {
  const clock = new MarqueeClock();
  clock.advance(0, 0, false);
  clock.advance(16, 1, false);
  expect(clock.impulse).toBeLessThan(0.01);
  for (let frame = 2; frame <= 20; frame++) clock.advance(frame * 16, 1, false);
  expect(clock.impulse).toBeCloseTo(1);
  for (let frame = 21; frame <= 120; frame++) clock.advance(frame * 16, 1, false);
  expect(clock.impulse).toBeLessThan(0.05);
  const beforeSleep = clock.phase;
  clock.advance(120000, 1, false);
  expect(clock.phase - beforeSleep).toBeLessThan(0.01);
});

it("keeps the same pace on standard and high refresh rate displays", () => {
  const sample = (hz: number) => {
    const clock = new MarqueeClock();
    clock.advance(0, 0, false);
    for (let n = 1; n <= 3 * hz; n++) clock.advance((1000 * n) / hz, n > hz ? 1 : 0, false);
    return clock.phase;
  };
  expect(sample(60)).toBeCloseTo(sample(120), 3);
  expect(sample(30)).toBeCloseTo(sample(120), 3);
});

it("quadrants close into one continuous viewport and clear it on opening", () => {
  for (const [w, h] of [
    [1440, 900],
    [390, 844],
    [320, 568],
    [768, 1024],
  ]) {
    const panels = Array.from({ length: 4 }, () => document.createElement("div"));
    const paths = Array.from({ length: 4 }, () => document.createElementNS("http://www.w3.org/2000/svg", "path"));
    const close = new ClosingWave(panels);
    close.resize(w!, h!);
    close.paint(1);
    for (const panel of panels) expect(panel.style.transform).toBe("translateX(0px)");
    const wave = new CenterWave(panels, paths);
    wave.resize(w!, h!);
    wave.paint(1);
    for (const panel of panels)
      expect(Math.abs(Number(panel.style.transform.match(/-?[\d.]+/)?.[0]))).toBeGreaterThan(h! / 2);
    for (const p of [0, 0.1, 0.4, 0.7, 1]) {
      const left = openingAt(0, p, w!, h!),
        right = openingAt(w!, p, w!, h!);
      expect(left.top).toBeCloseTo(right.top);
      expect(left.bottom).toBeCloseTo(right.bottom);
    }
  }
});
