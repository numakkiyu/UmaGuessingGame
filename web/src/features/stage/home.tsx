import { RadioButton } from "@/features/radio/dock";
import { Sheet, SheetTrigger } from "@/components/ui/sheet";
import bounds from "./bounds.json";
import { lazy, Suspense, useState, useRef, useEffect, type CSSProperties } from "react";
import { Link, useSearchParams, useNavigate } from "react-router";
import { ArrowLeft, ArrowRight, Camera, ChevronRight, Eye, Grid2x2, Menu, School, Sunset } from "lucide-react";
import { Dialog, DialogClose, DialogTrigger, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { TrainerProfile } from "@/components/uma/trainer-profile";
import { MenuCharacterArt } from "@/components/uma/menu-character-art";
import { useTranslation } from "@/i18n";
import { usePublicConfig, useModes } from "@/lib/api/queries";
import { anyCanPlay, canPlay } from "@/lib/deployment/capabilities";
import { toKnownModeId } from "@/lib/api/types";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";
import { pinned, useNames } from "../club/deck";
import catalog from "../concentration/catalog.json";
import { InfoTip } from "@/components/ui/tooltip";
import "@/i18n/concentration-entry";
import "../club/entry";
import { Roster } from "./roster";
import "./words";
import "./home.css";

const shortcuts = [
  ["daily", "specialweek-quiz"],
  ["shadow", "nature-thinking"],
  ["relay", "duel-teio-mcqueen"],
  ["cards", "rice-cards"],
] as const;
const tickets = [
  ["classic", "/play/classic", "story-anime-4"],
  ["matchmaking", "/matchmaking", "story-anime-6"],
  ["friends", "/friends", "story-game-5"],
  ["party", "/party", "story-game-live-2"],
] as const;

function Directory() {
  const { t } = useTranslation("stageHome");
  const { t: mode } = useTranslation("modes");
  const { t: concentration } = useTranslation("concentrationEntry");
  const config = usePublicConfig().data;
  const [opened, setOpened] = useState(false);
  const modes = useModes(opened);
  const local =
    modes.data?.filter(
      (m) =>
        m.availability === "available" &&
        toKnownModeId(m.modeId) &&
        canPlay(config, m.modeId, "local") &&
        (!config?.enabledModeIds || config.enabledModeIds.includes(m.modeId)),
    ) ?? [];
  return (
    <Dialog onOpenChange={setOpened}>
      <DialogTrigger className="stage-directory">
        <Grid2x2 />
        {t("all")}
        <ChevronRight />
      </DialogTrigger>
      <DialogContent aria-describedby={undefined} className="stage-index">
        <DialogTitle>{t("choose")}</DialogTitle>
        {modes.isError ? (
          <button onClick={() => void modes.refetch()}>{t("actions.retry", { ns: "common" })}</button>
        ) : null}
        <div className="stage-options">
          {[...local.map((m) => m.modeId), "concentration"].map((id) => (
            <DialogClose asChild key={id}>
              <Link to={"/play/" + id}>
                <MenuCharacterArt mode={id} />
                <strong>{id === "concentration" ? concentration("title") : mode(id + ".name")}</strong>
                <small>{id === "concentration" ? concentration("description") : mode(id + ".description")}</small>
              </Link>
            </DialogClose>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

const GameMenu = lazy(() => import("@/components/uma/game-menu"));

function Settings() {
  const { t } = useTranslation("stageHome");
  const [open, setOpen] = useState<boolean | null>(null);
  return (
    <Sheet open={!!open} onOpenChange={setOpen}>
      <SheetTrigger className="stage-round" aria-label={t("menu")}>
        <Menu />
      </SheetTrigger>
      {open !== null && (
        <Suspense fallback={null}>
          <GameMenu home close={() => setOpen(false)} />
        </Suspense>
      )}
    </Sheet>
  );
}

function Featured({ hidden, index, select }: { hidden: boolean; index: number; select: (index: number) => void }) {
  const { t } = useTranslation("stageHome");
  const name = useNames();

  const [direction, setDirection] = useState(1);
  const begin = useRef(0);
  const navigate = useNavigate();
  const { reduced } = useReducedMotion();
  useEffect(() => {
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    if (connection?.saveData || /^(slow-2g|2g|3g)$/.test(connection?.effectiveType ?? "")) return;
    const timer = setTimeout(() => {
      for (const delta of [-1, 1]) {
        const adjacent =
          catalog.characters[(index + delta + catalog.characters.length) % catalog.characters.length]!;
        const preview = new Image();
        preview.fetchPriority = "low";
        preview.src = adjacent.imagePath;
      }
    }, 2500);
    return () => clearTimeout(timer);
  }, [index]);
  const person = catalog.characters[index]!;
  const pending = useRef(index);
  const [leaving, setLeaving] = useState<number | null>(null);
  async function change(i: number, side: number) {
    pending.current = i;
    if (i === index) return;
    const target = new Image();
    target.src = catalog.characters[i]!.imagePath;
    await target.decode().catch(() => undefined);
    if (pending.current !== i) return;
    if (!target.naturalWidth) {
      pending.current = index;
      return;
    }
    setLeaving(reduced ? null : index);
    setDirection(side);
    select(i);
  }
  const shift = (n: number) => {
    const count = catalog.characters.length;
    void change((pending.current + n + count) % count, n);
  };
  return (
    <>
      <div
        className="stage-cast"
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return;
          begin.current = e.clientX;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (reduced) return;
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
          const delta = e.clientX - begin.current;
          e.currentTarget.style.setProperty("--drag", Math.tanh(delta / 170) * 74 + "px");
        }}
        onLostPointerCapture={(e) => e.currentTarget.style.removeProperty("--drag")}
        onPointerUp={(e) => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
          const dx = e.clientX - begin.current;
          if (Math.abs(dx) > 44) shift(dx < 0 ? 1 : -1);
          else if (!hidden && Math.abs(dx) < 6 && e.button === 0) navigate("/play/cards?who=" + person.id);
        }}
      >
        {[leaving, index].map((slot) => {
          if (slot === null) return null;
          const actor = catalog.characters[slot]!;
          const exiting = slot !== index;
          return (
            <div
              key={actor.id}
              className={exiting ? "stage-actor stage-outgoing" : "stage-actor"}
              aria-hidden={exiting}
              onAnimationEnd={exiting ? () => setLeaving(null) : undefined}
              style={
                {
                  aspectRatio: actor.imageWidth + "/" + actor.imageHeight,
                  "--side": direction,
                  "--trim": ((bounds as Record<string, number>)[actor.id] ?? 30) / 180,
                } as CSSProperties
              }
            >
              <img src={actor.imagePath} alt={name(actor)} draggable={false} fetchPriority="high" />
            </div>
          );
        })}
      </div>
      <div className="stage-name" inert={hidden}>
        <button aria-label={t("prev")} onClick={() => shift(-1)}>
          <ArrowLeft />
        </button>
        <Roster index={index} choose={(i) => void change(i, i > index ? 1 : -1)} />
        <button aria-label={t("next")} onClick={() => shift(1)}>
          <ArrowRight />
        </button>
      </div>
    </>
  );
}
export default function Stage() {
  const { t } = useTranslation("stageHome");
  const { t: common } = useTranslation("common");
  const { t: club } = useTranslation("clubEntry");
  const { reduced } = useReducedMotion();
  const config = usePublicConfig().data;
  const [params, setParams] = useSearchParams();
  const track = params.get("scene") === "track";
  const [clean, setClean] = useState(false);
  const id = params.get("who") ?? pinned();
  const index = Math.max(
    0,
    catalog.characters.findIndex((c) => c.id === id),
  );
  function select(i: number) {
    const next = new URLSearchParams(window.location.search);
    next.set("who", catalog.characters[i]!.id);
    setParams(next, { replace: true, preventScrollReset: true });
  }
  const [switching, setSwitching] = useState(false);
  const [visitedBoth, setVisitedBoth] = useState(false);
  const land = useRef<HTMLDivElement>(null);
  const [sceneError, setSceneError] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setClean(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  async function changeScene() {
    if (switching) return;
    setSwitching(true);
    const background = new Image();
    background.src = "/assets/ui/stage/" + (track ? "academy" : "track") + ".webp";
    setSceneError(false);
    try {
      await background.decode();
    } catch {
      setSceneError(true);
      setSwitching(false);
      return;
    }
    if (!land.current) return;
    setVisitedBoth(true);
    setSwitching(false);
    const next = new URLSearchParams(window.location.search);
    if (track) next.delete("scene");
    else next.set("scene", "track");
    setParams(next, { replace: true });
  }
  const enabled = {
    classic: canPlay(config, "classic", "local"),
    matchmaking: config?.matchmakingLobbyEnabled !== false && anyCanPlay(config, "matchmaking"),
    friends: anyCanPlay(config, "friend"),
    party: anyCanPlay(config, "event"),
  };
  return (
    <div
      className="stage-home"
      data-scene={track ? "track" : "academy"}
      data-clean={clean}
      onPointerLeave={() => {
        land.current?.style.removeProperty("--pan");
        land.current?.style.removeProperty("--rise");
      }}
      onPointerMove={(e) => {
        if (reduced || e.pointerType !== "mouse") return;
        const el = land.current;
        if (!el) return;
        el.style.setProperty("--pan", (e.clientX / window.innerWidth - 0.5) * -24 + "px");
        el.style.setProperty("--rise", (e.clientY / window.innerHeight - 0.5) * -14 + "px");
      }}
    >
      <div className="stage-view" ref={land}>
        {["academy", "track"].map((scene) => {
          const current = scene === (track ? "track" : "academy");
          if (!current && !visitedBoth) return null;
          return (
            <div key={scene} className="stage-reveal" data-land={scene} data-visible={current}>
              <img
                className="stage-land"
                alt=""
                fetchPriority={current ? "high" : "low"}
                src={"/assets/ui/stage/" + scene + ".webp"}
              />
            </div>
          );
        })}
        {visitedBoth && !reduced && <div className="stage-glow" key={String(track)} />}
      </div>
      <div className="stage-haze" aria-hidden />
      <Featured hidden={clean || !config} index={index} select={select} />
      {!reduced && !clean && (
        <div className="stage-weather" aria-hidden>
          {Array.from({ length: 32 }, (_, i) => (
            <i
              key={i}
              style={
                {
                  "--x": ((i * 53) % 116) + "%",
                  "--size": 4 + ((i * 7) % 11) + "px",
                  "--fall": 10 + ((i * 3) % 11) + "s",
                  "--turn": 2.1 + ((i * 1.3) % 3) + "s",
                  "--offset": -((i * 7.7) % 21) + "s",
                } as CSSProperties
              }
            />
          ))}
        </div>
      )}
      <div className="stage-ui" inert={clean}>
        <header className="stage-top">
          <div className="stage-player">
            <TrainerProfile compact />
            <h1>{common("brand.name")}</h1>
          </div>
          <div className="stage-tools">
            <RadioButton home />
            <button aria-label={t(track ? "school" : "track")} className="stage-venue" aria-busy={switching} onClick={() => void changeScene()}>
              {track ? <School /> : <Sunset />}
              <span>{t(track ? "school" : "track")}</span>
            </button>
            <InfoTip label={t("hide")}>
              <button className="stage-round" onClick={() => setClean(true)} aria-label={t("hide")}>
                <Camera />
              </button>
            </InfoTip>
            <Settings />
          </div>
        </header>
        <nav className="stage-quick" inert={!config} aria-label={club("featured")}>
          {shortcuts.map(([id, art]) => (
            <Link key={id} to={"/play/" + id + (id === "cards" ? "?who=" + catalog.characters[index]!.id : "")}>
              <img alt="" src={"/assets/ui/stage/" + art + ".webp"} />
              <span>{club(id)}</span>
            </Link>
          ))}
        </nav>
        <nav className="stage-tickets" aria-busy={!config} aria-label={common("nav.main")}>
          {tickets
            .filter(([id]) => enabled[id])
            .map(([id, to, art]) => (
              <Link to={to} key={id} data-entry={id}>
                <div className="stage-ticket-art">
                  <img src={"/assets/ui/stage/" + art + ".webp"} alt="" />
                </div>
                <strong>{common("nav." + id)}</strong>
                <ChevronRight aria-hidden />
              </Link>
            ))}
          {config ? <Directory /> : <div role="status" className="stage-directory">{common("state.loading")}</div>}
        </nav>
      </div>
      {clean && (
        <button className="stage-round stage-restore" aria-label={t("show")} onClick={() => setClean(false)}>
          <Eye />
        </button>
      )}
      {sceneError && (
        <p role="alert" className="stage-error">
          {t("sceneError")}
        </p>
      )}
    </div>
  );
}
