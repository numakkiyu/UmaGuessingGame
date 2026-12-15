import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { Fullscreen } from "./fullscreen";

function mockProperty(object: object, key: string, value: unknown) {
  const previous = Object.getOwnPropertyDescriptor(object, key);
  Object.defineProperty(object, key, { configurable: true, value });
  return () => {
    if (previous) Object.defineProperty(object, key, previous);
    else Reflect.deleteProperty(object, key);
  };
}

const restore: Array<() => void> = [];
afterEach(() => {
  cleanup();
  while (restore.length) restore.pop()!();
});

it("浏览器不支持全屏时隐藏入口", () => {
  restore.push(mockProperty(document, "fullscreenEnabled", false));
  render(<Fullscreen />);
  expect(screen.queryByRole("button")).toBeNull();
});

it("跟随浏览器的全屏事件更新操作，支持系统退出全屏", () => {
  const enter = vi.fn(),
    exit = vi.fn();
  restore.push(
    mockProperty(document, "fullscreenEnabled", true),
    mockProperty(document.documentElement, "requestFullscreen", enter),
    mockProperty(document, "exitFullscreen", exit),
  );
  const change = (element: Element | null) => {
    restore.push(mockProperty(document, "fullscreenElement", element));
    act(() => {
      document.dispatchEvent(new Event("fullscreenchange"));
    });
  };
  render(<Fullscreen />);
  fireEvent.click(screen.getByRole("button", { name: "全屏显示" }));
  expect(enter).toHaveBeenCalledOnce();
  change(document.documentElement);
  fireEvent.click(screen.getByRole("button", { name: "退出全屏" }));
  expect(exit).toHaveBeenCalledOnce();
  change(null);
  expect(screen.getByRole("button", { name: "全屏显示" })).toBeTruthy();
});

it("全屏请求被拒绝时允许重试", async () => {
  restore.push(
    mockProperty(document, "fullscreenEnabled", true),
    mockProperty(document.documentElement, "requestFullscreen", vi.fn().mockRejectedValue(new Error())),
  );
  render(<Fullscreen />);
  fireEvent.click(screen.getByRole("button"));
  expect(await screen.findByRole("alert")).toBeTruthy();
  expect(screen.getByRole("button", { name: "全屏显示" })).toBeTruthy();
});
