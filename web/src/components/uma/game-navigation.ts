import { Flag, Home, Swords, Users } from "lucide-react";
import type { usePublicConfig } from "@/lib/api/queries";
import { anyCanPlay } from "@/lib/deployment/capabilities";

const NAV_ITEMS = [
  { to: "/", label: "nav.lobby", end: true, icon: Home },
  { to: "/friends", label: "nav.friends", end: false, icon: Users },
  { to: "/party", label: "nav.party", end: false, icon: Flag },
  { to: "/matchmaking", label: "nav.matchmaking", end: false, icon: Swords },
] as const;

export function visibleItems(config: ReturnType<typeof usePublicConfig>["data"]) {
  return NAV_ITEMS.filter(({ to }) => {
    if (to === "/friends") return anyCanPlay(config, "friend");
    if (to === "/party") return anyCanPlay(config, "event");
    if (to === "/matchmaking")
      return config?.matchmakingLobbyEnabled !== false && anyCanPlay(config, "matchmaking");
    return true;
  });
}
