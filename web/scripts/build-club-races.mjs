// Build the display index from public results only. Keep game brackets in the classic pack.
import { readFileSync, writeFileSync } from "node:fs";
const file = (path) => new URL("../../" + path, import.meta.url);
const json = (path) => JSON.parse(readFileSync(file(path), "utf8"));
const version = readFileSync(file("content/current"), "utf8").trim();
const { cards } = json("content/" + version + "/public/classic_characters.json");
const { characters } = json("data/wiki/v2/characters.json");
const audit = json("data/manual/racing-profile.audit.json").entries;
const overrides = json("data/manual/field-overrides.json");
const fixes = json("data/manual/race-corrections.json");
// Missing race histories, by year. Each entry links to the horse's results below.
// Count repeat wins and JpnI under the same rules as the classic cards.
const supplements = {
  1017: "1984皋月赏 1984东京优骏 1984菊花赏 1984有马纪念 1985天皇赏(春) 1985日本杯 1985有马纪念",
  1020: "1998皋月赏 1998菊花赏",
  1024: "1995菊花赏 1995有马纪念 1996宝冢纪念 1997天皇赏(春)",
  1067: "2016菊花赏 2016有马纪念",
  1070: "1985东京优骏",
  1079: "2006全日本2岁优骏 2007日本泥地德比 2008帝王赏 2010帝王赏 2011川崎纪念 2011柏纪念",
  1080: "2010日本杯泥地大赛 2011二月锦标 2011英里冠军赛南部杯 2011日本杯泥地大赛",
  1081: "2009柏纪念 2009英里冠军赛南部杯 2009日本杯泥地大赛 2010二月锦标 2010柏纪念 2012柏纪念 2012英里冠军赛南部杯 2013英里冠军赛南部杯 2013JBC短途赛",
  1082: "1994安田纪念 1994英里冠军杯",
  1088: "2016香港瓶 2017宝冢纪念",
  1090: "2013维多利亚英里赛 2014维多利亚英里赛",
  1091: "2016秋华赏 2017迪拜草地大赛",
  1095: "2002短途马锦标 2003高松宫纪念",
  1096: "2002皋月赏",
  1097: "2003樱花赏 2003优骏牝马 2003秋华赏",
  1109: "2005樱花赏 2005NHK英里杯",
  1114: "2008阪神2岁雌马大赛 2009樱花赏 2009优骏牝马 2010维多利亚英里赛 2010天皇赏(秋) 2011日本杯",
  1119: "2006朝日杯未来锦标 2009宝冢纪念 2009有马纪念",
  1120: "2004短途马锦标",
  1127: "2013天皇赏(春) 2014天皇赏(春)",
};
const sources = {
  1020: "https://www.jra.go.jp/gallery/3minmeiba/horse39/index.html",
  1024: "https://jra-van.jp/fun/memorial/1992102988.html",
  1079: "https://www.keiba.go.jp/furlong/2012/closeup/130118.html",
  1091: "https://www.jbis.or.jp/horse/0001169235/record/",
};
const aliases = {
  "JBCクラシック【指": "JBC经典赛",
  JBCクラシック競走: "JBC经典赛",
  "川崎記念[指定交流]": "川崎纪念",
  かしわ記念: "柏纪念",
};
const index = {};
for (const { id, legacyId, g1Bracket } of cards) {
  const horse = characters.find((c) => String(c.id) === id)?.prototypeHorse;
  const source =
    sources[id] ?? overrides[legacyId]?.racing_source_url ?? audit.find((e) => e.id === legacyId)?.source_url;
  const wins =
    supplements[id]?.split(" ") ??
    (horse?.raceHistory ?? [])
      .filter((r) => r.finishRank === 1 && (fixes[r.id]?.grade ?? r.grade) === "G1")
      .map((r) => r.date.slice(0, 4) + (aliases[r.name] ?? r.name));
  const bracket = !wins.length ? "0" : wins.length < 3 ? "1-2" : wins.length < 5 ? "3-4" : "5+";
  if (bracket !== g1Bracket || !source?.startsWith("https:") || wins.some((w) => !/^\d{4}.+/.test(w)))
    throw Error("Check racing data for " + id + " " + source + " " + wins);
  index[id] = { source, wins };
}
const path = file("web/src/features/club/races.json");
const output = JSON.stringify(index, null, 2) + "\n";
if (process.argv.includes("--check")) {
  if (readFileSync(path, "utf8") !== output) throw Error("Run node scripts/build-club-races.mjs");
} else writeFileSync(path, output);
