import { useState } from "react";
import { Search, ChevronsUpDown, Check } from "lucide-react";
import { Dialog, DialogTrigger, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useTranslation } from "@/i18n";
import { useNames } from "../club/deck";
import catalog from "../concentration/catalog.json";

const normalize = (s: string) => s.normalize("NFKC").toLowerCase().replace(/\s/g, "");
const roster = catalog.characters.map((person, index) => ({
  person,
  index,
  terms: [...Object.values(person.names), ...person.chineseNames, person.english].map(normalize),
}));

export function Roster({ index, choose }: { index: number; choose: (i: number) => void }) {
  const { t } = useTranslation("club");
  const { t: stage } = useTranslation("stageHome");
  const name = useNames();
  const [open, setOpen] = useState(false);
  const [query, search] = useState("");
  const current = catalog.characters[index]!;
  const term = normalize(query);
  const matches = roster.filter(({ terms }) => terms.some((s) => s.includes(term)));
  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        setOpen(value);
        if (value) search("");
      }}
    >
      <DialogTrigger className="stage-plate" aria-label={t("choose") + " · " + name(current)}>
        <span key={current.id} aria-live="polite">
          <strong>
            {name(current)}
            <ChevronsUpDown size={17} />
          </strong>
          <small>{current.english}</small>
        </span>
      </DialogTrigger>
      <DialogContent
        className="stage-roster"
        aria-describedby={undefined}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          const selected = (event.currentTarget as HTMLElement).querySelector<HTMLButtonElement>(
            '[aria-pressed="true"]',
          );
          selected?.focus({ preventScroll: true });
          selected?.scrollIntoView?.({ block: "center" });
        }}
      >
        <DialogTitle>{t("choose")}</DialogTitle>
        <label>
          <Search size={19} />
          <input
            type="search"
            value={query}
            onChange={(e) => search(e.target.value)}
            aria-label={stage("search")}
            placeholder={stage("search")}
          />
        </label>
        <div className="stage-grid" key={term}>
          {matches.map(({ index: i, person }) => (
            <button
              key={person.id}
              aria-pressed={i === index}
              onClick={() => {
                choose(i);
                setOpen(false);
              }}
            >
              <img
                alt=""
                loading="lazy"
                decoding="async"
                src={person.id.startsWith("mg-") ? person.imagePath : "/assets/ui/avatars/" + person.id + ".webp"}
              />
              {name(person)}
              {i === index && <Check size={18} />}
            </button>
          ))}
          {matches.length === 0 && <p>{t("missing")}</p>}
        </div>
      </DialogContent>
    </Dialog>
  );
}
