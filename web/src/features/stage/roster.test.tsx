import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { Roster } from "./roster";
import catalog from "../concentration/catalog.json";
import bounds from "./bounds.json";
import "./words";

it("provides a portrait offset for every available character", () => {
  expect(Object.keys(bounds).sort()).toEqual(catalog.characters.map((person) => person.id).sort());
  for (const offset of Object.values(bounds)) {
    expect(offset).toBeGreaterThanOrEqual(0);
    expect(offset).toBeLessThan(180);
  }
});

it("searches across locales and selects the original index in the unfiltered roster", async () => {
  const choose = vi.fn();
  const index = catalog.characters.findIndex((person) => person.id === "1091");
  render(<Roster index={index} choose={choose} />);
  fireEvent.click(screen.getByRole("button"));
  const modal = within(await screen.findByRole("dialog"));
  expect(modal.getByRole("button", { pressed: true }).textContent).toContain("强击");
  const input = modal.getByRole("searchbox");
  for (const value of ["スペシャルウィーク", "特別週", "ＳＰＥＣＩＡＬ week"]) {
    fireEvent.change(input, { target: { value } });
    expect(modal.getByRole("button", { pressed: false }).textContent).toContain("特别周");
  }
  fireEvent.click(modal.getByRole("button", { pressed: false }));
  expect(choose).toHaveBeenCalledWith(catalog.characters.findIndex((person) => person.id === "1001"));
});
