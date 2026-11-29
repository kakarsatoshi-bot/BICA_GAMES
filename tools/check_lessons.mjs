#!/usr/bin/env node
/* =========================================================
 * はじめての ぼうけん（入門）の データの 検査（配信対象外の作業用スクリプト）
 *
 *   node tools/check_lessons.mjs              # 直前のコミット（HEAD）とくらべる
 *   node tools/check_lessons.mjs --base main  # くらべる相手を変える
 *
 * js/lessons_data.js・js/courses.js を node:vm で読み、js/lessons.js・js/game.js の 中身と くらべて、
 * 次の どれかが あれば exit 1（エラー）。
 *   - へや（key）や しょう（id）の 重複、しょうの goal・icon・name・desc・steps が ない
 *   - ステップの kind が see / do / quiz 以外、scene が js/lessons.js の SCENES に ない、cap が ない
 *   - クイズ：choices が 2つ未満・a が 範囲外・絵（pic / keys / text）の ない 選択肢
 *   - scene ごとの せってい：bins の bin が はこに ない、order が 2つ未満、
 *     code の 行番号・skip・ask の 正解番号・table の 列が おかしい、bits の target が 0〜15 外、
 *     word の mode が しらない もの
 *   - next の 行き先（へや・対策項目・科目）が ない
 *   - courses.js の lessons と menu（"lesson:<key>"）が あっていない、game.js の LESSON_BRIDGES が ない へやを さしている
 *   - くらべる相手の コミットに あった しょうの id が 消えている（生徒の きろくに むすびついている）
 * ========================================================= */
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const baseIdx = args.indexOf("--base");
const BASE = baseIdx >= 0 ? args[baseIdx + 1] : "HEAD";

const errors = [];
const err = (where, msg) => errors.push(`${where}: ${msg}`);
const read = (f) => readFileSync(join(ROOT, f), "utf8");

/* ---------- データを 読む ---------- */
function loadLessons(src) {
  const ctx = { window: {} };
  vm.createContext(ctx);
  vm.runInContext(src + "\n;this.__rooms = Object.keys(this).filter(function (k) { return /^LESSON_DATA_/.test(k); }).map(function (k) { return [k, this[k]]; }, this);", ctx);
  return ctx.__rooms;
}
const rooms = loadLessons(read("js/lessons_data.js"));

/* courses.js は 問題データ（QUEST_DATA_*）を つかうので、からの 科目を 用意してから 読む */
const cctx = { window: {} };
vm.createContext(cctx);
rooms.forEach(([name, data]) => { cctx[name] = data; });
const SUBJ = { QUEST_DATA_EXCEL: "excel", QUEST_DATA_WORD: "word", QUEST_DATA_FE_A: "fe_a", QUEST_DATA_FE_B: "fe_b" };
Object.keys(SUBJ).forEach((k) => { cctx[k] = { subject: SUBJ[k], quests: [] }; });
cctx.window.QUEST_DATA_FE_A = cctx.QUEST_DATA_FE_A;
cctx.window.QUEST_DATA_FE_B = cctx.QUEST_DATA_FE_B;
vm.runInContext(read("js/courses.js") + "\n;this.__courses = COURSES;", cctx);
const courses = cctx.__courses;

