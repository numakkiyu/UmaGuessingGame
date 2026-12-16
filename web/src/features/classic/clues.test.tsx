import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { EmptyClues } from "./guess-card";

afterEach(cleanup);
it("首猜前九个字段各显示一个占位符", () => {
  const { container, getByText } = render(<EmptyClues message="先猜一位" />);
  const fields = Array.from(container.querySelectorAll(".clue-preview span"));
  expect(new Set(fields.map((field) => field.textContent)).size).toBe(9);
  expect(fields.every((field) => field.querySelector("b[aria-hidden=true]")?.textContent === "?")).toBe(true);
  expect(getByText("先猜一位")).toBeTruthy();
});
