import { Trophy, ArrowUpRight } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useTranslation, matchLanguage } from "@/i18n";
import { raceName } from "@/i18n/race-names";
import races from "./races.json";
import "./words";

const records: Record<string, { wins: string[]; source: string }> = races;
const names: Record<string, [string, string]> = {
  秋华赏: ["秋華賞", "秋華賞"],
  迪拜草地大赛: ["杜拜草地大賽", "ドバイターフ"],
  全日本2岁优骏: ["全日本兩歲優駿", "全日本2歳優駿"],
  柏纪念: ["柏紀念", "かしわ記念"],
  川崎纪念: ["川崎紀念", "川崎記念"],
  日本泥地德比: ["日本泥地打比", "ジャパンダートダービー"],
  日本杯泥地大赛: ["日本盃泥地大賽", "ジャパンカップダート"],
  JBC短途赛: ["JBC短途賽", "JBCスプリント"],
  朝日杯未来锦标: ["朝日盃未來錦標", "朝日杯フューチュリティステークス"],
};
const vivlos = [
  "https://www.jra.go.jp/datafile/seiseki/g1/shuka/result/shuka2016.html",
  "https://emiratesracing.com/news/1946",
];
export function RaceDetails({ id }: { id: string }) {
  const { t, i18n } = useTranslation("club");
  const lang = matchLanguage(i18n.resolvedLanguage ?? "");
  const record = records[id];
  if (!record) return null;
  return (
    <div className="mt-4 border-t border-[var(--color-line)] pt-4">
      <h3 className="flex items-center gap-2 font-bold">
        <Trophy size={18} aria-hidden />
        {t("wins")} · {record.wins.length}
      </h3>
      <ul className="mt-2 space-y-1 text-sm">
        {record.wins.map((r, i) => {
          const name = r.slice(4);
          const display =
            lang && lang !== "zh-Hans" && names[name] ? names[name][lang === "ja" ? 1 : 0] : raceName(name);
          return (
            <li key={r} className="flex gap-3 py-1">
              <span className="text-[var(--color-muted)]">{r.slice(0, 4)}</span>
              {id === "1091" ? (
                <a className="underline underline-offset-4" href={vivlos[i]} target="_blank" rel="noreferrer">
                  {display}
                </a>
              ) : (
                display
              )}
            </li>
          );
        })}
      </ul>
      <a
        className="mt-2 inline-flex items-center gap-1 py-2 text-sm font-semibold text-[var(--color-blue-deep)]"
        href={record.source}
        target="_blank"
        rel="noreferrer"
      >
        {t("sourceRace")}
        <ArrowUpRight size={14} />
      </a>
    </div>
  );
}
export function RaceLink({ id, name, value }: { id: string; name: string; value: string }) {
  const { t } = useTranslation("club");
  if (!Object.hasOwn(records, id)) return <>{value}</>;
  return (
    <Dialog>
      <DialogTrigger
        className="cursor-pointer underline decoration-dotted underline-offset-4"
        aria-label={name + " " + t("results") + " " + value}
      >
        {value}
      </DialogTrigger>
      <DialogContent aria-describedby={undefined}>
        <DialogTitle>
          {name} · {t("results")}
        </DialogTitle>
        <RaceDetails id={id} />
      </DialogContent>
    </Dialog>
  );
}
