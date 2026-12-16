import { useState, useEffect } from "react";
import { Navigate, useLocation } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { Copy, RefreshCw } from "lucide-react";
import { usePublicConfig } from "@/lib/api/queries";
import { useApi } from "@/lib/api";
import { canPlay } from "@/lib/deployment/capabilities";
import { readPracticePack } from "@/lib/local/practice-pack";
import { compareClassic, type PracticeCharacter } from "@/lib/domain/classic-practice";
import { characterName } from "@/i18n/entities";
import { useTranslation } from "@/i18n";
import { Button } from "@/components/ui/button";
import { AvatarImage } from "@/components/uma/avatar-image";
import { SearchInput } from "@/components/uma/search-input";
import { EmptyClues, GuessCard } from "../classic/guess-card";
import catalog from "../concentration/catalog.json";
import { Profiles } from "./profiles";
import { limit, dailyKey, dayAt, dailyAnswer, restore, score } from "./game";
import type { ClubMode } from "./links";
import "./words";
import "./play.css";

export default function ClubPage() {
  const mode = useLocation().pathname.split("/")[2] as ClubMode;
  const { t } = useTranslation(["club", "clubEntry"]);
  const config = usePublicConfig();
  const enabled = canPlay(config.data, "classic", "local");
  const { api } = useApi();
  const pack = useQuery({
    queryKey: ["club", "classic"],
    enabled,
    queryFn: async ({ signal }) => readPracticePack((await api.getClassicPracticePack(signal)).data),
    staleTime: 300000,
  });
  if (config.data && !enabled) return <Navigate to="/" replace />;
  return (
    <section className={"club-page club-" + mode}>
      <header>
        <h1>{t(mode, { ns: "clubEntry" })}</h1>
      </header>
      {mode === "cards" ? (
        <Profiles characters={pack.data?.characters ?? []} />
      ) : pack.data ? (
        <Quiz key={pack.data.pack.sha256} mode={mode} characters={pack.data.characters} />
      ) : config.isError || pack.isError ? (
        <div role="alert">
          {t("error")}{" "}
          <Button onClick={() => void (config.isError ? config.refetch() : pack.refetch())}>{t("retry")}</Button>
        </div>
      ) : (
        <p role="status">{t("loading")}</p>
      )}
    </section>
  );
}
type QuizProps = { mode: Exclude<ClubMode, "cards">; characters: PracticeCharacter[] };
const art = new Map(catalog.characters.map((p) => [p.id, p.imagePath]));
function Quiz({ mode, characters }: QuizProps) {
  const [day, setDay] = useState(() => dayAt(Date.now()));
  const [round, setRound] = useState(0);
  const { t } = useTranslation(["club", "clubEntry"]);
  useEffect(() => {
    if (mode !== "daily") return;
    const update = () => setDay(dayAt(Date.now()));
    const timer = setInterval(update, 1000);
    document.addEventListener("visibilitychange", update);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, [mode]);
  const pool = characters.filter((c) => c.answerEligible && (mode !== "shadow" || art.has(c.characterId)));
  if (!pool.length) return <p role="alert">{t("error")}</p>;
  return (
    <Round
      key={day + round}
      mode={mode}
      day={day}
      pool={pool}
      characters={characters}
      restart={() => setRound((r) => r + 1)}
    />
  );
}

function Round({
  mode,
  day,
  pool,
  characters,
  restart,
}: QuizProps & { day: string; pool: PracticeCharacter[]; restart: () => void }) {
  const { t } = useTranslation(["club", "clubEntry"]);
  const { t: classic } = useTranslation("classic");
  const daily = mode === "daily";
  const relay = mode === "relay";
  const [answer] = useState(() =>
    daily ? dailyAnswer(day, pool) : pool[crypto.getRandomValues(new Uint32Array(1))[0]! % pool.length]!,
  );
  const byId = new Map(characters.map((c) => [c.characterId, c]));
  const read = () => restore(localStorage.getItem(dailyKey), day, answer.characterId, new Set(byId.keys()));
  const [guesses, setGuesses] = useState<string[]>(() => {
    try {
      return daily ? read() : [];
    } catch {
      return [];
    }
  });
  const [failed, setFailed] = useState(false);
  const [share, setShare] = useState<"idle" | "copied" | "manual">("idle");
  const rows = guesses.map((id, i) => compareClassic(byId.get(id)!, answer, i + 1));
  const won = !!rows.at(-1)?.correct;
  const count = rows.length;
  const ended = won || count >= limit;
  const summary = score(t("daily", { ns: "clubEntry" }), day, rows);
  useEffect(() => {
    if (!daily) return;
    const sync = (event: StorageEvent) => {
      if (event.key !== dailyKey) return;
      const next = restore(event.newValue, day, answer.characterId, new Set(characters.map((c) => c.characterId)));
      setGuesses((old) => (next.length >= old.length ? next : old));
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [day, answer, characters, daily]);
  function guess(c: PracticeCharacter) {
    if (ended || guesses.includes(c.characterId) || (daily && day !== dayAt(Date.now()))) return;
    const next = [...guesses, c.characterId];
    if (daily) {
      try {
        const saved = read();
        if (saved.length > count) {
          setGuesses(saved);
          return;
        }
        localStorage.setItem(dailyKey, JSON.stringify({ day, answer: answer.characterId, guesses: next }));
      } catch {
        setFailed(true);
      }
    }
    setGuesses(next);
  }
  return (
    <div className="club-quiz">
      <div className="club-board">
        {mode !== "shadow" && (
          <div aria-hidden="true" className="club-banner">
            <img
              alt=""
              src={
                mode === "relay"
                  ? "/assets/ui/stage/duel-teio-mcqueen.webp"
                  : "/assets/ui/stage/specialweek-quiz.webp"
              }
            />
          </div>
        )}
        <div className="club-round" aria-live="polite">
          <strong>
            {ended
              ? won
                ? relay
                  ? t("result", { n: 1 + ((count - 1) % 2) })
                  : t("won")
                : t("lost")
              : relay
                ? t("turn", { n: 1 + (count % 2) })
                : daily
                  ? day
                  : t("shadowNote", { ns: "clubEntry" })}
          </strong>
          <span>{ended ? count + " / " + limit : t("left", { count: limit - count })}</span>
        </div>
        <div className="club-meter" aria-hidden>
          {Array.from({ length: limit }, (_, i) => (
            <i key={i} data-status={rows[i] ? (rows[i].correct ? "hit" : "used") : "free"} />
          ))}
        </div>
        {mode === "shadow" && (
          <div className="club-silhouette">
            <img src={art.get(answer.characterId)} alt="" draggable={false} />
            <img
              src={art.get(answer.characterId)}
              alt=""
              draggable={false}
              style={{ clipPath: "inset(0 0 " + (ended ? 0 : count === 0 ? 100 : 80 - count * 10) + "% 0)" }}
            />
          </div>
        )}
        {ended ? (
          <div className="club-finish">
            <strong>{characterName(answer)}</strong>
            {daily ? (
              <>
                <Button
                  variant="primary"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(summary);
                      setShare("copied");
                    } catch {
                      setShare("manual");
                    }
                  }}
                >
                  <Copy size={17} />
                  {t(share === "copied" ? "copied" : "share")}
                </Button>
                {share === "manual" ? (
                  <label>
                    {t("manualCopy")}
                    <textarea readOnly value={summary} rows={count + 1} onFocus={(e) => e.target.select()} />
                  </label>
                ) : null}
              </>
            ) : (
              <Button variant="primary" onClick={restart}>
                <RefreshCw size={17} />
                {t("again")}
              </Button>
            )}
          </div>
        ) : (
          <SearchInput
            key={count}
            items={characters}
            excludeIds={new Set(guesses)}
            onSelect={guess}
            label={t("chooseGuess")}
            placeholder={t("find")}
            hideLabel
          />
        )}
        {daily ? <small>{t("tz")}</small> : relay ? <small>{t("relayNote", { ns: "clubEntry" })}</small> : null}
        {failed ? <p role="alert">{t("storage")}</p> : null}
      </div>
      <div className="club-log">
        {rows.length === 0 && mode === "shadow" && <EmptyClues message={t("shadowClues")} />}
        {rows.length === 0 && mode !== "shadow" ? (
          <div className="club-guide">
            <h2>{t("opening")}</h2>
            <div className="club-openers">
              {characters.slice(0, 3).map((c) => (
                <button type="button" key={c.characterId} onClick={() => guess(c)}>
                  <AvatarImage characterId={c.characterId} src={c.imagePath} alt="" size="md" />
                  {characterName(c)}
                </button>
              ))}
            </div>
            <div className="club-key">
              {(["correct", "near", "wrong"] as const).map((status, i) => (
                <span key={status}>
                  <b style={{ background: "var(--color-" + status + ")" }}>{["✓", "≈", "×"][i]}</b>
                  {classic("status." + status)}
                </span>
              ))}
            </div>
          </div>
        ) : null}
        {[...rows].reverse().map((row) => (
          <div key={row.characterId}>
            {relay ? (
              <strong className="club-player">{t("player", { n: 1 + ((row.attempt - 1) % 2) })}</strong>
            ) : null}
            <GuessCard row={row} latest={row.attempt === count} />
          </div>
        ))}
      </div>
    </div>
  );
}
