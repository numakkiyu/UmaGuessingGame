import type { MatchCurtainModel } from "./match-curtain-provider";
import { useCallback, useEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { stillFor, sweep } from "./scene-cut";
import { EdgeField, smooth } from "./match-curtain-motion";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";
import "@/styles/match-curtain.css";

const artwork = ["training", "team", "performance", "duel", "sprint", "school"] as const;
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
  const [picture] = useState(() => pickRandom(artwork));

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const controller = new AbortController();
    const { signal } = controller;
    const canvas = el.querySelector<HTMLCanvasElement>("canvas")!;
    const content = el.querySelector<HTMLElement>(".mc-content")!;
    const photo = el.querySelector<HTMLElement>(".mc-panorama")!;
    let field: EdgeField | undefined;
    let frame = 0,
      ambient = 0,
      watchdog = 0,
      disposed = false,
      covered = false,
      opening = false;
    const resize = () => {
      const w = el.clientWidth,
        h = el.clientHeight;
      if (field && w === field.w && h === field.h) return;
      field?.resize(w, h, reducedRef.current);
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
      await tween(isFailure ? 480 : 540, (p, now) => {
        const cut = smooth((p - 0.16) / 0.84);
        const fade = smooth(p / 0.42);
        content.style.opacity = String(1 - fade);
        content.style.transform = `translateY(${-16 * fade}px) scale(${1 + 0.045 * fade})`;
        el.style.clipPath = sweep(cut, true);
        photo.style.transform = `scale(${1 + 0.1 * cut})`;
        if (field) {
          field.forming = fillAt(now);
          field.canvas.style.opacity = String(1 - fade);
          if (fade < 1) field.render(now, reducedRef.current);
        }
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
        resize();
        el.dataset.phase = "closing";
        content.style.opacity = "0";
        content.style.transform = "translateY(10px) scale(0.97)";
        await tween(490, (p) => {
          el.style.clipPath = sweep(smooth(p / 0.8), false);
          photo.style.transform = `scale(${1 + 0.13 * (1 - smooth(p))})`;
          const reveal = smooth((p - 0.28) / 0.72);
          content.style.opacity = String(reveal);
          content.style.transform = `translateY(${24 * (1 - reveal)}px) scale(${0.955 + 0.045 * reveal})`;
        });
        if (signal.aborted) return;
        el.style.clipPath = "none";
        photo.style.transform = "none";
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
        el.style.clipPath = "none";
        content.style.opacity = "1";
        content.style.transform = "none";
        photo.style.transform = "none";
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
          <div className="mc-panorama" aria-hidden="true">
            <picture>
              <source media="(max-aspect-ratio: 9/10)" srcSet={stillFor(picture, true)} />
              <img
                src={stillFor(picture, false)}
                alt=""
                decoding="async"
                onError={(e) => {
                  e.currentTarget.hidden = true;
                }}
              />
            </picture>
            <div className="mc-veil" />
          </div>
          <canvas className="mc-field" aria-hidden="true" />
          <div className="mc-content">{model.content}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
