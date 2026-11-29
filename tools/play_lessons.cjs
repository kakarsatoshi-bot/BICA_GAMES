#!/usr/bin/env node
/* =========================================================
 * はじめての ぼうけん（入門）を 実際の 画面で 最後まで うごかして 確かめる（配信対象外の作業用スクリプト）
 *
 *   node tools/play_lessons.cjs                 # ぜんぶの へや・しょう
 *   node tools/play_lessons.cjs fe0 feb0        # へやを しぼる（js/lessons_data.js の key）
 *   node tools/play_lessons.cjs --shots work/lessons   # スクリーンショットも 保存する
 *
 * しょうごとに：あんないの「はじめる」を おす → 👀 おてほんは すこし 見る → ✋ やってみるは 本物の
 * クリック・ダブルクリック・ドラッグ・キー入力で こたえる（わざと まちがえる 操作も まぜる）→ ❓ クイズは 正解を えらぶ
 * → ▶ で つぎへ。▶ が おせないまま なら「STUCK」。さいごに クリアの きろく（save.lessons）を たしかめる。
 * つぎに 画面の 大きさを 3つ（1000×548・1366×650・iPhone 13）に かえて、スクロールなしで ▶ まで 見えるか たしかめる。
 * コンソールの エラー・STUCK・はみ出しが 1つでも あれば exit 1。
 * Playwright（require('playwright')）と Node.js が必要。
 * ========================================================= */
const path = require("path");
const fs = require("fs");
const { chromium, devices } = require("playwright");

const ROOT = path.resolve(__dirname, "..");
const URL = "file://" + path.join(ROOT, "index.html");
const argv = process.argv.slice(2);
const shotIdx = argv.indexOf("--shots");
const SHOTS = shotIdx >= 0 ? path.resolve(argv[shotIdx + 1]) : null;
const ONLY = argv.filter((a, i) => !a.startsWith("--") && (shotIdx < 0 || i !== shotIdx + 1));
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

const problems = [];
const SEE_WAIT = 1800;

async function newSave(page) {
  await page.evaluate(() => {
    save = newSave("テスト", GAME_CONFIG.CLASSES[0]);
    save.avatar = { hair: "short", hairColor: "black", skin: "light", eyes: "normal" };
    save.course = "start";
    persist();
  });
}
async function center(loc) { const b = await loc.boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; }
async function drag(page, from, to) {
  const a = await center(from), b = await center(to);
  await page.mouse.move(a.x, a.y); await page.mouse.down();
  for (let i = 1; i <= 12; i++) await page.mouse.move(a.x + (b.x - a.x) * i / 12, a.y + (b.y - a.y) * i / 12);
  await page.mouse.up(); await page.waitForTimeout(350);
}
const disabled = (page) => page.evaluate(() => document.getElementById("lesson-next").disabled);
const askOpen = (page) => page.evaluate(() => { const a = document.querySelector(".ls-pc-ask"); return !!a && !a.classList.contains("hidden"); });

