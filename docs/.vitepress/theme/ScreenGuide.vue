<script setup lang="ts">
import { computed, ref, nextTick, watch } from "vue";
import { useData, withBase } from "vitepress";
import games from "./games.json";

const props = defineProps<{ scenes: string; featured?: boolean }>();
const { lang } = useData();
const i = computed(() => (lang.value === "ja" ? 2 : lang.value === "zh-Hant" ? 1 : 0));
const language = computed(() => ["zh-Hans", "zh-Hant", "ja"][i.value]);
const names: Record<string, string[]> = {
  lobby: ["游玩大厅", "遊玩大廳", "ホーム"],
  settings: ["设置", "設定", "設定"],
  profile: ["训练员", "訓練員", "トレーナー"],
  directory: ["全部玩法", "所有玩法", "種目一覧"],
  radio: ["学园电台", "學園電台", "学園ラジオ"],
  friends: ["好友游玩", "好友遊玩", "フレンド"],
  room: ["创建房间", "建立房間", "ルーム作成"],
  join: ["加入房间", "加入房間", "ルーム参加"],
  matchmaking: ["随机匹配", "隨機配對", "ランダム対戦"],
  party: ["派对模式", "派對模式", "パーティー"],
  event: ["创建活动", "建立活動", "大会作成"],
  help: ["玩法说明", "玩法說明", "遊び方"],
  sources: ["资料来源", "資料來源", "出典"],
  daily: ["每日一猜", "每日一猜", "今日の一問"],
  shadow: ["轮廓猜马娘", "看剪影猜馬娘", "シルエットクイズ"],
  relay: ["双人接力", "雙人接力", "ふたりでリレー"],
  cards: ["角色资料卡", "角色資料卡", "キャラ名鑑"],
  concentration: ["浓度测试", "濃度測試", "知識テスト"],
  ...Object.fromEntries(games.map((g) => [g.id, g.titles])),
};
const options = computed(() => props.scenes.split(" "));
const selected = ref(0);
const id = computed(() => options.value[selected.value] ?? options.value[0]);
const title = computed(() => names[id.value][i.value]);
const state = ref<"desktop" | "mobile" | "video">("desktop");
const player = ref<HTMLVideoElement>();
const labels = [
  ["电脑", "手机", "播放演示", "简中画面", "查看视频"],
  ["電腦", "手機", "播放示範", "簡中畫面", "開啟影片"],
  ["PC", "スマホ", "動画を見る", "簡体字版", "動画を開く"],
];
const words = computed(() => labels[i.value]);
const poster = computed(() =>
  withBase(
    "/media/play/" +
      id.value +
      "-" +
      language.value +
      "-" +
      (state.value === "mobile" ? "mobile" : "desktop") +
      ".webp",
  ),
);
const mobileMovie = ref(false);
const clip = computed(() => withBase("/media/reels/" + (mobileMovie.value ? "mobile" : id.value) + ".mp4"));
const failed = ref(false);
function select(n: number) {
  selected.value = n;
  if (state.value === "video") state.value = "desktop";
}
async function play() {
  if (state.value === "video" && player.value) {
    player.value.currentTime = 0;
    await player.value.play().catch(() => {});
    return;
  }
  mobileMovie.value = state.value === "mobile" && id.value === "lobby";
  state.value = "video";
  failed.value = false;
  await nextTick();
  player.value?.play().catch(() => {});
}
watch(
  () => props.scenes,
  () => {
    selected.value = 0;
    state.value = "desktop";
  },
);
</script>
<template>
  <div class="guide-player" :class="{ featured }" :aria-label="title" role="group">
    <div v-if="options.length > 1" class="scene-select">
      <button
        type="button"
        v-for="(key, n) in options"
        :key="key"
        :aria-pressed="selected === n"
        @click="select(n)"
      >
        {{ names[key][i] }}
      </button>
    </div>
    <div class="guide-screen" :class="{ portrait: state === 'mobile' || (state === 'video' && mobileMovie) }">
      <video
        v-if="state === 'video'"
        :key="clip"
        ref="player"
        :src="clip"
        :poster="poster"
        controls
        playsinline
        muted
        :aria-label="title"
        @error="failed = true"
      />
      <img
        v-else
        :key="poster"
        :src="poster"
        :alt="title"
        :width="state === 'mobile' ? 390 : 1280"
        :height="state === 'mobile' ? 844 : 800"
        :loading="featured ? 'eager' : 'lazy'"
      />
      <a v-if="state === 'video' && failed" :href="clip">{{ words[4] }}</a>
    </div>
    <div class="guide-tools">
      <button type="button" :aria-pressed="state === 'desktop'" @click="state = 'desktop'">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <rect x="2" y="3" width="20" height="14" rx="2" />
          <path d="M8 21h8M12 17v4" /></svg
        >{{ words[0] }}
      </button>
      <button type="button" :aria-pressed="state === 'mobile'" @click="state = 'mobile'">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <rect x="6" y="2" width="12" height="20" rx="2" />
          <path d="M11 18h2" /></svg
        >{{ words[1] }}
      </button>
      <button type="button" class="watch-demo" :aria-pressed="state === 'video'" @click="play">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="m6 4 13 8-13 8Z" /></svg
        >{{ words[2] }}<small v-if="i"> · {{ words[3] }}</small>
      </button>
    </div>
  </div>
</template>
