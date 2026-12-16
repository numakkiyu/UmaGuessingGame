import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { useLocation, type Location } from "react-router";
import { artworkFor, shotFor, sweep } from "./scene-cut";
import i18n from "@/i18n";
import "@/features/club/entry";
import type { RouteCurtainProps } from "./deferred-route-curtain";
import { canAnimateRoute } from "./route-curtain-policy";
import { pageScene } from "./theme-art";
import "./race-transition.css";

export function destination(path: string) {
  const [, section, mode] = path.split("/");
  if (!section) return i18n.t("nav.lobby");
  if (["friends", "party", "matchmaking", "help", "sources", "join"].includes(section))
    return i18n.t("nav." + section);
  if (section === "rooms") return i18n.t("nav.friends");
  if (section === "events") return i18n.t("nav.party");
  if (section === "practice") return i18n.t("nav.classic");
  if (section === "play" && mode) {
    if (["daily", "relay", "shadow", "cards"].includes(mode)) return i18n.t(mode, { ns: "clubEntry" });
    if (i18n.exists(mode + ".name", { ns: "modes" })) return i18n.t(mode + ".name", { ns: "modes" });
  }
  return i18n.t("brand.name");
}

const glints = Array.from(
  { length: 22 },
  (_, i) =>
    ({
      "--x": ((i * 61) % 103) + "%",
      "--y": ((i * 37) % 99) + "%",
      "--offset": -((i * 127) % 1200) + "ms",
      "--radius": 2 + ((i * 17) % 8) + "px",
    }) as CSSProperties,
);

function Scene({ path }: { path: string }) {
  const title = destination(path);
  const [portrait] = useState(() => matchMedia("(max-aspect-ratio: 9/10)").matches);
  const art = artworkFor(path, portrait);
  return (
    <>
      <div className="scene-camera">
        <img
          alt=""
          src={art}
          decoding="async"
          fetchPriority="high"
          onError={(e) => {
            e.currentTarget.hidden = true;
          }}
        />
      </div>
      <div className="scene-exposure" />
      <div className="scene-refraction">
        <i />
        <i />
        <i />
      </div>
      <div className="scene-glints">
        {glints.map((style, i) => (
          <i key={i} style={style} />
        ))}
      </div>
      <div className="scene-caption" style={{ "--count": Math.max(6, Array.from(title).length) } as CSSProperties}>
        <span>{title}</span>
      </div>
      <div className="scene-flare" />
    </>
  );
}

export function RouteTransition({ blocker, reduced }: RouteCurtainProps) {
  const { pathname } = useLocation();
  // Keep the shot mounted across proceed(), even if the next request has the same pathname.
  const [shot, setShot] = useState<{ location: Location; done: boolean } | null>(null);
  if (blocker.state === "blocked" && blocker.location !== shot?.location && !reduced) {
    setShot({ location: blocker.location, done: false });
  }
  const target = shot && !shot.done ? shot.location : null;
  // Warm just the next likely still, never an entire gallery.
  useEffect(() => {
    if (reduced || (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
    let warm: HTMLImageElement | undefined;
    const prep = (event: Event) => {
      const a = event.target instanceof Element ? event.target.closest("a") : null;
      if (!a || a.origin !== location.origin || !canAnimateRoute(pathname, a.pathname)) return;
      const src = artworkFor(a.pathname, matchMedia("(max-aspect-ratio: 9/10)").matches);
      if (warm?.getAttribute("src") === src) return;
      warm = new Image();
      warm.fetchPriority = "low";
      warm.src = src;
    };
    document.addEventListener("pointerover", prep);
    document.addEventListener("focusin", prep);
    return () => {
      document.removeEventListener("pointerover", prep);
      document.removeEventListener("focusin", prep);
    };
  }, [pathname, reduced]);
  const root = useRef<HTMLDivElement>(null);
  const latest = useRef<RouteCurtainProps["blocker"] | null>(blocker);
  const skip = useRef<(() => void) | null>(null);
  useLayoutEffect(() => {
    latest.current = blocker;
    if (blocker.state !== "blocked") return;
    if (reduced) {
      latest.current = null;
      blocker.proceed();
    }
  }, [blocker, reduced]);

  useLayoutEffect(() => {
    const layer = root.current;
    if (!target || !layer) return;
    const path = target.pathname;
    const main = document.getElementById("main-content");
    const previousInert = main?.inert;
    const flight = new AbortController();
    let current: Animation | undefined;
    let passed = false;
    let released = false;
    let timer = 0;
    const proceed = () => {
      if (passed) return;
      passed = true;
      if (latest.current?.state === "blocked" && latest.current.location === target) latest.current.proceed();
    };
    const release = () => {
      if (released) return;
      released = true;
      flight.abort();
      clearTimeout(timer);
      current?.cancel();
      if (main) main.inert = !!previousInert;
    };
    const finish = () => {
      if (released) return;
      // Cancel would otherwise expose the unmasked still before React unmounts it.
      layer.style.visibility = "hidden";
      proceed();
      release();
      setShot({ location: target, done: true });
    };
    const play = async (frames: Keyframe[], duration: number, easing: string) => {
      const next = layer.animate(frames, { duration, easing, fill: "both" });
      current?.cancel();
      current = next;
      await next.finished;
    };
    const run = async () => {
      // Start warming the precise background during the sweep, never wait on optional artwork.
      if (path !== "/") {
        const scene = new Image();
        scene.src = pageScene(path);
      }
      await play(
        [{ clipPath: sweep(0, false) }, { clipPath: sweep(1, false) }],
        345,
        "cubic-bezier(.42,.02,.18,1)",
      );
      if (released) return;
      proceed();
      const start = performance.now();
      layer.dataset.phase = "crest";
      // Hold until the lazy page mounts, with a short upper bound on slow connections.
      await new Promise<void>((resolve) => {
        let frame = 0;
        const check = (now: number) => {
          if (now - start >= 240 && (!document.querySelector("[data-route-loading]") || now - start > 680))
            resolve();
          else frame = requestAnimationFrame(check);
        };
        flight.signal.addEventListener(
          "abort",
          () => {
            cancelAnimationFrame(frame);
            resolve();
          },
          { once: true },
        );
        frame = requestAnimationFrame(check);
      });
      if (released) return;
      layer.dataset.phase = "release";
      // Keep the masked portion hit-tested until the last frame.
      await play([{ clipPath: sweep(0, true) }, { clipPath: sweep(1, true) }], 415, "cubic-bezier(.32,.06,.19,1)");
      if (released) return;
      finish();
      if (main && document.activeElement === document.body && !main.inert) main.focus({ preventScroll: true });
    };
    skip.current = finish;
    if (main) main.inert = true;
    timer = window.setTimeout(finish, 1650);
    document.addEventListener(
      "visibilitychange",
      () => {
        if (document.hidden) finish();
      },
      { signal: flight.signal },
    );
    void run().catch(finish);
    return () => {
      skip.current = null;
      release();
    };
  }, [target]);

  useLayoutEffect(() => {
    if (reduced || document.hidden) skip.current?.();
  }, [reduced, target]);

  useLayoutEffect(() => {
    if (!canAnimateRoute("", pathname)) skip.current?.();
  }, [pathname]);

  useEffect(() => {
    if (!target) return;
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") skip.current?.();
    };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [target]);

  return target ? (
    <div
      key={target.key}
      ref={root}
      className="race-transition"
      data-shot={shotFor(target.pathname)}
      aria-hidden="true"
    >
      <Scene path={target.pathname} />
    </div>
  ) : null;
}
