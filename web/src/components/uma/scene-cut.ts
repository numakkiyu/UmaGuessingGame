// Portrait artwork is independently composed. Don't crop the two outside runners out of a wide still.
const frames = {
  sprint: ["rttt", "anime-4"],
  duel: ["movie-new-scene", "anime-5"],
  team: ["season2", "anime-2-fixed"],
  performance: ["season3", "game-live-2"],
  training: ["season1", "anime-1"],
  school: ["cinderella-school", "anime-6"],
  dusk: ["stage/track", "game-7"],
  garden: ["stage/academy", "game-6"],
  encore: ["scenes/event-stage", "game-live-1"],
  sunset: ["season2", "anime-7"],
} as const;

export function shotFor(path: string) {
  const [, area, mode] = path.split("/");
  if (!area) return "garden";
  if (area === "friends" || area === "join" || mode === "relay") return "team";
  if (area === "party" || area === "events" || mode === "creative") return "performance";
  if (area === "matchmaking" || mode === "strategy-race") return "duel";
  if (area === "rooms" || area === "practice") return "training";
  if (area === "sources" || mode === "shadow" || mode === "pedigree") return "dusk";
  if (mode === "audio" || mode === "memory") return "encore";
  if (mode === "cards" || mode === "sort" || area === "help") return "school";
  if (mode === "daily" || mode === "co-race-path") return "sunset";
  return "sprint";
}

export function artworkFor(path: string, portrait: boolean) {
  return stillFor(shotFor(path), portrait);
}

export function stillFor(shot: keyof typeof frames, portrait: boolean) {
  const [wide, tall] = frames[shot];
  if (portrait) return "/assets/ui/transition/story-" + tall + ".webp";
  if (wide.includes("/")) return "/assets/ui/" + wide + (wide.startsWith("stage/") ? ".webp" : ".jpg");
  return "/assets/ui/matchmaking/" + wide + ".webp";
}

// The front is tilted by the same amount throughout, including during a resize.
export function sweep(progress: number, opening: boolean) {
  const travel = -1 + 134 * progress;
  const left = opening ? travel : -1;
  const right = opening ? 133 : travel;
  return `polygon(${left}% 0,${right}% 0,${right - 32}% 100%,${left - 32}% 100%)`;
}
