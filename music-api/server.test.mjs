import { test } from "node:test";
import assert from "node:assert/strict";
import { musicServer } from "./server.mjs";

async function setup(t, api, options) {
  const server = musicServer(api, options);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => server.close());
  return (path, init) => fetch("http://127.0.0.1:" + server.address().port + path, init);
}
test("only supported reads reach upstream", async (t) => {
  const get = await setup(t, {});
  for (const path of [
    "/lyric?id=x",
    "/song/detail?ids=1,,2",
    "/playlist/track/all?id=11&limit=1001",
    "/song/url/v1?id=1&level=other",
  ]) {
    assert.equal((await get(path)).status, 400);
  }
  assert.equal((await get("/login")).status, 404);
  assert.equal((await get("/health", { method: "POST" })).status, 405);
  assert.equal((await get("/health")).status, 200);
});
test("playlist strips private fields and upgrades artwork", async (t) => {
  const get = await setup(t, {
    playlist_track_all: async (args) => {
      assert.deepEqual(args, { id: "123", limit: 1000, offset: 0, timeout: 15000 });
      return {
        body: { code: 200, songs: [{ id: 1, private: true, al: { picUrl: "http://p3.music.126.net/test" } }] },
      };
    },
  });
  const res = await get("/playlist/track/all?id=123&cookie=x&proxy=test");
  assert.deepEqual(await res.json(), {
    code: 200,
    songs: [{ id: 1, al: { picUrl: "https://p3.music.126.net/test" } }],
  });
});
test("Plus batch and CDN policy", async (t) => {
  const batches = [];
  const get = await setup(t, {
    song_url: async ({ id, br }) => {
      batches.push([id.split(",").length, br]);
      return {
        body: {
          code: 200,
          data: [
            { id: 1, url: "http://m701.music.126.net/test" },
            { id: 2, url: "https://other.example/" },
            { id: 3, url: null },
          ],
        },
      };
    },
  });
  const res = await get("/song/url/v1?level=exhigh&id=" + Array(101).fill("1").join("%2C"));
  assert.deepEqual((await res.json()).data.slice(0, 3), [
    { id: 1, url: "https://m701.music.126.net/test" },
    { id: 2, url: null },
    { id: 3, url: null },
  ]);
  assert.deepEqual(batches, [
    [100, 320000],
    [1, 320000],
  ]);
});
test("upstream failure and timeout are distinct", async (t) => {
  const get = await setup(
    t,
    { lyric: async () => ({ body: { code: 403 } }), song_detail: () => new Promise(() => {}) },
    { timeout: 25 },
  );
  assert.equal((await get("/lyric?id=123")).status, 502);
  assert.equal((await get("/song/detail?ids=123")).status, 504);
});
