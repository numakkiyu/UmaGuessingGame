import { useEffect, useRef, useState } from "react";
import {
  AudioLines,
  FolderOpen,
  Disc3,
  Headphones,
  SkipBack,
  SkipForward,
  Play,
  Pause,
  Repeat,
  Repeat1,
  Volume2,
  VolumeX,
  Music2,
  LoaderCircle,
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useTranslation } from "@/i18n";
import type { NowPlaying } from "./dock";
import { academy, useRadio } from "./use-radio";
import "./words";
import "./player.css";

function time(s: number) {
  return Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
}
export default function Radio({
  open,
  onOpenChange,
  report,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  report: (now: NowPlaying) => void;
}) {
  const { t } = useTranslation("radio"),
    { t: dock } = useTranslation("radioDock");
  const [tab, setTab] = useState<"list" | "lyrics" | "add">("list");
  const [single, setSingle] = useState(false);
  const [input, setInput] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const radio = useRadio(report);
  const { song, queue, index, playing, elapsed, duration, lines, loading, issue, volume, repeat } = radio;
  const active = lines.findLastIndex((l) => l.time <= elapsed);
  const current = tab === "lyrics" ? active : index;
  useEffect(() => {
    if (!open || tab === "add") return;
    const frame = requestAnimationFrame(() => {
      const box = scroll.current,
        row = box?.children[current] as HTMLElement | undefined;
      if (!box || !row) return;
      box.scrollTo({ top: row.offsetTop - (box.clientHeight - row.clientHeight) / 2, behavior: "auto" });
    });
    return () => cancelAnimationFrame(frame);
  }, [open, tab, current, song]);
  async function change(source: Parameters<typeof radio.load>[0]) {
    if (await radio.load(source)) setTab("list");
  }
  function submit() {
    const value = input.trim();
    const match = value.match(/^https?:\/\/(?:y\.)?music\.163\.com\/(?:#\/|m\/)?(song|playlist)\?([^#]+)/i);
    const id = match ? new URLSearchParams(match[2]).get("id") : value;
    if (!id || !/^\d{1,15}$/.test(id)) {
      radio.setIssue("invalid");
      return;
    }
    void change({ source: "netease", id, single: match ? match[1] === "song" : single });
  }
  const total = duration || (song?.duration ?? 0) / 1000;
  return (
    <>
      <audio {...radio.audioProps} data-radio="" />
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          className="radio-panel"
          aria-describedby={undefined}
          data-playing={playing}
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            document.querySelector<HTMLButtonElement>(".radio-open,.radio-mini")?.focus({ preventScroll: true });
          }}
        >
          <div className="radio-sky" aria-hidden />
          <DialogTitle>
            <Headphones />
            {dock("title")}
            <small>NMPv3+</small>
          </DialogTitle>
          <section className="radio-deck">
            <div className="radio-jacket" key={song?.url ?? song?.id ?? "empty"}>
              <div className="radio-record" aria-hidden />
              {song?.picUrl ? (
                <img alt="" src={song.picUrl} />
              ) : (
                <div className="radio-backup">
                  <Music2 />
                </div>
              )}
            </div>
            <div className="radio-name" key={song?.name}>
              <strong>{song?.name ?? (loading ? t("loading") : dock("title"))}</strong>
              <span>{song?.artists || song?.album || "NMPv3+"}</span>
            </div>
            <div className="radio-time">
              <span>{time(elapsed)}</span>
              <input
                aria-label={t("seek")}
                type="range"
                step=".1"
                min={0}
                max={total || 1}
                value={elapsed}
                disabled={!duration}
                style={{ backgroundSize: (total ? (elapsed / total) * 100 : 0) + "% 4px, 100% 4px" }}
                onChange={(e) => radio.seek(+e.target.value)}
              />
              <span>{time(total)}</span>
            </div>
            <div className="radio-controls">
              <button
                aria-label={t(repeat ? "one" : "repeat")}
                aria-pressed={repeat}
                onClick={() => radio.setRepeat(!repeat)}
              >
                {repeat ? <Repeat1 /> : <Repeat />}
              </button>
              <button aria-label={t("prev")} disabled={!song} onClick={() => radio.skip(-1)}>
                <SkipBack />
              </button>
              <button
                className="radio-play"
                aria-label={dock(playing ? "pause" : "play")}
                disabled={!song}
                onClick={radio.toggle}
              >
                {playing ? <Pause /> : <Play />}
              </button>
              <button aria-label={t("next")} disabled={!song} onClick={() => radio.skip(1)}>
                <SkipForward />
              </button>
              <button aria-label={t("volume")} aria-pressed={!volume} onClick={radio.toggleMute}>
                {volume ? <Volume2 /> : <VolumeX />}
              </button>
            </div>
            <input
              className="radio-volume"
              aria-label={t("volume")}
              type="range"
              min={0}
              max={1}
              step=".01"
              value={volume}
              style={{ backgroundSize: volume * 100 + "% 4px, 100% 4px" }}
              onChange={(e) => radio.setVolume(+e.target.value)}
            />
          </section>
          <section className="radio-library">
            <div className="radio-tabs">
              {(["list", "lyrics", "add"] as const).map((id) => (
                <button key={id} aria-pressed={id === tab} onClick={() => setTab(id)}>
                  {t(id)}
                  {id === "list" && queue.length > 0 ? <small>{queue.length}</small> : null}
                </button>
              ))}
            </div>
            {(loading || issue) && (
              <div className="radio-status" role="status">
                {loading ? <LoaderCircle /> : null}
                {t(loading ? "loading" : issue)}
              </div>
            )}
            <div className={"radio-scroll radio-" + tab} key={tab} ref={scroll}>
              {tab === "list" &&
                queue.map((track, i) => (
                  <button
                    key={track.id + "-" + i}
                    aria-current={i === index}
                    onClick={() => (i === index ? radio.toggle() : void radio.play(i))}
                  >
                    <span>{playing && i === index ? <AudioLines /> : String(i + 1).padStart(2, "0")}</span>
                    <div>
                      <strong>{track.name}</strong>
                      <small>{track.artists}</small>
                    </div>
                    <span>{track.duration ? time(track.duration / 1000) : <Music2 />}</span>
                  </button>
                ))}
              {tab === "list" && !queue.length && !loading && (
                <button className="radio-retry" onClick={() => void change(academy)}>
                  {t("retry")}
                </button>
              )}
              {tab === "lyrics" &&
                (lines.length ? (
                  lines.map((line, i) => (
                    <button key={i} aria-current={i === active} onClick={() => radio.seek(line.time)}>
                      {line.text}
                      {line.translation && <small>{line.translation}</small>}
                    </button>
                  ))
                ) : (
                  <p>{t("empty")}</p>
                ))}
              {tab === "add" && (
                <>
                  <form
                    noValidate
                    onSubmit={(e) => {
                      e.preventDefault();
                      submit();
                    }}
                  >
                    <div>
                      {[false, true].map((value) => (
                        <button
                          key={String(value)}
                          type="button"
                          aria-pressed={value === single}
                          onClick={() => setSingle(value)}
                        >
                          {t(value ? "song" : "list")}
                        </button>
                      ))}
                    </div>
                    <input
                      type="text"
                      aria-label={t("hint")}
                      placeholder={t("hint")}
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                    />
                    <button type="submit" disabled={!input.trim() || loading}>
                      {t("load")}
                    </button>
                  </form>
                  <button onClick={() => void change(academy)}>
                    <Headphones />
                    {t("default")}
                  </button>
                  <button onClick={() => file.current?.click()}>
                    <FolderOpen />
                    {t("local")}
                  </button>
                  <input
                    hidden
                    ref={file}
                    type="file"
                    multiple
                    accept="audio/*,.webm"
                    onChange={(e) => {
                      const files = Array.from(e.target.files ?? []);
                      if (files.length) void change({ source: "manual", files });
                      e.target.value = "";
                    }}
                  />
                  <button onClick={() => void change({ source: "static-playlist" })}>
                    <Disc3 />
                    {t("sample")}
                  </button>
                </>
              )}
            </div>
          </section>
        </DialogContent>
      </Dialog>
    </>
  );
}
