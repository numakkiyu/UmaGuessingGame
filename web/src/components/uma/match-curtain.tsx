import type { MatchCurtainModel } from "./match-curtain-provider";
import { useCallback, useEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { CenterWave, ClosingWave, EdgeField, smooth } from "./match-curtain-motion";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";
import "@/styles/match-curtain.css";

const artwork = ["season1", "season2", "season3", "movie-new-scene", "rttt", "cinderella-school"];
const fillDuration = 1660;

function pickRandom<T>(list: readonly T[]): T {
  return list[crypto.getRandomValues(new Uint32Array(1))[0]! % list.length]!;
}

export function MatchCurtain({ model, onDone }: { model: MatchCurtainModel; onDone: () => void }) {
  const root = useRef<HTMLDivElement | null>(null);
  const [mounted, setMounted] = useState(false);
  const attach = useCallback((element: HTMLDivElement | null) => {
    root.current = element;
    setMounted(element !== null);
  }, []);
  const latest = useRef({ model, onDone });
  useEffect(() => {
    latest.current = { model, onDone };
  }, [model, onDone]);
  const { reduced } = useReducedMotion();
  const reducedRef = useRef(reduced);
  useEffect(() => {
    reducedRef.current = reduced;
  }, [reduced]);
  const [picture] = useState(() => `/assets/ui/matchmaking/${pickRandom(artwork)}.webp`);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const controller = new AbortController();
    const { signal } = controller;
    const panels = Array.from(el.querySelectorAll<HTMLElement>(".mc-panel"));
    const canvas = el.querySelector<HTMLCanvasElement>("canvas")!;
    const film = el.querySelector<SVGSVGElement>("svg")!;
    const content = el.querySelector<HTMLElement>(".mc-content")!;
    const underlay = el.querySelector<HTMLElement>(".mc-underlay")!;
    let field: EdgeField | undefined;
    let frame = 0,
      ambient = 0,
      watchdog = 0,
      disposed = false,
      covered = false,
      opening = false;
    const center = new CenterWave(panels, Array.from(film.querySelectorAll("path")));
    const closing = new ClosingWave(panels);
    const resize = () => {
      const w = el.clientWidth,
        h = el.clientHeight;
      if (field && w === field.w && h === field.h) return;
      el.style.setProperty("--mc-width", `${w}px`);
      el.style.setProperty("--mc-height", `${h}px`);
      film.setAttribute("viewBox", `0 0 ${w} ${h}`);
      field?.resize(w, h, reducedRef.current);
      center.resize(w, h);
      closing.resize(w, h);
      if (el.dataset.phase === "closing") closing.paint(closing.progress);
    };
    const cover = () => {
      if (!covered && !disposed) {
        covered = true;
        latest.current.model.onCovered();
      }
    };
    const finish = () => {
      if (!disposed) {
        cover();
        latest.current.onDone();
      }
    };
    const tween = (ms: number, paint: (p: number, now: number) => void, stop: () => boolean = () => false) =>
      new Promise<void>((resolve) => {
        const began = performance.now();
        const end = () => {
          signal.removeEventListener("abort", end);
          cancelAnimationFrame(frame);
          resolve();
        };
        const step = (now: number) => {
          if (signal.aborted) {
            end();
            return;
          }
          const p = reducedRef.current || document.hidden ? 1 : Math.min(1, (now - began) / ms);
          paint(Math.max(0, p), now);
          if (p < 1 && !stop()) frame = requestAnimationFrame(step);
          else end();
        };
        signal.addEventListener("abort", end, { once: true });
        frame = requestAnimationFrame(step);
      });
    const release = async () => {
      if (opening || signal.aborted) return;
      opening = true;
      cancelAnimationFrame(ambient);
      window.clearTimeout(watchdog);
      watchdog = window.setTimeout(finish, 2600);
      const isFailure = Boolean(latest.current.model.failed);
      // For an early result keep the fronts moving at their existing pace until the light fades.
      const partial = el.dataset.phase === "searching" ? -1 : Math.max(0, field?.forming ?? 0);
      const started = performance.now();
      const fillAt = (now: number) =>
        partial < 0 ? -1 : Math.min(1, partial + Math.max(0, now - started) / fillDuration);
      if (isFailure && field) {
        el.dataset.outcome = "failure";
        field.confirming = 0;
        field.alpha = 0.95;
        await tween(320, (p, now) => {
          field!.forming = fillAt(now);
          field!.failure = smooth(p);
          field!.render(now, reducedRef.current);
        });
        if (signal.aborted) return;
      }
      cover();
      field?.pause();
      el.dataset.phase = "opening";
      content.style.pointerEvents = "none";
      content.inert = true;
      const openDuration = isFailure ? 865 : 1220;
      const splitPoint = isFailure ? 0.39 : 0.43;
      await tween(openDuration, (p, now) => {
        content.style.opacity = String(1 - smooth(p / 0.22));
        content.style.transform = `translateY(${-10 * smooth(p / 0.22)}px) scale(${1 - 0.03 * smooth(p / 0.22)})`;
        if (field) {
          field.forming = p < splitPoint ? fillAt(now) : -1;
          field.returning = p < splitPoint ? p / splitPoint : -1;
          field.progress = p < splitPoint ? -1 : (p - splitPoint) / (1 - splitPoint);
          field.alpha = 0.95;
          if (p >= splitPoint) center.paint(field.progress);
          field.render(now, reducedRef.current);
        } else {
          center.paint(smooth(p));
        }
        underlay.style.opacity = String(1 - smooth((p - splitPoint) / 0.24));
      });
      if (!signal.aborted) finish();
    };
    let wasStill = false;
    const waitForMatch = (now = performance.now()) => {
      if (signal.aborted) return;
      if (latest.current.model.ready || latest.current.model.failed) {
        void release();
        return;
      }
      const still = reducedRef.current;
      const confirming = latest.current.model.confirming ? 1 : 0;
      if (field && !document.hidden && (!still || !wasStill || field.confirming !== confirming)) {
        field.confirming = confirming;
        field.render(now, still);
        wasStill = still;
      }
      ambient = requestAnimationFrame(waitForMatch);
    };
    const begin = async () => {
      try {
        field = new EdgeField(canvas);
        const syncRenderer = () => {
          film.dataset.renderer = field!.canvas.dataset.renderer;
        };
        syncRenderer();
        field.canvas.addEventListener("rendererchange", syncRenderer, { signal });
        resize();
        el.dataset.phase = "closing";
        content.style.opacity = "0";
        content.style.transform = "translateY(10px) scale(0.97)";
        await tween(560, (p) => {
          closing.paint(p);
          const reveal = smooth((p - 0.34) / 0.66);
          content.style.opacity = String(reveal);
          content.style.transform = `translateY(${10 * (1 - reveal)}px) scale(${0.97 + 0.03 * reveal})`;
        });
        if (signal.aborted) return;
        underlay.style.opacity = "1";
        content.style.opacity = "1";
        content.style.transform = "none";
        if (latest.current.model.ready || latest.current.model.failed) {
          void release();
          return;
        }
        el.dataset.phase = "forming";
        await tween(
          fillDuration,
          (p, now) => {
            field!.forming = p;
            field!.confirming = latest.current.model.confirming ? 1 : 0;
            field!.render(now, reducedRef.current);
          },
          () => !!(latest.current.model.ready || latest.current.model.failed),
        );
        if (latest.current.model.ready || latest.current.model.failed) {
          void release();
          return;
        }
        if (signal.aborted || opening) return;
        field.forming = -1;
        field.alpha = 0.95;
        el.dataset.phase = "searching";
        waitForMatch();
      } catch {
        panels.forEach((panel) => {
          panel.style.transform = "none";
          panel.style.clipPath = "none";
        });
        content.style.opacity = "1";
        content.style.transform = "none";
        underlay.style.opacity = "1";
        waitForMatch();
      }
    };
    // Form controls are usable immediately, independently of the decorative first circuit.
    void begin();
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    const visible = () => {
      if (document.hidden && (latest.current.model.ready || latest.current.model.failed)) finish();
    };
    document.addEventListener("visibilitychange", visible);
    return () => {
      disposed = true;
      controller.abort();
      cancelAnimationFrame(frame);
      cancelAnimationFrame(ambient);
      window.clearTimeout(watchdog);
      observer.disconnect();
      document.removeEventListener("visibilitychange", visible);
      field?.destroy();
    };
  }, [mounted]);

  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open && !model.ready && !model.failed) model.onCancel();
      }}
    >
      <Dialog.Portal>
        <Dialog.Content
          ref={attach}
          className="uma-match-curtain"
          data-confirming={model.confirming ? "true" : undefined}
          aria-describedby="mc-description"
          onPointerDownOutside={(e) => e.preventDefault()}
          onInteractOutside={(e) => e.preventDefault()}
          onEscapeKeyDown={(e) => {
            e.preventDefault();
            if (!model.ready && !model.failed) model.onCancel();
          }}
          onCloseAutoFocus={(e) => {
            if (model.ready) e.preventDefault();
          }}
        >
          <Dialog.Title className="sr-only">{model.title}</Dialog.Title>
          <Dialog.Description id="mc-description" className="sr-only">
            {model.description}
          </Dialog.Description>
          <div className="mc-underlay" aria-hidden="true" />
          <div className="mc-quadrants" aria-hidden="true">
            {["tl", "tr", "bl", "br"].map((corner) => (
              <div key={corner} className={`mc-panel mc-${corner}`}>
                <div className="mc-panorama">
                  <img
                    src={picture}
                    alt=""
                    decoding="async"
                    onError={(e) => {
                      e.currentTarget.style.visibility = "hidden";
                    }}
                  />
                  <div className="mc-veil" />
                </div>
                <span className="mc-join" />
              </div>
            ))}
          </div>
          <canvas className="mc-field" aria-hidden="true" />
          <svg className="mc-film" aria-hidden="true">
            <path />
            <path />
            <path />
            <path />
          </svg>
          <div className="mc-content">{model.content}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
