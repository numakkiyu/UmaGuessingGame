<script setup lang="ts">
import { computed } from "vue";
import { useData, withBase } from "vitepress";
import ScreenGuide from "./ScreenGuide.vue";
import ModeGallery from "./ModeGallery.vue";
const { lang } = useData();
const prefix = computed(() => (lang.value === "ja" ? "/ja/" : lang.value === "zh-Hant" ? "/zh-Hant/" : "/"));
const link = (slug: string) => withBase(prefix.value + slug);
const t = computed(
  () =>
    [
      [
        "马娘猜猜乐",
        "常用入口",
        "选一位马娘，看看九条线索里有几条吻合。也可以开个房间，和朋友比比谁先猜中",
        "玩法图鉴",
        "运行游戏",
        "大厅指南",
        "全部玩法",
        "文档导航",
        "常见问题",
        "配置参考",
        "开发文档",
        "学园电台",
      ],
      [
        "馬娘猜猜樂",
        "常用入口",
        "選一位賽馬娘，看看九條提示裡有幾條吻合。也可以開個房間，和朋友比比誰先猜中",
        "玩法圖鑑",
        "執行遊戲",
        "大廳指南",
        "所有玩法",
        "文件導覽",
        "常見問題",
        "設定參考",
        "開發文件",
        "學園電台",
      ],
      [
        "ウマ娘あてクイズ",
        "よく使う項目",
        "思い浮かんだウマ娘を選んで、九つのヒントを見比べよう。友達と同じお題で、どちらが先に当てるか競えます",
        "遊び方",
        "起動方法",
        "ホームの使い方",
        "種目一覧",
        "ドキュメント一覧",
        "よくある質問",
        "設定一覧",
        "開発資料",
        "学園ラジオ",
      ],
    ][lang.value === "ja" ? 2 : lang.value === "zh-Hant" ? 1 : 0],
);
</script>
<template>
  <main class="project-home">
    <section class="campus">
      <div class="campus-inner">
        <div class="welcome">
          <span class="edition">v2.0.2</span>
          <h1>{{ t[0] }}</h1>
          <p>{{ t[2] }}</p>
          <div class="welcome-links">
            <a :href="link('玩法与规则')">{{ t[3] }}<span aria-hidden="true">›</span></a
            ><a :href="link('快速开始')">{{ t[4] }}</a>
          </div>
        </div>
        <ScreenGuide featured scenes="lobby classic matchmaking radio" />
      </div>
    </section>
    <section class="book">
      <div class="shelf-heading">
        <h2>{{ t[1] }}</h2>
      </div>
      <div class="quick-shelf">
        <a v-for="(slug, n) in ['大厅指南', '学园电台', '常见问题', '文档索引']" :key="slug" :href="link(slug)">
          <img
            alt=""
            :src="
              withBase(
                '/media/play/' + ['cards', 'radio', 'help', 'directory'][n] + '-' + lang + '-desktop.webp',
              )
            "
            width="1280"
            height="800"
            loading="lazy"
          />
          <strong>{{ t[[5, 11, 8, 7][n]] }}</strong
          ><span aria-hidden="true">›</span>
        </a>
      </div>
      <div class="shelf-heading">
        <h2>{{ t[3] }}</h2>
        <a :href="link('玩法与规则')">{{ t[6] }} ›</a>
      </div>
      <ModeGallery compact />
      <div class="more-guides">
        <a
          v-for="(slug, n) in ['快速开始', '配置参考', '技术架构说明', '文档索引']"
          :key="slug"
          :href="link(slug)"
          >{{ t[[4, 9, 10, 7][n]] }} <span>›</span></a
        >
      </div>
    </section>
  </main>
</template>
