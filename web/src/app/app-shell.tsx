import { MatchCurtainProvider } from "@/components/uma/match-curtain-provider";

import { BookOpen, ChevronRight, Flag, Home, Languages, LibraryBig, Menu, Swords, Users } from "lucide-react";
import { lazy, Suspense, useEffect, useState } from "react";
import { AccountConfigContext } from "@/features/account/account-context";
const AccountRuntime = lazy(() =>
  import("@/features/account/account-ui").then((m) => ({ default: m.AccountRuntime })),
);
import { Link, NavLink, Outlet, useLocation } from "react-router";
import "@/styles/arena.css";
import { SiteFooter } from "@/components/uma/site-footer";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { usePublicConfig } from "@/lib/api/queries";
import { anyCanPlay, canPlay } from "@/lib/deployment/capabilities";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/i18n";
import { LanguageSelect } from "@/i18n/language-select";
import { TrainerProfile } from "@/components/uma/trainer-profile";
import { DeferredRouteCurtain } from "@/components/uma/deferred-route-curtain";
import { pageScene } from "@/components/uma/theme-art";
const Fullscreen = lazy(() => import("@/components/uma/fullscreen").then((m) => ({ default: m.Fullscreen })));
const Stage = lazy(() => import("@/features/stage/home"));
const ConfirmationDialog = lazy(() =>
  import("@/components/uma/confirmation-dialog").then((m) => ({ default: m.ConfirmationDialog })),
);

const NAV_ITEMS = [
  { to: "/", label: "nav.single", end: true, icon: Home },
  { to: "/friends", label: "nav.friends", end: false, icon: Users },
  { to: "/party", label: "nav.party", end: false, icon: Flag },
  { to: "/matchmaking", label: "nav.matchmaking", end: false, icon: Swords },
] as const;

function visibleItems(config: ReturnType<typeof usePublicConfig>["data"]) {
  return NAV_ITEMS.filter(({ to }) => {
    if (to === "/friends") return anyCanPlay(config, "friend");
    if (to === "/party") return anyCanPlay(config, "event");
    if (to === "/matchmaking")
      return config?.matchmakingLobbyEnabled !== false && anyCanPlay(config, "matchmaking");
    return true;
  });
}

function NavLinks({ onNavigate, items }: { onNavigate: () => void; items: ReturnType<typeof visibleItems> }) {
  const { t } = useTranslation("common");
  return (
    <ul className="uma-navigation-list">
      {items.map((item) => (
        <li key={item.to}>
          <NavLink
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                // 触摸区 ≥44px
                "uma-navigation-link flex items-center rounded-[var(--radius-control)] font-semibold",
                "transition-colors duration-[var(--duration-instant)] ease-[var(--ease-primary)]",
                isActive
                  ? "text-[var(--color-action-green)]"
                  : "text-[var(--color-muted)] hover:bg-[var(--color-panel-soft)] hover:text-[var(--color-ink)]",
              )
            }
          >
            <item.icon aria-hidden="true" />
            <span>{t(item.label)}</span>
            <ChevronRight aria-hidden="true" />
          </NavLink>
        </li>
      ))}
    </ul>
  );
}

