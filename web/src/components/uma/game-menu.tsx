import { BookOpen, ChevronRight, LibraryBig, LogIn } from "lucide-react";
import { Link, NavLink } from "react-router";
import { SheetContent, SheetTitle } from "@/components/ui/sheet";
import { LanguageSelect } from "@/i18n/language-select";
import { useTranslation } from "@/i18n";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";
import { usePublicConfig } from "@/lib/api/queries";
import { visibleItems } from "./game-navigation";
import { Fullscreen } from "./fullscreen";
import "./game-menu.css";

export default function GameMenu({ home, close }: { home: boolean; close: () => void }) {
  const { t } = useTranslation("common");
  const { t: stage } = useTranslation("stageHome");
  const { preference, setPreference } = useReducedMotion();
  const config = usePublicConfig().data;
  const items = visibleItems(config);
  return (
    <SheetContent
      side="right"
      className={home ? "game-menu stage-settings" : "game-menu"}
      aria-describedby={undefined}
      closeLabel={t("nav.close")}
    >
      <div className="menu-banner">
        <SheetTitle>{home ? stage("menu") : stage("settings")}</SheetTitle>
      </div>
      <div className="menu-content">
        {!home && (
          <nav aria-label={t("nav.main")}>
            {items.map(({ to, label, icon: Icon, end }) => (
              <NavLink to={to} key={to} end={end} onClick={close}>
                <Icon aria-hidden />
                {t(label)}
              </NavLink>
            ))}
          </nav>
        )}
        <section className="menu-controls">
          <div className="menu-language">
            <span>{t("language.label")}</span>
            <LanguageSelect fullWidth />
          </div>
          <fieldset>
            <legend>{stage("motion")}</legend>
            <div className="motion-track">
              {(["system", "full", "reduced"] as const).map((key) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={key === preference}
                  onClick={() => setPreference(key)}
                >
                  {stage(key)}
                </button>
              ))}
            </div>
          </fieldset>
          <Fullscreen />
        </section>
        <section className="menu-actions">
          <Link to="/help" onClick={close}>
            <BookOpen aria-hidden />
            {t("nav.help")}
            <ChevronRight aria-hidden />
          </Link>
          <Link to="/sources" onClick={close}>
            <LibraryBig aria-hidden />
            {t("nav.sources")}
            <ChevronRight aria-hidden />
          </Link>
          {home && (
            <Link to="/join" onClick={close}>
              <LogIn aria-hidden />
              {t("nav.join")}
              <ChevronRight aria-hidden />
            </Link>
          )}
        </section>
        <small>{t("footer.copyright")}</small>
      </div>
    </SheetContent>
  );
}