/* ✋ やってみる：scene ごとの こたえかた */
async function doStep(page, st) {
  const L = (sel, opt) => page.locator(sel, opt);
  switch (st.scene) {
    case "mouseMove": await L(".ls-star").hover(); break;
    case "click": await L(".ls-folder").click(); await L(".ls-file").click(); break;
    case "dblclick": await L(".ls-folder").dblclick(); break;
    case "drag": await drag(page, L(".ls-file"), L(".ls-folder")); break;
    case "rightclick": await L(".ls-file").click({ button: "right" }); break;
    case "keys": await page.keyboard.press({ Enter: "Enter", Space: " ", BS: "Backspace" }[st.key]); break;
    case "sort": for (const k of ["🖼", "🎵", "📄"]) await drag(page, L(".ls-file:not(.ls-gone)", { hasText: k }).first(), L(".ls-folder", { hasText: k })); break;
    case "saveBtn": await page.keyboard.press("Control+s"); break;
    case "copy": await page.keyboard.press("Control+v"); await page.keyboard.press("Control+c"); await page.waitForTimeout(700); await page.keyboard.press("Control+v"); await page.waitForTimeout(900); break;
    case "grid": await L(`.ls-xl-cell[data-ref="${st.target === "A4" ? "B3" : "A1"}"]`).click(); await page.waitForTimeout(300); await L(`.ls-xl-cell[data-ref="${st.target}"]`).click(); break;
    case "typing": await page.keyboard.type("99"); await page.keyboard.press("Enter"); await page.keyboard.type("１００"); await page.keyboard.press("Enter"); break;
    case "formulaBuild": await page.keyboard.press("="); await L('.ls-xl-cell[data-ref="A1"]').click(); await page.keyboard.press("+"); await L('.ls-xl-cell[data-ref="B1"]').click(); await page.keyboard.press("Enter"); break;
    case "sum": await L(".ls-xl-enter").click(); await L(".ls-xl-sigma").click(); await page.waitForTimeout(300); await L(".ls-xl-enter").click(); break;
    case "bits": for (let k = 0; k < 4; k++) if (st.target & [8, 4, 2, 1][k]) await L(".ls-lamp").nth(k).click(); break;
    case "logic": await L(".ls-lg-sw").nth(0).click(); await L(".ls-lg-sw").nth(1).click(); break;
    case "uptime": await L(".ls-pf-btn", { hasText: "＋" }).click(); for (let k = 0; k < 5; k++) await L(".ls-pf-btn", { hasText: "－" }).click(); break;
    case "profit": for (let k = 0; k < 16; k++) await L(".ls-pf-btn", { hasText: "＋" }).click(); await L(".ls-pf-btn", { hasText: "－" }).click(); break;
    case "sql": await L(".ls-sq-chip", { hasText: "クラス" }).click(); await L(".ls-sq-chip", { hasText: "'2年IT'" }).click(); await L(".ls-sq-chip", { hasText: "なまえ" }).click(); break;
    case "crypto": await L(".ls-pc-choice", { hasText: "B の 秘密鍵" }).click(); await L(".ls-pc-choice", { hasText: "B の 公開鍵" }).click(); await page.waitForTimeout(1200); break;
    case "table": await L(".ls-db-cell").nth(1).click(); await page.waitForTimeout(600); await L(".ls-db-cell").nth(3).click(); break;
    case "robot": {
      const b = (k) => L(".ls-rb-btn", { hasText: k }).first();
      await b("➡").click(); await b("➡").click(); await L(".ls-rb-btn.run").click(); await page.waitForTimeout(2200);
      await L(".ls-rb-btn.del").click(); await L(".ls-rb-btn.del").click();
      for (const k of ["➡", "⬆", "➡", "➡", "⬇", "➡"]) await b(k).click();
      await L(".ls-rb-btn.run").click(); await page.waitForTimeout(3500); break;
    }
    case "arrow":
      for (let k = 0; k < 3; k++) await L(".ls-ad-card").nth(k).click();
      await L(".ls-pc-choice", { hasText: "8日" }).click(); await L(".ls-pc-choice", { hasText: "10日" }).click(); break;
    case "bins": {
      const idx = Object.fromEntries(st.bins.map((b, j) => [b.key, j]));
      const first = st.items[0];
      await drag(page, L(".ls-bin-item", { hasText: first.text || first.pic }).first(), L(".ls-bin").nth((idx[first.bin] + 1) % st.bins.length));
      for (const it of st.items) await drag(page, L(".ls-bin-item:not(.ls-gone)", { hasText: it.text || it.pic }).first(), L(".ls-bin").nth(idx[it.bin]));
      break;
    }
    case "order":
      await L(".ls-ord-card", { hasText: st.items[st.items.length - 1] }).first().click();
      for (const t of st.items) await L(".ls-ord-card:not(.used)", { hasText: t }).first().click();
      break;
    case "word": {
      const B = (t) => L(".ls-wd-btn", { hasText: t }).first();
      if (st.mode === "select") await L(".ls-wd-word").dblclick();
      else if (st.mode === "bold") { await B("I").click(); await B("B").click(); }
      else if (st.mode === "size") { for (let k = 0; k < 4; k++) await B("A▲").click(); }
      else if (st.mode === "align") { await L(".ls-wd-btn").nth(7).click(); await page.waitForTimeout(300); await L(".ls-wd-btn").nth(6).click(); }
      else if (st.mode === "table") { await B("表").click(); await L(".ls-wd-gc").nth(0).click(); await page.waitForTimeout(1100); await L(".ls-wd-gc").nth(7).click(); }
      else if (st.mode === "track") { await B("元に戻す").click(); await B("承諾").click(); }
      break;
    }
    case "case": {
      const row = (i) => L(".ls-case-tr.pick").nth(i);
      await row(0).click(); await L(".ls-case-go").click(); await page.waitForTimeout(500);
      await row(0).click(); await row(1).click(); await row(4).click(); await L(".ls-case-go").click(); break;
    }
    case "bst": for (const k of [0, 1, 0]) { await L(".ls-bst-btn").nth(k).click(); await page.waitForTimeout(300); } break;
    case "xlsort":
      if (st.mode === "sort") { await L(".ls-xs-btn", { hasText: "降順" }).click(); await L(".ls-xs-btn", { hasText: "昇順" }).click(); }
      else { await L(".ls-xs-drop").click(); await L(".ls-xs-opt", { hasText: "2年" }).click(); await L(".ls-xs-drop").click(); await L(".ls-xs-opt", { hasText: "1年" }).click(); }
      break;
    case "xlfmt": await L(".ls-xs-btn", { hasText: "%" }).click(); await L(".ls-xs-btn", { hasText: "¥" }).click(); break;
    case "xlif": case "code": case "stack":
      /* ▶ で 1つずつ すすめ、とちゅうの 質問は うしろの 選択肢から おす（まちがいも ためす） */
      for (let g = 0; g < 80 && (await disabled(page)); g++) {
        if (await askOpen(page)) {
          const n = await L(".ls-pc-ask:not(.hidden) .ls-pc-choice").count();
          for (let k = n - 1; k >= 0 && (await askOpen(page)); k--) {
            const b = L(".ls-pc-ask:not(.hidden) .ls-pc-choice").nth(k);
            if (!(await b.isDisabled())) { await b.click(); await page.waitForTimeout(200); }
          }
        } else { await L(".ls-pc-next").click(); await page.waitForTimeout(220); }
      }
      break;
    default: throw new Error("この scene の こたえかたを しらない: " + st.scene);
  }
}

