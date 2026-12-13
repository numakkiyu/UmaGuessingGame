import type { PracticeCharacter } from "@/lib/domain/classic-practice";
import type { NormalizedGuessRow } from "@/lib/api/classic";

export const limit = 8;
export const dailyKey = "uma:daily:v1";
export const dayAt = (time: number) => new Date(time + 8 * 3600000).toISOString().slice(0, 10);

// Stable across locales and different ordering of the same question pack.
export function dailyAnswer(day: string, pool: PracticeCharacter[]) {
  const sorted = [...pool].sort((a, b) =>
    a.characterId < b.characterId ? -1 : a.characterId > b.characterId ? 1 : 0,
  );
  let hash = 2166136261;
  for (const char of day) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return sorted[(hash >>> 0) % sorted.length]!;
}

export function restore(raw: string | null, day: string, answer: string, ids: Set<string>): string[] {
  try {
    const save = JSON.parse(raw ?? "null");
    if (save?.day !== day || save.answer !== answer || !Array.isArray(save.guesses)) return [];
    const guesses: string[] = save.guesses;
    if (
      guesses.length > limit ||
      new Set(guesses).size !== guesses.length ||
      guesses.slice(0, -1).includes(answer) ||
      guesses.some((id) => !ids.has(id))
    )
      return [];
    return guesses;
  } catch {
    return [];
  }
}
export function score(title: string, day: string, rows: NormalizedGuessRow[]) {
  const marks = { correct: "🟩", near: "🟨", wrong: "⬜", unknown: "▫️" };
  return [
    title + " " + day + " " + (rows.at(-1)?.correct ? rows.length : "X") + "/" + limit,
    ...rows.map((row) => row.cells.map((c) => marks[c.status]).join("")),
  ].join("\n");
}
