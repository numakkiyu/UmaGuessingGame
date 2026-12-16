<p align="center"><a href="README.md">简体中文</a> · <a href="README.zh-Hant.md">繁體中文</a> · <a href="README.ja.md">日本語</a></p>

<p align="center"><img src="docs/public/media/party-logo.webp" alt="馬娘猜猜樂" width="104" height="104"></p>

<h1 align="center">馬娘猜猜樂</h1>
<p align="center"><strong>你有多了解《賽馬娘》？</strong><br>UmaGuessingGame</p>

<p align="center">
<a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-7753a3?style=flat-square" alt="MIT"></a>
<a href="docs/zh-Hant/玩法与规则.md"><img src="https://img.shields.io/badge/Modes-14%20active-609570?style=flat-square" alt="14 active modes"></a>
<img src="https://img.shields.io/badge/Languages-zh--Hans%20%2F%20zh--Hant%20%2F%20ja-5583a1?style=flat-square" alt="简体中文 / 繁體中文 / 日本語">
<a href="docs/zh-Hant/快速开始.md"><img src="https://img.shields.io/badge/PC%20%26%20Mobile-Responsive-bb7a61?style=flat-square" alt="PC and mobile"></a>
</p>

<p align="center"><a href="docs/zh-Hant/大厅指南.md"><img src="docs/public/media/lobby-zh-Hant.webp" alt="大廳指南" width="1200"></a></p>

<p align="center">先猜一位賽馬娘，沿著九條提示找出答案。想和朋友一起玩，建好房間把分享碼傳給對方</p>

<p align="center"><strong>實機示範</strong>　<a href="docs/public/media/reels/lobby.mp4">大廳</a> · <a href="docs/public/media/reels/mobile.mp4">手機</a> · <a href="docs/public/media/reels/classic.mp4">經典猜角色</a> · <a href="docs/public/media/reels/matchmaking.mp4">隨機配對</a> · <a href="docs/public/media/reels/event.mp4">派對模式</a> · <a href="docs/public/media/reels/radio.mp4">學園電台</a></p>

<p align="center"><a href="#play"><strong>玩法圖鑑</strong></a> · <a href="#start"><strong>執行遊戲</strong></a> · <a href="#docs"><strong>文件導覽</strong></a> · <a href="#contribute"><strong>參與貢獻</strong></a> · <a href="https://numakkiyu.github.io/UmaGuessingGame/zh-Hant/"><strong>文件網站</strong></a></p>

## 照自己的步調，也能和大家一起

<table>
<tr><td width="50%" valign="top"><h3>單人挑戰</h3><p>備妥資料即可開始，支援的玩法能儲存紀錄，隨時接著玩</p></td><td width="50%" valign="top"><h3>好友遊玩</h3><p>建立房間、分享代碼，和約好的朋友一起玩</p></td></tr>
<tr><td width="50%" valign="top"><h3>隨機配對</h3><p>選擇賽制排隊，全員確認後自動開始</p></td><td width="50%" valign="top"><h3>派對模式</h3><p>主持人安排隊伍與回合，大螢幕分享同樂賽進度</p></td></tr>
</table>

### 大廳指南

[大廳指南](docs/zh-Hant/大厅指南.md) · [學園電台](docs/zh-Hant/学园电台.md) · [音樂服務部署](music-api/README.md)

點角色名字開啟清單，點立繪查看賽績。點右上角的耳機開啟電台，進入聽音題時音樂會自動暫停

<p align="center"><a href="docs/zh-Hant/大厅指南.md"><img src="docs/public/media/play/cards-zh-Hant-desktop.webp" width="48%" alt="角色資料卡"></a> <a href="docs/zh-Hant/学园电台.md"><img src="docs/public/media/play/radio-zh-Hant-desktop.webp" width="48%" alt="學園電台"></a></p>

<a id="play"></a>

## 玩法圖鑑