async function playRoom(page, roomKey) {
  const chapters = await page.evaluate((k) => Lesson.subjectDef(k).chapters.map((c) => ({ id: c.id, steps: c.steps })), roomKey);
  for (const ch of chapters) {
    await page.evaluate(([r, id]) => Lesson.start(r, id), [roomKey, ch.id]);
    for (let i = 0; i < ch.steps.length; i++) {
      const st = ch.steps[i], tag = `${ch.id} ステップ${i + 1}（${st.kind}/${st.scene || "pic"}）`;
      try {
        await page.waitForTimeout(200);
        await page.click(".ls-gate-btn");
        if (st.kind === "see") await page.waitForTimeout(st.scene === "pic" ? 500 : SEE_WAIT);
        else if (st.kind === "quiz") { await page.waitForTimeout(250); await page.locator(".ls-choice").nth((st.a + 1) % st.choices.length).click(); await page.locator(".ls-choice").nth(st.a).click(); }
        else { await page.waitForTimeout(350); await doStep(page, st); }
        await page.waitForTimeout(400);
        if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${ch.id}_${String(i + 1).padStart(2, "0")}.png`) });
        if (await disabled(page)) { problems.push("STUCK " + tag); break; }
        await page.click("#lesson-next");
      } catch (e) { problems.push(`${tag}: ${e.message.split("\n")[0]}`); break; }
    }
    await page.waitForTimeout(300);
    const done = await page.evaluate((id) => !!(save.lessons[id] && save.lessons[id].done), ch.id);
    console.log(`${done ? "OK  " : "NG  "} ${roomKey} / ${ch.id}`);
    if (!done) problems.push(`${ch.id} が クリアに ならない`);
  }
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1000, height: 548 } });
  page.setDefaultTimeout(5000);
  page.on("pageerror", (e) => problems.push("PAGEERR " + e.message));
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) problems.push("CONSOLE " + m.text()); });
  await page.route(/script\.google\.com/, (r) => r.abort());
  await page.goto(URL);
  await newSave(page);
  const rooms = await page.evaluate(() => Lesson.subjects().map((s) => s.key));
  for (const r of rooms) if (!ONLY.length || ONLY.includes(r)) await playRoom(page, r);

  /* 画面の 大きさを かえても スクロールなしで ▶ まで 見えるか */
  for (const [name, opt] of [["1000x548", { viewport: { width: 1000, height: 548 } }], ["1366x650", { viewport: { width: 1366, height: 650 } }], ["iPhone 13", devices["iPhone 13"]]]) {
    const ctx = await browser.newContext(opt);
    const p = await ctx.newPage();
    await p.goto(URL);
    await newSave(p);
    await p.evaluate(() => Lesson.start("xl0", Lesson.subjectDef("xl0").chapters[0].id));
    for (const phase of ["あんない", "おてほん"]) {
      await p.waitForTimeout(400);
      const r = await p.evaluate(() => ({ ih: innerHeight, sh: document.documentElement.scrollHeight, nav: document.getElementById("lesson-next").getBoundingClientRect().bottom }));
      const ok = r.nav <= r.ih && r.sh <= r.ih;
      console.log(`${ok ? "OK  " : "NG  "} ${name} ${phase}：▶ の下 ${Math.round(r.nav)} ／ 画面 ${r.ih}`);
      if (!ok) problems.push(`${name} の ${phase} で はみ出す`);
      if (phase === "あんない") await p.click(".ls-gate-btn");
    }
    await ctx.close();
  }
  await browser.close();
  problems.forEach((x) => console.log("問題  " + x));
  console.log(`問題 ${problems.length} 件`);
  process.exit(problems.length ? 1 : 0);
})();
