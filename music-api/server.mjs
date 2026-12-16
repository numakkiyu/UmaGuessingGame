import { createServer } from "node:http";
import { pathToFileURL } from "node:url";

const idPattern = /^[1-9]\d{0,14}$/;
const rates = new Map([
  ["standard", 128000],
  ["higher", 192000],
  ["exhigh", 320000],
]);

function cdn(value) {
  if (!URL.canParse(value)) return null;
  const url = new URL(value);
  if (
    !["http:", "https:"].includes(url.protocol) ||
    !url.hostname.endsWith(".music.126.net") ||
    url.username ||
    url.password ||
    url.port
  )
    return null;
  url.protocol = "https:";
  return url.href;
}

function songs(body) {
  return {
    code: 200,
    songs: body.songs.map(({ id, name, dt, ar, al }) => ({
      id,
      name,
      dt,
      ar: ar?.map(({ id, name }) => ({ id, name })),
      al: al && { id: al.id, name: al.name, picUrl: cdn(al.picUrl) },
    })),
  };
}

async function call(method, args, signal) {
  signal.throwIfAborted();
  const { body } = await method({ ...args, timeout: 15000 });
  if (body?.code !== 200) throw new Error("upstream");
  return body;
}

async function query(api, path, params, signal) {
  const id = params.get("id");
  const invalid = { code: 400, message: "Invalid parameter" };
  switch (path) {
    case "/health":
      return { code: 200, status: "ok" };
    case "/playlist/track/all": {
      const limit = Number(params.get("limit") ?? 1000);
      const offset = Number(params.get("offset") ?? 0);
      if (
        !idPattern.test(id) ||
        !Number.isInteger(limit) ||
        limit < 1 ||
        limit > 1000 ||
        !Number.isInteger(offset) ||
        offset < 0 ||
        offset > 100000
      )
        return invalid;
      return songs(await call(api.playlist_track_all, { id, limit, offset }, signal));
    }
    case "/song/detail": {
      const ids = params.get("ids") ?? "";
      const list = ids.split(",");
      if (list.length > 1000 || !list.every((s) => idPattern.test(s))) return invalid;
      return songs(await call(api.song_detail, { ids }, signal));
    }
    case "/lyric": {
      if (!idPattern.test(id)) return invalid;
      const { lrc, tlyric, nolyric } = await call(api.lyric, { id }, signal);
      return { code: 200, lrc: { lyric: lrc?.lyric ?? "" }, tlyric: { lyric: tlyric?.lyric ?? "" }, nolyric };
    }
    case "/song/url/v1": {
      const br = rates.get(params.get("level") ?? "standard");
      const ids = (id ?? "").split(",");
      if (!br || ids.length > 1000 || !ids.every((s) => idPattern.test(s))) return invalid;
      // Plus requests the entire playlist at once. Bound each upstream call.
      const data = [];
      for (let i = 0; i < ids.length; i += 100) {
        const batch = await call(api.song_url, { id: ids.slice(i, i + 100).join(","), br }, signal);
        for (const { id, url, code, br, type, time, freeTrialInfo } of batch.data) {
          data.push({ id, url: cdn(url), code, br, type, time, freeTrialInfo });
        }
      }
      return { code: 200, data };
    }
    default:
      return { code: 404, message: "Unknown endpoint" };
  }
}

export function musicServer(api, { timeout = 15000, origin = "*" } = {}) {
  let active = 0;
  return createServer({ maxHeaderSize: 32768 }, async (req, res) => {
    function send(body) {
      res.writeHead(body.code, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "Access-Control-Allow-Origin": origin,
        "X-Content-Type-Options": "nosniff",
      });
      res.end(JSON.stringify(body));
    }
    if (req.method !== "GET") return send({ code: 405, message: "GET required" });
    if (!req.url.startsWith("/") || req.url.startsWith("//") || !URL.canParse(req.url, "http://localhost"))
      return send({ code: 400 });
    const { pathname, searchParams } = new URL(req.url, "http://localhost");
    if (active >= 12 && pathname !== "/health") return send({ code: 503, message: "Busy" });
    const controller = new AbortController();
    active++;
    const work = query(api, pathname, searchParams, controller.signal).finally(() => {
      active--;
    });
    const timer = setTimeout(() => controller.abort(), timeout);
    try {
      const response = await Promise.race([
        work,
        new Promise((_, reject) =>
          controller.signal.addEventListener("abort", () => reject(new Error("timeout"))),
        ),
      ]);
      send(response);
    } catch {
      send({ code: controller.signal.aborted ? 504 : 502, message: "Music service unavailable" });
    } finally {
      clearTimeout(timer);
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { default: api } = await import("@mf-creations/neteasecloudmusicapi");
  const host = process.env.HOST || "127.0.0.1";
  const port = Number(process.env.PORT || 18300);
  musicServer(api, { origin: process.env.MUSIC_ALLOW_ORIGIN || "*" }).listen(port, host, () => {
    console.log(`Music API listening on http://${host}:${port}`);
  });
}
