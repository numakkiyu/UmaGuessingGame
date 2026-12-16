import { RadioProvider, RadioButton } from "@/features/radio/dock";
import { MatchCurtainProvider } from "@/components/uma/match-curtain-provider";

import { visibleItems } from "@/components/uma/game-navigation";
import { Home, Menu } from "lucide-react";
import { lazy, Suspense, useEffect, useState } from "react";
import { AccountConfigContext } from "@/features/account/account-context";
const AccountRuntime = lazy(() =>
  import("@/features/account/account-ui").then((m) => ({ default: m.AccountRuntime })),
);
import { Link, NavLink, Outlet, useLocation } from "react-router";
import "@/styles/arena.css";
import { SiteFooter } from "@/components/uma/site-footer";
import { Button } from "@/components/ui/button";
import { Sheet, SheetTrigger } from "@/components/ui/sheet";
import { usePublicConfig } from "@/lib/api/queries";
import { canPlay } from "@/lib/deployment/capabilities";
import { useTranslation } from "@/i18n";
import { TrainerProfile } from "@/components/uma/trainer-profile";
import { DeferredRouteCurtain } from "@/components/uma/deferred-route-curtain";
import { pageScene } from "@/components/uma/theme-art";
const GameMenu = lazy(() => import("@/components/uma/game-menu"));
const Stage = lazy(() => import("@/features/stage/home"));
const ConfirmationDialog = lazy(() =>
  import("@/components/uma/confirmation-dialog").then((m) => ({ default: m.ConfirmationDialog })),
);

export function AppShell() {
  const { data: config, isPending } = usePublicConfig();
  const [menuOpen, setMenuOpen] = useState<boolean | null>(null);
  const { t } = useTranslation("common");
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const home = location.pathname === "/" && !["team", "multiplayer"].includes(params.get("form") ?? "");
  const stageEnabled = canPlay(config, "classic", "local");
  const stage = home && (isPending || stageEnabled);
  const loading = (
    <div className="grid min-h-screen place-items-center" data-route-loading role="status">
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
        <RadioProvider>
          <div
            className="uma-app-shell"
            data-screen={section || "home"}
            data-project={section === "play" ? mode : undefined}
          >
            {!stage && (
              <div
                className="uma-page-backdrop"
                style={{ backgroundImage: `url("${scene}")` }}
                aria-hidden="true"
              />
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
                  <RadioButton />
                  {/* 导航后关闭菜单，避免浮层遮住新页面 */}
                  <Sheet open={!!menuOpen} onOpenChange={setMenuOpen}>
                    <SheetTrigger asChild>
                      <Button variant="ghost" size="icon" aria-label={t("nav.open")}>
                        <Menu aria-hidden="true" className="size-5" />
                      </Button>
                    </SheetTrigger>
                    {menuOpen !== null && (
                      <Suspense fallback={null}>
                        <GameMenu home={false} close={() => setMenuOpen(false)} />
                      </Suspense>
                    )}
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
            <DeferredRouteCurtain />
          </div>
        </RadioProvider>
      </MatchCurtainProvider>
    </AccountConfigContext.Provider>
  );
}
