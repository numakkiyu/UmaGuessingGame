import { useState } from "react";
import { useSearchParams } from "react-router";
import { Pin, Check, ArrowUpRight, Search } from "lucide-react";
import { useTranslation } from "@/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { PracticeCharacter } from "@/lib/domain/classic-practice";
import catalog from "../concentration/catalog.json";
import { pinned, pinKey, useNames } from "./deck";
import { RaceDetails } from "./races";
const normalize = (s: string) => s.normalize("NFKC").toLowerCase().replace(/\s/g, "");
export function Profiles({ characters }: { characters: PracticeCharacter[] }) {
  const { t } = useTranslation("club");
  const name = useNames();
  const [pin, setPin] = useState(pinned);
  const [failed, setFailed] = useState(false);
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState("");
  const current = params.get("who") ?? pin;
  const p = catalog.characters.find((c) => c.id === current) ?? catalog.characters[0]!;
  const fixed = pin === p.id;
  const aliases = new Map(
    characters.map((c) => [c.characterId, [...c.aliases, ...(c.searchNames?.nicknames ?? [])]]),
  );
  const matches = catalog.characters.filter((c) =>
    [...Object.values(c.names), ...c.chineseNames, c.english, ...(aliases.get(c.id) ?? [])].some((s) =>
      normalize(s).includes(normalize(query)),
    ),
  );
  return (
    <div className="club-profiles">
      <div className="club-picker">
        <label>
          <Search size={18} />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("find")}
            aria-label={t("find")}
          />
        </label>
        <div className="club-options" aria-label={t("choose")}>
          {matches.map((c) => (
            <button
              key={c.id}
              type="button"
              aria-pressed={p.id === c.id}
              onClick={() => setParams({ who: c.id }, { replace: true, preventScrollReset: true })}
            >
              <span>
                <img loading="lazy" alt="" src={c.imagePath} />
              </span>
              {name(c)}
            </button>
          ))}
          {!matches.length ? <p>{t("missing")}</p> : null}
        </div>
      </div>
      <article className="club-profile" key={p.id}>
        <div className="club-portrait">
          <img src={p.imagePath} alt="" />
        </div>
        <div className="club-bio">
          <h2>{name(p)}</h2>
          <p>{p.english}</p>
          <dl>
            <div>
              <dt>{t("birthday")}</dt>
              <dd>
                {p.birthday.month} / {p.birthday.day}
              </dd>
            </div>
            <div>
              <dt>{t("height")}</dt>
              <dd>{p.height} cm</dd>
            </div>
            <div>
              <dt>CV</dt>
              <dd>{p.cv[0]}</dd>
            </div>
          </dl>
          <Button
            variant={fixed ? "secondary" : "primary"}
            disabled={fixed}
            onClick={() => {
              try {
                localStorage.setItem(pinKey, p.id);
                setPin(p.id);
                setFailed(false);
              } catch {
                setFailed(true);
              }
            }}
          >
            {fixed ? <Check size={16} /> : <Pin size={16} />}
            {t(fixed ? "pinned" : "favorite")}
          </Button>
          {failed ? <p role="alert">{t("pinError")}</p> : null}
          <a href={p.sources[0]} rel="noreferrer" target="_blank">
            {t("source")}
            <ArrowUpRight size={14} />
          </a>
          <div className="club-record">
            <RaceDetails id={p.id} />
          </div>
        </div>
      </article>
    </div>
  );
}
