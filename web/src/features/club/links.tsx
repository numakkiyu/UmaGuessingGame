import "./entry";
import { Link } from "react-router";
import { useTranslation } from "@/i18n";
import { CalendarDays, ScanFace, Users, LibraryBig, ArrowUpRight } from "lucide-react";
import "./club.css";
export const games = ["daily", "shadow", "relay", "cards"] as const;
export type ClubMode = (typeof games)[number];
const icons = [CalendarDays, ScanFace, Users, LibraryBig];
export function ClubLinks() {
  const { t } = useTranslation("clubEntry");
  return (
    <nav className="club-links" aria-label={t("featured")}>
      {games.map((game, i) => {
        const Icon = icons[i]!;
        return (
          <Link key={game} to={"/play/" + game} className={"club-link club-" + game}>
            <Icon aria-hidden />
            <span>
              <strong>{t(game)}</strong>
              <small>{t(game + "Note")}</small>
            </span>
            <ArrowUpRight aria-hidden />
          </Link>
        );
      })}
    </nav>
  );
}
