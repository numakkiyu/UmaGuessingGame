import { expect, it } from "vitest";
import { artworkFor, sweep } from "./scene-cut";
import { MarqueeClock } from "./match-curtain-motion";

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

it("joins the two halves of the sweep at complete coverage", () => {
  expect(sweep(1, false)).toBe(sweep(0, true));
  expect(sweep(0, false)).toBe("polygon(-1% 0,-1% 0,-33% 100%,-33% 100%)");
  expect(sweep(1, true)).toBe("polygon(133% 0,133% 0,101% 100%,101% 100%)");
});

it("chooses companion portrait crops instead of squeezing a landscape still", () => {
  for (const path of ["/", "/play/classic", "/friends", "/matchmaking", "/party", "/play/audio"]) {
    expect(artworkFor(path, true)).toMatch(/^\/assets\/ui\/transition\/story-/);
    expect(artworkFor(path, false)).not.toEqual(artworkFor(path, true));
  }
});
