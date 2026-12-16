import { createContext, lazy, Suspense, useContext, useState, type ReactNode } from "react";
import { Headphones, Pause, Play } from "lucide-react";
import { registerMessages, useTranslation } from "@/i18n";
import "./dock.css";

const Radio = lazy(() => import("./player"));
registerMessages("radioDock", {
  "zh-Hans": { title: "学园电台", play: "播放", pause: "暂停" },
  "zh-Hant": { title: "學園電台", play: "播放", pause: "暫停" },
  ja: { title: "学園ラジオ", play: "再生", pause: "一時停止" },
});
export type NowPlaying = { name: string; cover?: string; playing: boolean; toggle: () => void };
const Dock = createContext<{ show: () => void; now?: NowPlaying }>({ show: () => {} });
export function RadioProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState<boolean | null>(null);
  const [now, report] = useState<NowPlaying>();
  return (
    <Dock.Provider value={{ show: () => setOpen(true), now }}>
      {children}
      {open !== null && (
        <Suspense fallback={null}>
          <Radio open={open} onOpenChange={setOpen} report={report} />
        </Suspense>
      )}
    </Dock.Provider>
  );
}

export function RadioButton({ home = false }: { home?: boolean }) {
  const { t } = useTranslation("radioDock");
  const { show, now } = useContext(Dock);
  const icon = now?.playing ? (
    <span className="radio-bars" aria-hidden>
      <i />
      <i />
      <i />
      <i />
    </span>
  ) : (
    <Headphones aria-hidden />
  );
  const label = t("title") + (now ? " · " + now.name : "");
  if (!home)
    return (
      <button className="radio-mini" aria-label={label} onClick={show}>
        {icon}
      </button>
    );
  return (
    <div className="radio-dock" data-playing={now?.playing}>
      <button aria-label={label} onClick={show} className="radio-open">
        {now?.cover && <img src={now.cover} alt="" />}
        {icon}
        <span>{now?.name ?? t("title")}</span>
      </button>
      {now && (
        <button className="radio-toggle" aria-label={t(now.playing ? "pause" : "play")} onClick={now.toggle}>
          {now.playing ? <Pause /> : <Play />}
        </button>
      )}
    </div>
  );
}