[賽馬娘濃度測試](docs/zh-Hant/玩法与规则.md#賽馬娘濃度測試)看全身立繪辨認角色，每局隨機 20 位，填寫名字與角色資料，交卷後查看評級與逐題答案

目前題庫開放 14 項，「假檔案發表會」仍在核對事實題。站點可分別設定玩法與遊玩方式

### 角色知識

<table>
<tr>
<td width="50%" valign="top">
<a href="docs/zh-Hant/play/classic.md"><img src="docs/public/media/play/classic-zh-Hant-thumb.webp" alt="經典猜角色" width="480"></a>
<h4><a href="docs/zh-Hant/play/classic.md">經典猜角色</a></h4>
<p>從熟悉的賽馬娘猜起，用九項提示找到她</p>
<p><a href="docs/zh-Hant/play/classic.md">圖文玩法 ↗</a> · <a href="docs/public/media/reels/classic.mp4">看示範</a></p>
</td>
<td width="50%" valign="top">
<a href="docs/zh-Hant/play/aptitude-grid.md"><img src="docs/public/media/play/aptitude-grid-zh-Hant-thumb.webp" alt="適性交叉占格" width="480"></a>
<h4><a href="docs/zh-Hant/play/aptitude-grid.md">適性交叉占格</a></h4>
<p>挑選同時符合行、列兩項適性的賽馬娘，填滿九格棋盤。每位只能上場一次，確認後不能換人</p>
<p><a href="docs/zh-Hant/play/aptitude-grid.md">圖文玩法 ↗</a> · <a href="docs/public/media/reels/aptitude-grid.mp4">看示範</a></p>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<a href="docs/zh-Hant/play/sort.md"><img src="docs/public/media/play/sort-zh-Hant-thumb.webp" alt="檔案排序" width="480"></a>
<h4><a href="docs/zh-Hant/play/sort.md">檔案排序</a></h4>
<p>身高、生日與角色小知識，你能排對順序嗎</p>
<p><a href="docs/zh-Hant/play/sort.md">圖文玩法 ↗</a> · <a href="docs/public/media/reels/sort.mp4">看示範</a></p>
</td>
<td width="50%" valign="top">
<a href="docs/zh-Hant/play/pedigree.md"><img src="docs/public/media/play/pedigree-zh-Hant-thumb.webp" alt="原型血統拼圖" width="480"></a>
<h4><a href="docs/zh-Hant/play/pedigree.md">原型血統拼圖</a></h4>
<p>角色的原型馬，有著怎樣的血統？沿父系與母系找線索，將父母和祖父母放回對應的位置</p>
<p><a href="docs/zh-Hant/play/pedigree.md">圖文玩法 ↗</a> · <a href="docs/public/media/reels/pedigree.mp4">看示範</a></p>
</td>
</tr>
</table>

### 觀察與記憶

<table>
<tr>
<td width="50%" valign="top">
<a href="docs/zh-Hant/play/memory.md"><img src="docs/public/media/play/memory-zh-Hant-thumb.webp" alt="學園記憶翻牌" width="480"></a>
<h4><a href="docs/zh-Hant/play/memory.md">學園記憶翻牌</a></h4>
<p>翻牌前先看 8 秒，記住頭像的位置。每次翻兩張，最多用 20 次嘗試找齊八對</p>
<p><a href="docs/zh-Hant/play/memory.md">圖文玩法 ↗</a> · <a href="docs/public/media/reels/memory.mp4">看示範</a></p>
</td>
<td width="50%" valign="top">
<a href="docs/zh-Hant/play/audio.md"><img src="docs/public/media/play/audio-zh-Hant-thumb.webp" alt="聽音辨角色" width="480"></a>
<h4><a href="docs/zh-Hant/play/audio.md">聽音辨角色</a></h4>
<p>熟悉的聲音響起，你能認出是誰嗎？每段最多聽兩次，聽出她就配好對。配錯不額外扣分</p>
<p><a href="docs/zh-Hant/play/audio.md">圖文玩法 ↗</a> · <a href="docs/public/media/reels/audio.mp4">看示範</a></p>
</td>
</tr>
</table>

### 歷史與關聯

<table>
<tr>
<td width="50%" valign="top">
<a href="docs/zh-Hant/play/race-rebuild.md"><img src="docs/public/media/play/race-rebuild-zh-Hant-thumb.webp" alt="歷史賽況重現" width="480"></a>
<h4><a href="docs/zh-Hant/play/race-rebuild.md">歷史賽況重現</a></h4>
<p>重溫那場比賽，把這次出題的參賽者依史實完賽順序排好。並列完賽時，也記得標出來</p>
<p><a href="docs/zh-Hant/play/race-rebuild.md">圖文玩法 ↗</a> · <a href="docs/public/media/reels/race-rebuild.mp4">看示範</a></p>
</td>
<td width="50%" valign="top">
<a href="docs/zh-Hant/play/co-race-path.md"><img src="docs/public/media/play/co-race-path-zh-Hant-thumb.webp" alt="同場之路" width="480"></a>
<h4><a href="docs/zh-Hant/play/co-race-path.md">同場之路</a></h4>
<p>循著原型馬同場出賽的紀錄，從一位賽馬娘連到另一位。路線越短，得分越高</p>
<p><a href="docs/zh-Hant/play/co-race-path.md">圖文玩法 ↗</a> · <a href="docs/public/media/reels/co-race-path.mp4">看示範</a></p>
</td>
</tr>
</table>

### 編隊與策略

<table>
<tr>
<td width="50%" valign="top">
<a href="docs/zh-Hant/play/draft.md"><img src="docs/public/media/play/draft-zh-Hant-thumb.webp" alt="公開編隊" width="480"></a>
<h4><a href="docs/zh-Hant/play/draft.md">公開編隊</a></h4>
<p>預算只有這麼多，四項任務各派誰上場？查看費用與適性，選出四位不同的賽馬娘</p>
<p><a href="docs/zh-Hant/play/draft.md">圖文玩法 ↗</a> · <a href="docs/public/media/reels/draft.mp4">看示範</a></p>
</td>
<td width="50%" valign="top">
<a href="docs/zh-Hant/play/strategy-race.md"><img src="docs/public/media/play/strategy-race-zh-Hant-thumb.webp" alt="回合制策略賽道" width="480"></a>
<h4><a href="docs/zh-Hant/play/strategy-race.md">回合制策略賽道</a></h4>
<p>衝刺的時機到了嗎？分配好八回合的體力，每回合一起揭曉行動，最後位置最前的隊伍獲勝</p>
<p><a href="docs/zh-Hant/play/strategy-race.md">圖文玩法 ↗</a> · <a href="docs/public/media/reels/strategy-race.mp4">看示範</a></p>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<a href="docs/zh-Hant/play/trade.md"><img src="docs/public/media/play/trade-zh-Hant-thumb.webp" alt="檔案交易" width="480"></a>
<h4><a href="docs/zh-Hant/play/trade.md">檔案交易</a></h4>
<p>你想湊齊的牌，也許正好是別人願意交換的。手牌公開、任務保密，三輪協商後看看誰完成了秘密目標</p>
<p><a href="docs/zh-Hant/play/trade.md">圖文玩法 ↗</a> · <a href="docs/public/media/reels/trade.mp4">看示範</a></p>
</td><td width="50%"></td>
</tr>
</table>

### 聚會與合作

<table>
<tr>
<td width="50%" valign="top">
<a href="docs/zh-Hant/play/clue-puzzle.md"><img src="docs/public/media/play/clue-puzzle-zh-Hant-thumb.webp" alt="團隊情報拼圖" width="480"></a>
<h4><a href="docs/zh-Hant/play/clue-puzzle.md">團隊情報拼圖</a></h4>
<p>隊友的線索和你手上的對得上嗎？把情報告訴大家，一起排好檔案卡</p>
<p><a href="docs/zh-Hant/play/clue-puzzle.md">圖文玩法 ↗</a> · <a href="docs/public/media/reels/clue-puzzle.mp4">看示範</a></p>
</td>
<td width="50%" valign="top">
<a href="docs/zh-Hant/play/rapport.md"><img src="docs/public/media/play/rapport-zh-Hant-thumb.webp" alt="默契問答" width="480"></a>
<h4><a href="docs/zh-Hant/play/rapport.md">默契問答</a></h4>
<p>一起聊了這麼久，隊友的心思你猜得中嗎？輪流選喜好，鎖定後一起揭曉答案</p>
<p><a href="docs/zh-Hant/play/rapport.md">圖文玩法 ↗</a> · <a href="docs/public/media/reels/rapport.mp4">看示範</a></p>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<a href="docs/zh-Hant/play/creative.md"><img src="docs/public/media/play/creative-zh-Hant-thumb.webp" alt="創意企劃" width="480"></a>
<h4><a href="docs/zh-Hant/play/creative.md">創意企劃</a></h4>
<p>課間企劃會開始囉！抽到角色、場景和限制後，用 80 字寫個點子，匿名展示給大家。參賽者票與觀眾票合計選出創意獎</p>
<p><a href="docs/zh-Hant/play/creative.md">圖文玩法 ↗</a> · <a href="docs/public/media/reels/creative.mp4">看示範</a></p>
</td>
<td width="50%" valign="top">
<a href="docs/zh-Hant/play/bluff.md"><img src="docs/public/media/play/bluff-zh-Hant-thumb.webp" alt="假檔案發表會" width="480"></a>
<h4><a href="docs/zh-Hant/play/bluff.md">假檔案發表會</a> · 題庫核對中</h4>
<p>這條檔案少了一個答案，誰編得最像真的？把你的假答案混進去，再從所有選項中找出真相</p>
<p><a href="docs/zh-Hant/play/bluff.md">圖文玩法 ↗</a> · <a href="docs/public/media/reels/bluff.mp4">看示範</a></p>
</td>
</tr>
</table>

<details>
<summary>手機畫面</summary>

<p align="center"><img src="docs/public/media/play/classic-zh-Hant-mobile.webp" alt="經典猜角色" width="260"> <img src="docs/public/media/play/memory-zh-Hant-mobile.webp" alt="學園記憶翻牌" width="260"></p>

</details>

<a id="start"></a>

## 把遊戲執行起來

需要 Go 1.26.11、Node.js 24、pnpm 10.33.0 與 GNU Make，請在專案根目錄執行

```bash
make web-install
make web-build
make embed-spa
make embed-spa-check
make content-compile
make content-verify
make dev
```

啟動後開啟 [http://localhost:8080](http://localhost:8080)，手機連線、容器與環境設定請見 [快速開始](docs/zh-Hant/快速开始.md)

## 為訓練員準備的細節

| 功能 | 說明 |
| --- | --- |
| 一份個人設定 | 全站共用暱稱與頭像，六位房內編號區分同名玩家 |
| 三種語言 | 簡體中文、繁體中文、日文，名稱與提示依地區習慣調整 |
| 桌面與手機 | 寬螢幕用表格與分欄，窄螢幕用卡片與單欄，作答內容與規則相同 |
| 進度與重連 | 支援的單人玩法可匯入、匯出與續玩，連線恢復後讀取確認紀錄 |
| 依需求設定 | 玩法、容量、配對大廳與 Cloudflare Turnstile 可分別設定 |
| 語音格式 | **40 kbps VBR、Opus / WebM** |

<a id="docs"></a>

## 接著了解

**部署站點** — [快速開始](docs/zh-Hant/快速开始.md) · [Linux](docs/zh-Hant/Linux部署指南.md) · [macOS](docs/zh-Hant/macOS部署指南.md) · [Windows](docs/zh-Hant/Windows部署指南.md)

**設定與維護** — [設定參考](docs/zh-Hant/配置参考.md) · [維護與更新](docs/zh-Hant/维护与更新指南.md) · [實驗性帳號登入](docs/zh-Hant/账户登录与游玩准入.md)

**開發與介面** — [架構與模組](docs/zh-Hant/技术架构说明.md) · [API与实时通信](docs/zh-Hant/API与实时通信.md) · [題庫編譯](docs/zh-Hant/内容编译.md)

**介面與資料** — [介面與互動](docs/zh-Hant/界面与交互规范.md) · [資料來源與授權](docs/zh-Hant/第三方依赖与资料来源.md)

<details>
<summary>專案結構與資料流程</summary>

React 頁面處理互動與單人挑戰，Go 服務管理連線出題、作答與判定，SQLite 儲存房間與結果。題庫獨立編譯，站點可選擇開放項目

![專案結構與資料流程](docs/public/media/architecture-zh-Hant.svg)

| 目錄 | 用途 |
| --- | --- |
| `web/` | React · TypeScript · Vite |
| `internal/` | Go · SQLite · SSE / WebSocket |
| `cmd/` | 啟動、備份與題庫編譯 |
| `data/` | 資料、來源與修訂紀錄 |
| `api/` | OpenAPI |
| `docs/` | VitePress |

第三方帳號登入是預設關閉的實驗性功能，支援 OAuth 2.0／OIDC。特雷森挑戰賽與訓練員挑戰榜目前為介面框架，後端尚未接入

</details>

<a id="contribute"></a>

## 參與與回饋

歡迎回報遊玩問題、修正角色資料與譯名，或改善互動。資料更正請附上條目與來源，安全問題請私下回報

[貢獻指南](CONTRIBUTING.md) · [安全政策](SECURITY.md) · [社群準則](CODE_OF_CONDUCT.md)

## 資料與授權

由 BHCN STUDIO 維護的非官方同人開源專案。程式碼採 [MIT](LICENSE) 授權，角色、美術、聲音與品牌權利歸各權利人所有

感謝嗶哩嗶哩遊戲百科、萌娘百科、資料編輯者，以及補充別名、核對內容與回報問題的玩家

[資料來源與授權](docs/zh-Hant/第三方依赖与资料来源.md) · [BiliWiki](https://wiki.biligame.com/umamusume/) · [萌娘百科](https://zh.moegirl.org.cn/)
