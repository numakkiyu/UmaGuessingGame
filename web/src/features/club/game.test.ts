import { expect, it } from "vitest";
import { dayAt, dailyAnswer, restore, score } from "./game";
import type { PracticeCharacter } from "@/lib/domain/classic-practice";
import races from "./races.json";

it("rolls over at midnight UTC+8", () => {
  const midnight = Date.parse("2026-12-13T16:00:00Z");
  expect(dayAt(midnight - 1)).toBe("2026-12-13");
  expect(dayAt(midnight)).toBe("2026-12-14");
});
it("ignores ordering and locale when picking a daily answer", () => {
  const pool = ["2", "3", "1"].map((characterId) => ({ characterId }) as PracticeCharacter);
  expect(dailyAnswer("2026-12-13", pool)).toBe(dailyAnswer("2026-12-13", [...pool].reverse()));
});
it("resumes only valid guesses for today's answer", () => {
  const ids = new Set(["1", "2", "3"]);
  const read = (guesses: string[], day = "today", answer = "2") =>
    restore(JSON.stringify({ day, answer, guesses }), "today", "2", ids);
  expect(read(["1", "2"])).toEqual(["1", "2"]);
  expect(read(["1"], "yesterday")).toEqual([]);
  expect(read(["1"], "today", "3")).toEqual([]);
  for (const row of [["1", "1"], ["4"], ["2", "3"]]) expect(read(row)).toEqual([]);
  expect(restore("{", "today", "2", ids)).toEqual([]);
});
it("keeps names and guesses out of shared results", () => {
  const result = score("Daily", "2026-12-13", [
    {
      characterId: "1091",
      displayName: "Vivlos",
      attempt: 1,
      correct: true,
      avatarPath: null,
      avatarRemoteUrl: null,
      cells: [{ field: "g1", value: "1-2", status: "correct" }],
    },
  ]);
  expect(result).toBe("Daily 2026-12-13 1/8\n🟩");
});
it("lists both of Vivlos's victories", () => {
  expect(races["1091"].wins).toEqual(["2016秋华赏", "2017迪拜草地大赛"]);
});
