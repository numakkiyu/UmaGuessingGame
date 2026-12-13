import { useState, useRef, type CSSProperties } from "react";
import { Link, useNavigate } from "react-router";
import { ChevronLeft, ChevronRight, MoveUpRight } from "lucide-react";
import { useTranslation, matchLanguage } from "@/i18n";
import catalog from "../concentration/catalog.json";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";
import "./words";
import "./club.css";

export const pinKey = "uma:featured";
export type Profile = (typeof catalog.characters)[number];
export function useNames() {
  const { i18n } = useTranslation("club");
  const locale = matchLanguage(i18n.resolvedLanguage ?? "") ?? "zh-Hans";
  return (profile: Profile) => profile.names[locale];
}
export function pinned() {
  try {
    return localStorage.getItem(pinKey) ?? "1091";
  } catch {
    return "1091";
  }
}
export function Deck() {
  const { t } = useTranslation("club");
  const navigate = useNavigate();
  const name = useNames();
  const { reduced } = useReducedMotion();
  const [ids] = useState(() =>
    Array.from(new Set([pinned(), "1003", "1002", "1091", "1007", "1020", "1024"])).filter((id) =>
      catalog.characters.some((c) => c.id === id),
    ),
  );
  const [index, select] = useState(0);
  const current = catalog.characters.find((c) => c.id === ids[index])!;
  const shift = (n: number) => select((i) => (i + n + ids.length) % ids.length);
  const origin = useRef(0);
  const swiped = useRef(false);
  return (
    <div className="club-deck">
      <button className="deck-arrow" aria-label={t("prev")} onClick={() => shift(-1)}>
        <ChevronLeft />
      </button>
      <div
        className="deck-stack"
        onTouchStart={(e) => {
          origin.current = e.touches[0]!.clientX;
          swiped.current = false;
        }}
        onTouchEnd={(e) => {
          const d = e.changedTouches[0]!.clientX - origin.current;
          if (Math.abs(d) > 48) {
            swiped.current = true;
            shift(d > 0 ? -1 : 1);
          }
        }}
      >
        {[-1, 1, 0].map((delta) => {
          const slot = (index + delta + ids.length) % ids.length;
          const p = catalog.characters.find((c) => c.id === ids[slot])!;
          return (
            <button
              key={p.id}
              type="button"
              className="deck-art"
              data-slot={delta}
              aria-label={name(p)}
              aria-pressed={!delta}
              style={
                {
                  "--direction": delta,
                  "--paper": ["#d4efff", "#ffe6c8", "#d8f6db", "#ffdfef", "#e4e0ff", "#d8f5ef", "#ffeac4"][slot],
                } as CSSProperties
              }
              onPointerMove={(e) => {
                if (reduced || delta || e.pointerType !== "mouse") return;
                const el = e.currentTarget,
                  b = el.getBoundingClientRect();
                el.style.setProperty("--tilt", ((e.clientX - b.left) / b.width - 0.5) * 14 + "deg");
                el.style.setProperty("--pitch", (0.5 - (e.clientY - b.top) / b.height) * 10 + "deg");
              }}
              onPointerLeave={(e) => {
                e.currentTarget.style.removeProperty("--tilt");
                e.currentTarget.style.removeProperty("--pitch");
              }}
              onClick={(e) => {
                if (swiped.current && e.detail) {
                  swiped.current = false;
                  return;
                }
                if (delta) shift(delta);
                else navigate("/play/cards?who=" + p.id);
              }}
            >
              <span className="deck-print">
                <img src={p.imagePath} alt="" draggable={false} />
              </span>
              <span className="deck-caption">
                <strong>{name(p)}</strong>
                <small>{p.english}</small>
              </span>
            </button>
          );
        })}
      </div>
      <button className="deck-arrow" aria-label={t("next")} onClick={() => shift(1)}>
        <ChevronRight />
      </button>
      <Link className="deck-open" to={"/play/cards?who=" + current.id} aria-live="polite">
        {t("profile")} · {name(current)}
        <MoveUpRight size={14} />
      </Link>
    </div>
  );
}
