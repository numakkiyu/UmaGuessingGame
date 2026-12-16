import { expect, test } from "vitest";
import { timedLyrics } from "./lyrics";

test("a skipped credit cannot borrow a translation from the next line", () => {
  const result = timedLyrics({
    songId: "1",
    lines: [
      { time: 0, text: "Credits", translation: "Verse" },
      { time: 3.25, text: "A" },
    ],
    raw: { tlyric: { lyric: "[00:03.250]Verse" } },
  });
  expect(result.map((line) => line.translation)).toEqual([undefined, "Verse"]);
});