/* js/lessons.js の SCENES の 名前 */
const lessonsSrc = read("js/lessons.js");
const scenesBlock = lessonsSrc.slice(lessonsSrc.indexOf("var SCENES = {"), lessonsSrc.indexOf("\n  };", lessonsSrc.indexOf("var SCENES = {")));
const SCENES = new Set([...scenesBlock.matchAll(/^ {4}"?([A-Za-z]+)"?: function \(c/gm)].map((m) => m[1]));
if (!SCENES.size) err("js/lessons.js", "SCENES が 読めない");

const WORD_MODES = new Set(["type", "select", "bold", "size", "align", "alignQuiz", "table", "track"]);
const KINDS = new Set(["see", "do", "quiz"]);

/* ---------- へや・しょう・ステップ ---------- */
const roomKeys = new Set();
const chapterIds = new Map();
rooms.forEach(([name, room]) => {
  const where = name;
  if (!room.key) err(where, "key が ない");
  if (roomKeys.has(room.key)) err(where, `へやの key「${room.key}」が 重複`);
  roomKeys.add(room.key);
  ["label", "icon"].forEach((f) => { if (!room[f]) err(where, `${f} が ない`); });
  if (!Array.isArray(room.chapters) || !room.chapters.length) { err(where, "chapters が ない"); return; }
  room.chapters.forEach((ch) => {
    const cw = `${room.key}/${ch.id || "?"}`;
    if (!ch.id) err(cw, "id が ない");
    else if (chapterIds.has(ch.id)) err(cw, `しょうの id が「${chapterIds.get(ch.id)}」と 重複`);
    else chapterIds.set(ch.id, room.key);
    ["goal", "icon", "name", "desc"].forEach((f) => { if (!ch[f]) err(cw, `${f} が ない`); });
    if (!Array.isArray(ch.steps) || !ch.steps.length) { err(cw, "steps が ない"); return; }
    ch.steps.forEach((st, i) => checkStep(`${cw} ステップ${i + 1}`, st));
  });
});

function checkStep(w, st) {
  if (!KINDS.has(st.kind)) err(w, `kind「${st.kind}」は see / do / quiz の どれでもない`);
  if (st.scene && !SCENES.has(st.scene)) err(w, `scene「${st.scene}」が js/lessons.js に ない`);
  if (!st.cap) err(w, "cap（ひとこと）が ない");
  if (st.kind === "quiz") {
    if (!Array.isArray(st.choices) || st.choices.length < 2) err(w, "choices が 2つ未満");
    else {
      if (!(Number.isInteger(st.a) && st.a >= 0 && st.a < st.choices.length)) err(w, `a（${st.a}）が 範囲外`);
      st.choices.forEach((c, j) => { if (c.pic == null && !c.keys && c.text == null) err(w, `選択肢${j + 1} に pic / keys / text が ない`); });
      const seen = new Set();
      st.choices.forEach((c) => { const k = JSON.stringify([c.pic, c.keys, c.text]); if (seen.has(k)) err(w, "おなじ 選択肢が ある"); seen.add(k); });
    }
  }
  if (st.scene === "bins") {
    const keys = new Set((st.bins || []).map((b) => b.key));
    if (keys.size < 2) err(w, "bins の はこが 2つ未満");
    (st.items || []).forEach((it, j) => {
      if (!keys.has(it.bin)) err(w, `items[${j}] の bin「${it.bin}」が はこに ない`);
      if (it.pic == null && it.text == null) err(w, `items[${j}] に pic / text が ない`);
    });
    if (!st.items || !st.items.length) err(w, "items が ない");
  }
  if (st.scene === "order" && (!Array.isArray(st.items) || st.items.length < 2)) err(w, "order の items が 2つ未満");
  if (st.scene === "bits" && st.target != null && !(st.target >= 0 && st.target <= 15)) err(w, `bits の target（${st.target}）が 0〜15 外`);
  if (st.scene === "word" && !WORD_MODES.has(st.mode)) err(w, `word の mode「${st.mode}」を しらない`);
  if (st.scene === "code") checkCode(w, st);
}

function checkCode(w, st) {
  if (!Array.isArray(st.code) || !st.code.length) { err(w, "code が ない"); return; }
  const n = st.code.length;
  if (st.kind === "quiz") { if (!st.state) err(w, "クイズの code に state が ない"); return; }
  if (!Array.isArray(st.run) || !st.run.length) { err(w, "run が ない"); return; }
  const known = new Set();
  st.run.forEach((ev, i) => {
    const ew = `${w} run[${i}]`;
    if (!(Number.isInteger(ev.line) && ev.line >= 0 && ev.line < n)) err(ew, `line（${ev.line}）が 範囲外`);
    (ev.skip || []).forEach((s) => { if (!(s >= 0 && s < n)) err(ew, `skip の 行（${s}）が 範囲外`); });
    if (ev.ask) {
      if (!Array.isArray(ev.ask.choices) || ev.ask.choices.length < 2) err(ew, "ask の choices が 2つ未満");
      else if (!(ev.ask.a >= 0 && ev.ask.a < ev.ask.choices.length)) err(ew, `ask の a（${ev.ask.a}）が 範囲外`);
    }
    Object.keys(ev.set || {}).forEach((k) => known.add(k));
    Object.keys(ev.arr || {}).forEach((k) => known.add(k));
    Object.keys(ev.arr2 || {}).forEach((k) => known.add(k));
    ["seta", "point", "seta2", "point2"].forEach((f) => Object.keys(ev[f] || {}).forEach((k) => { if (!known.has(k)) err(ew, `${f} の「${k}」が まだ 作られていない`); }));
  });
  (st.table || []).forEach((k) => { if (!known.has(k)) err(w, `table の 列「${k}」が run で 一度も 出てこない`); });
}

/* ---------- next の 行き先 ---------- */
const subjectsByCourse = new Map(courses.map((c) => [c.key, new Set(c.subjects.map((s) => s.subject))]));
rooms.forEach(([, room]) => (room.chapters || []).forEach((ch) => {
  if (!ch.next) return;
  const w = `${room.key}/${ch.id} next`;
  if (ch.next.lesson && !roomKeys.has(ch.next.lesson)) err(w, `へや「${ch.next.lesson}」が ない`);
  if (ch.next.course) {
    if (!subjectsByCourse.has(ch.next.course)) err(w, `対策項目「${ch.next.course}」が ない`);
    else if (ch.next.subject && !subjectsByCourse.get(ch.next.course).has(ch.next.subject)) err(w, `科目「${ch.next.subject}」が ${ch.next.course} に ない`);
  }
  if (!ch.next.label) err(w, "label が ない");
}));

/* ---------- courses.js・game.js との つながり ---------- */
courses.filter((c) => c.lessons).forEach((c) => {
  const w = `courses.js ${c.key}`;
  const inLessons = new Set(c.lessons.map((r) => r.key));
  const inMenu = new Set((c.menu || []).filter((m) => m.startsWith("lesson:")).map((m) => m.slice(7)));
  inLessons.forEach((k) => { if (!inMenu.has(k)) err(w, `へや「${k}」が menu に ない（"lesson:${k}"）`); });
  inMenu.forEach((k) => { if (!inLessons.has(k)) err(w, `menu の "lesson:${k}" が lessons に ない`); });
});
const usedRooms = new Set(courses.flatMap((c) => (c.lessons || []).map((r) => r.key)));
roomKeys.forEach((k) => { if (!usedRooms.has(k)) err("js/lessons_data.js", `へや「${k}」が courses.js の lessons に 入っていない（生徒に 見えない）`); });
const gameSrc = read("js/game.js");
const bridgeSrc = (gameSrc.match(/var LESSON_BRIDGES = (\{[^;]*\});/) || [])[1];
if (!bridgeSrc) err("js/game.js", "LESSON_BRIDGES が 読めない");
else {
  const bridges = vm.runInNewContext("(" + bridgeSrc + ")");
  Object.keys(bridges).forEach((sub) => [].concat(bridges[sub]).forEach((k) => { if (!roomKeys.has(k)) err("js/game.js LESSON_BRIDGES", `${sub} の へや「${k}」が ない`); }));
}

/* ---------- 消えた しょう（くらべる相手の コミット） ---------- */
let baseSrc = null;
try { baseSrc = execFileSync("git", ["show", `${BASE}:js/lessons_data.js`], { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }); } catch (e) { /* まだ ない */ }
if (baseSrc) {
  try {
    loadLessons(baseSrc).forEach(([, room]) => (room.chapters || []).forEach((ch) => {
      if (!chapterIds.has(ch.id)) err("js/lessons_data.js", `しょう「${ch.id}」が ${BASE} には あったのに 消えている（生徒の きろくが 消える）`);
    }));
  } catch (e) { err(BASE, "くらべる相手の lessons_data.js が 読めない: " + e.message); }
}

const steps = rooms.reduce((n, [, r]) => n + (r.chapters || []).reduce((m, ch) => m + (ch.steps || []).length, 0), 0);
errors.forEach((e) => console.log("エラー  " + e));
console.log(`エラー ${errors.length} 件（へや ${roomKeys.size}・しょう ${chapterIds.size}・ステップ ${steps} を検査。くらべた相手: ${baseSrc ? BASE : "なし"}）`);
process.exit(errors.length ? 1 : 0);
