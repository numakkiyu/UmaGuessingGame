import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useBoardMotion } from "./use-board-motion";

function Board({ order }: { order: string }) {
  const body = useBoardMotion(order);
  return (
    <table>
      <tbody ref={body}>
        {[...order].map((id) => (
          <tr key={id}>
            <td>{id}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function mockBoard() {
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  const cancel = vi.fn();
  const animate = vi.fn(() => ({ cancel }));
  Object.defineProperty(HTMLTableSectionElement.prototype, "animate", { configurable: true, value: animate });
  Object.defineProperties(HTMLTableRowElement.prototype, {
    animate: { configurable: true, value: animate },
    offsetTop: {
      configurable: true,
      get(this: HTMLTableRowElement) {
        return this.sectionRowIndex * 40;
      },
    },
  });
  return { cancel, animate };
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(HTMLTableSectionElement.prototype, "animate");
  Reflect.deleteProperty(HTMLTableRowElement.prototype, "animate");
  Reflect.deleteProperty(HTMLTableRowElement.prototype, "offsetTop");
  delete document.documentElement.dataset.motion;
});

it("连续排序只移动换位的行，并取消上一轮未结束的动画", () => {
  const { animate, cancel } = mockBoard();
  const { rerender } = render(<Board order="abc" />);
  expect(animate).not.toHaveBeenCalled();
  rerender(<Board order="bac" />);
  expect(animate).toHaveBeenCalledTimes(2);
  expect(animate).toHaveBeenCalledWith(
    [{ transform: "translateY(40px)" }, { transform: "translateY(0)" }],
    expect.anything(),
  );
  rerender(<Board order="abc" />);
  expect(cancel).toHaveBeenCalledTimes(2);
  expect(animate).toHaveBeenCalledTimes(4);
});

it("减少动画时仍更新排序", () => {
  const { animate } = mockBoard();
  document.documentElement.dataset.motion = "reduced";
  const { rerender, container } = render(<Board order="ab" />);
  rerender(<Board order="ba" />);
  expect(container.textContent).toBe("ba");
  expect(animate).not.toHaveBeenCalled();
});
