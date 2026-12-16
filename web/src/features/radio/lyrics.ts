import { parseStaticLyrics, type NMPv3PlusLyricsResult } from "netease-mini-player-v3-plus/core";

// Translations often skip credits and instrumental breaks. Do not pair them by row number.
export function timedLyrics(result: NMPv3PlusLyricsResult) {
  const raw = result.raw as { tlyric?: { lyric?: string } } | undefined;
  const translated = raw?.tlyric?.lyric;
  if (!translated) return result.lines;
  const byTime = new Map(parseStaticLyrics(translated).map((line) => [line.time, line.text]));
  return result.lines.map((line) => ({ ...line, translation: byTime.get(line.time) }));
}