export function AppShell() {
  const { data: config, isPending } = usePublicConfig();
  const [menuOpen, setMenuOpen] = useState(false);
  const { t } = useTranslation("common");
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const home = location.pathname === "/" && !["team", "multiplayer"].includes(params.get("form") ?? "");
  const stageEnabled = canPlay(config, "classic", "local");
  const stage = home && (isPending || stageEnabled);
  const loading = (
    <div className="grid min-h-screen place-items-center" role="status">
      {t("state.loading")}
    </div>
  );
  const [, section, mode] = location.pathname.split("/");
  const items = visibleItems(config);
  const hub = section === "friends" || section === "party" || section === "matchmaking";
  const scene = pageScene(location.pathname);
  // 路由切换回到顶部，避免带着上页滚动位置进入新页
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [location.pathname]);

  return (
    <AccountConfigContext.Provider value={config?.accounts}>
      <MatchCurtainProvider>
        <div
          className="uma-app-shell"
          data-screen={section || "home"}
          data-project={section === "play" ? mode : undefined}
        >
          {!stage && (
            <div className="uma-page-backdrop" style={{ backgroundImage: `url("${scene}")` }} aria-hidden="true" />
          )}
          {/* 键盘用户第一站 */}
          <a href="#main-content" className="uma-skip-link">
            {t("nav.skip")}
          </a>

          {!stage && (
            <header className="arena-hud">
              <Link to="/" aria-label={t("brand.home")} className="arena-exit">
                <Home aria-hidden />
                <span>{t("nav.lobby")}</span>
              </Link>
              {hub && (
                <nav aria-label={t("nav.main")} className="arena-tabs">
                  {items
                    .filter((item) => item.to !== "/")
                    .map((item) => (
                      <NavLink key={item.to} to={item.to}>
                        <item.icon aria-hidden />
                        {t(item.label)}
                      </NavLink>
                    ))}
                </nav>
              )}
              <div className="arena-user">
                <TrainerProfile compact />
                {/* 导航后关闭菜单，避免浮层遮住新页面 */}
                <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
                  <SheetTrigger asChild>
                    <Button variant="ghost" size="icon" aria-label={t("nav.open")}>
                      <Menu aria-hidden="true" className="size-5" />
                    </Button>
                  </SheetTrigger>
                  <SheetContent
                    side="right"
                    className="uma-mobile-menu w-[min(90vw,24rem)]"
                    closeLabel={t("nav.close")}
                  >
                    <SheetHeader>
                      <SheetTitle>{t("nav.title")}</SheetTitle>
                      <SheetDescription>{t("nav.description")}</SheetDescription>
                    </SheetHeader>
                    <div className="uma-mobile-menu-body">
                      <section className="uma-mobile-menu-language" aria-labelledby="menu-language">
                        <h3 id="menu-language">
                          <Languages aria-hidden="true" />
                          {t("language.label")}
                        </h3>
                        <LanguageSelect fullWidth />
                        <Suspense fallback={null}>
                          <Fullscreen />
                        </Suspense>
                      </section>
                      <nav className="uma-mobile-menu-play" aria-label={t("nav.main")}>
                        <NavLinks items={items} onNavigate={() => setMenuOpen(false)} />
                      </nav>
                      <nav className="uma-mobile-menu-links" aria-label={t("nav.title")}>
                        <Link to="/help" onClick={() => setMenuOpen(false)}>
                          <BookOpen aria-hidden="true" />
                          <span>{t("nav.help")}</span>
                          <ChevronRight aria-hidden="true" />
                        </Link>
                        <Link to="/sources" onClick={() => setMenuOpen(false)}>
                          <LibraryBig aria-hidden="true" />
                          <span>{t("nav.sources")}</span>
                          <ChevronRight aria-hidden="true" />
                        </Link>
                      </nav>
                    </div>
                    <small>{t("footer.copyright")}</small>
                  </SheetContent>
                </Sheet>
              </div>
            </header>
          )}

          <main id="main-content" className={stage ? "stage-main" : "uma-main"} tabIndex={-1}>
            {stage ? <Suspense fallback={loading}>{isPending ? loading : <Stage />}</Suspense> : <Outlet />}
          </main>

          {section === "sources" && <SiteFooter />}
          <Suspense fallback={null}>
            <ConfirmationDialog />
          </Suspense>
          {config?.accounts?.enabled ? (
            <Suspense fallback={null}>
              <AccountRuntime />
            </Suspense>
          ) : null}
          <DeferredRouteCurtain stageEnabled={stageEnabled} />
        </div>
      </MatchCurtainProvider>
    </AccountConfigContext.Provider>
  );
}
