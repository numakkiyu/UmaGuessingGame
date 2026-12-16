# 学园电台与 NMPv3 音乐接口

学园电台使用 [NMPv3 Plus 3.0.3](https://github.com/numakkiyu/NeteaseMiniPlayer_v3) 的音源和歌词适配器，默认歌单为 `14273792576`，首次打开电台时加载，点播放后才开始出声

大厅和对局共用一个播放器，收起面板、切换页面时继续播放，进入听音题时暂停。选曲页可输入单曲或歌单 ID、粘贴 music.163.com 标准链接，或从设备选择音频文件。文件只在当前页面播放，刷新后清空

## 在仓库根目录启动

独立服务固定依赖维护中的 [MFC-Creations/NeteaseCloudMusicApi](https://github.com/MFC-Creations/NeteaseCloudMusicApi) 的 [4.42.1 发布包](https://www.npmjs.com/package/@mf-creations/neteasecloudmusicapi/v/4.42.1)，使用 Node.js 22 以上版本和 pnpm 10

```sh
pnpm --dir music-api install --frozen-lockfile --ignore-scripts
pnpm --dir music-api test
pnpm --dir music-api start
```

另开终端，在原有的游戏服务启动命令前设置环境变量

```sh
export UMA_MUSIC_API=http://127.0.0.1:18300
go run ./cmd/server
```

游戏通过同源 `/api/music` 访问服务，Vite 沿用已有的 `/api` 代理。游戏服务未配置该变量时，音乐接口返回 503，仍可在选曲页播放音频文件或内置曲目

## 复用到 NMPv3

本机调试用 `http://127.0.0.1:18300`，与游戏同域的页面可直接用 `/api/music`。发布前把回环地址换成实际的 HTTPS 服务地址，回环地址只会指向每位听众自己的设备

```html
<nmp-player playlist-id="14273792576" api-base-url="http://127.0.0.1:18300"></nmp-player>
```

```ts
import {
  createNMPv3PlusRuntime, createNeteaseSourceAdapter, createNeteaseLyricsAdapter
} from "netease-mini-player-v3-plus/core"

const baseUrl = "http://127.0.0.1:18300"
const player = createNMPv3PlusRuntime({
  sourceAdapters: [createNeteaseSourceAdapter({ baseUrl, level: "standard" })],
  lyricsAdapters: [createNeteaseLyricsAdapter({ baseUrl })]
})
await player.start()
const playlist = await player.loadPlaylist({ source: "netease", id: "14273792576" })
```

## 接口范围

| GET 请求示例 | 响应 |
| --- | --- |
| `/health` | 服务存活状态，上游可用性需另测歌曲接口 |
| `/playlist/track/all?id=14273792576&limit=1000&offset=0` | songs 数组，每页至多 1000 首 |
| `/song/detail?ids=524148964,554244296` | songs 数组，含艺人、时长和封面 |
| `/song/url/v1?id=524148964&level=standard` | data 数组，保留上游的空地址与试听信息 |
| `/lyric?id=524148964` | lrc 和 tlyric |

取流兼容层使用上游 `song_url`，`standard`、`higher` 和 `exhigh` 分别请求 128、192 和 320 kbps。实际音质、试听限制、地区可用性和地址有效期由网易云决定。多首 ID 用逗号分隔，最多 1000 首，每批 100 首。封面和音频直接从网易云 HTTPS CDN 加载

仅开放以上只读路由，游戏代理只转发音乐查询字段。参数错误返回 400，上游异常返回 502，服务忙返回 503，请求超过 15 秒返回 504。服务默认绑定 `127.0.0.1:18300`，可用 `HOST` 和 `PORT` 调整，跨域 GET 默认允许任意来源且不带凭据。可用 `MUSIC_ALLOW_ORIGIN` 指定一个允许读取的站点来源

## 容器部署

```sh
docker build -t uma-music ./music-api
docker run -d --name uma-music --restart unless-stopped -p 127.0.0.1:18300:18300 uma-music
curl -fsS http://127.0.0.1:18300/health
```

游戏也在容器内运行时，让两个容器加入同一自定义网络，设置 `UMA_MUSIC_API=http://uma-music:18300`。对外部署可通过游戏同源路径或 HTTPS 反向代理提供服务，按访问量配置限流，长歌单需允许较长的请求行

## 素材

- NMPv3 的 Apache 2.0 许可和署名保存在 [web/public/licenses/nmpv3](../web/public/licenses/nmpv3)
- 内置曲目为 Juhani Junkala 的 [Chiptune Adventures · Stage 1](https://opengameart.org/content/4-chiptunes-adventure)，CC0，转为 WebM / Opus
