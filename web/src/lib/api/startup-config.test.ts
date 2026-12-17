import { afterEach, expect, it, vi } from "vitest";
import { api } from "./index";

afterEach(() => {
  delete window.__UMA_START_CONFIG__;
  vi.unstubAllGlobals();
});

it("首个配置请求复用大厅启动响应，刷新时重新请求", async () => {
  const response = (version: string) => Response.json({ buildVersion: version });
  const network = vi.fn(async () => response("refresh"));
  vi.stubGlobal("fetch", network);
  window.__UMA_START_CONFIG__ = {
    controller: new AbortController(),
    response: Promise.resolve(response("boot")),
    expiry: window.setTimeout(() => {}, 15000),
  };
  expect((await api.getPublicConfig()).data?.buildVersion).toBe("boot");
  expect(network).not.toHaveBeenCalled();
  expect((await api.getPublicConfig()).data?.buildVersion).toBe("refresh");
  expect(network).toHaveBeenCalledOnce();
});

it("取消等待时中断预先发出的请求，失败响应只使用一次", async () => {
  const controller = new AbortController();
  const signal = new AbortController();
  window.__UMA_START_CONFIG__ = {
    controller,
    response: new Promise((_, reject) => {
      controller.signal.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
    }),
    expiry: window.setTimeout(() => {}, 15000),
  };
  const request = api.getPublicConfig(signal.signal);
  signal.abort();
  await expect(request).rejects.toThrow();
  expect(controller.signal.aborted).toBe(true);
  expect(window.__UMA_START_CONFIG__).toBeUndefined();
});
