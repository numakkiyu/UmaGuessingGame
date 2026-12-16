import { useLayoutEffect, useRef } from "react";

/** Measure stable rows only when the draft changes. Finish outstanding moves
 * from their current visual positions, including rapid keyboard repeats. */
export function useBoardMotion(order: string) {
  const body = useRef<HTMLTableSectionElement>(null);
  const previous = useRef(new Map<HTMLTableRowElement, number>());
  const moving = useRef(new Map<HTMLTableRowElement, Animation>());
  useLayoutEffect(() => {
    const table = body.current;
    if (!table || typeof table.animate !== "function" || typeof matchMedia !== "function") return;
    const rows = Array.from(table.rows);
    const before = previous.current;
    const after = new Map(rows.map((row) => [row, row.offsetTop]));
    previous.current = after;
    const active = moving.current;
    const reduced =
      document.documentElement.dataset.motion === "reduced" ||
      matchMedia("(prefers-reduced-motion: reduce)").matches;
    const offsets = rows.map((row) => {
      const prior = before.get(row);
      if (prior === undefined || reduced) return 0;
      const transform = active.has(row) ? getComputedStyle(row).transform : "none";
      const current = transform && transform !== "none" ? new DOMMatrixReadOnly(transform).m42 : 0;
      return prior - after.get(row)! + current;
    });
    active.forEach((animation) => animation.cancel());
    active.clear();
    rows.forEach((row, index) => {
      const distance = offsets[index];
      if (!distance) return;
      const animation = row.animate(
        [{ transform: "translateY(" + distance + "px)" }, { transform: "translateY(0)" }],
        { duration: 320, easing: "cubic-bezier(.2,.79,.22,1)" },
      );
      active.set(row, animation);
      animation.onfinish = () => {
        if (active.get(row) === animation) active.delete(row);
      };
    });
  }, [order]);
  return body;
}
