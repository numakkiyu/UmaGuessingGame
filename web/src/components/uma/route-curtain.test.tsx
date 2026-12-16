import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { RouteTransition } from "./route-curtain";

const original = Element.prototype.animate;
const animate = vi.fn();
beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  Element.prototype.animate = animate.mockImplementation(() => ({
    finished: new Promise(() => {}),
    cancel: vi.fn(),
  }));
});
afterEach(() => {
  cleanup();
  if (original) Element.prototype.animate = original;
  else Reflect.deleteProperty(Element.prototype, "animate");
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function navigation(key: string) {
  return {
    state: "blocked" as const,
    location: { pathname: "/friends", search: "", hash: "", state: null, key },
    proceed: vi.fn(),
    reset: vi.fn(),
  };
}
function view(blocker: ReturnType<typeof navigation>, reduced = false) {
  return (
    <MemoryRouter>
      <main id="main-content" />
      <RouteTransition blocker={blocker} reduced={reduced} />
    </MemoryRouter>
  );
}

it("skips only the latest navigation when two requests use the same path", () => {
  const first = navigation("a"),
    last = navigation("b");
  const page = render(view(first));
  const main = page.getByRole("main");
  expect(main.inert).toBe(true);
  page.rerender(view(last));
  const mask = document.querySelector<HTMLElement>(".race-transition")!;
  fireEvent.keyDown(document, { key: "Escape" });
  expect(mask.style.visibility).toBe("hidden");
  act(() => vi.advanceTimersByTime(2000));
  expect(first.proceed).not.toHaveBeenCalled();
  expect(last.proceed).toHaveBeenCalledOnce();
  expect(main.inert).toBe(false);
  expect(document.querySelector(".race-transition")).toBeNull();
});

it("unlocks the page and continues navigation if the animation cannot start", async () => {
  animate.mockImplementationOnce(() => {
    throw new Error("animation unavailable");
  });
  const trip = navigation("a");
  const page = render(view(trip));
  await act(async () => {
    await Promise.resolve();
  });
  expect(trip.proceed).toHaveBeenCalledOnce();
  expect(page.getByRole("main").inert).toBe(false);
});

it.each(["hidden", "reduced", "timeout"])("releases a stalled transition on %s", (reason) => {
  const trip = navigation("a");
  const page = render(view(trip));
  if (reason === "hidden") {
    vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    fireEvent(document, new Event("visibilitychange"));
  } else if (reason === "reduced") page.rerender(view(trip, true));
  else act(() => vi.advanceTimersByTime(2000));
  expect(trip.proceed).toHaveBeenCalledOnce();
  expect(page.getByRole("main").inert).toBe(false);
  expect(document.querySelector(".race-transition")).toBeNull();
});
