/* =========================================================
 * STUDY QUEST ドット絵アイコン（js/pixelicons.js）
 * 絵文字の アイコンを、モンスター・背景と 同じ 描き方（24×24・5階調＋輪郭線）の ドット絵に 置きかえる。
 *
 * ・対象は SELECTOR の 要素（メニューの ボタン・対策項目の カード）で、中身が 下の ICONS に ある 絵文字 1つの とき だけ。
 *   文の 中の 絵文字や、ICONS に ない 絵文字は そのまま（絵文字の まま 表示される）。
 * ・♥ ♡ ★ ☆ は、INLINE_SELECTOR の 要素（戦闘の ライフ・クエストの ★・結果の ★）の 文字の 中から 見つけて 置きかえる（12×12）。
 * ・アイコンを 足すとき：ICONS に「絵文字: function (b) { … }」を 足す（b は 24×24 の PixelArt.Buf）。
 * ========================================================= */

var PixelIcon = (function () {
  var P = PixelArt, ramp = P.ramp, mix = P.mix, N = 24, WHITE = "#fbfbff", DARK = P.DARK;
  var SELECTOR = ".menu-icon, .course-icon";
  var INLINE_SELECTOR = ".hearts, .quest-stars, .result-star";
  /* 見出し・ボタン：文の 先頭などに ある 絵文字を、文字と 同じ 高さの ドット絵に する */
  var LABEL_SELECTOR = ".ls-choice-pic, .ls-gate-icon, .ls-cap-text, .ls-gate-topic, .lesson-card-desc, h2, .window-title, .gacha-medals, .medal-chip, #btn-bestiary, #btn-achievements, #btn-feedback, #avatar-random, " +
    ".gfx-term-title, .gfx-dl-label, .gfx-decode-label";

  function over(b, x, y, c) {
    x = Math.floor(x); y = Math.floor(y);
    if (x >= 0 && y >= 0 && x < N && y < N && b.px[y * N + x]) b.px[y * N + x] = P.C(c);
  }
  var GOLD = "#e8b93a", RED = "#e0483a", STONE = "#8f98ac", PAPER = "#efe6cc", WOOD = "#9a6a3a", BLUE = "#4f8fe0", GREEN = "#4fb86a";

  var SKIN = "#f2c9a0";
  /* 虫めがね（dir：1 で 取っ手が 右下、-1 で 左下） */
  function glass(b, dir) {
    function X(x) { return 12 + dir * (x - 12); }
    b.group(ramp(WOOD), 1.6, function (m) { m.S(X(15), 15, X(21), 21, 3.6); });
    b.group(ramp(STONE), 2, function (m) { m.E(X(9.5), 9.5, 8, 8); });
    b.ell(X(9.5), 9.5, 5.4, 5.4, "#bfe8ff"); b.set(X(7), 7, WHITE); b.set(X(8), 6, WHITE); b.set(X(6), 8, WHITE);
  }
  /* 矢印（q：0 右、1 下、2 左、3 上） */
  function arrow(b, q) {
    function T(p) { var x = p[0] - 12, y = p[1] - 12, i; for (i = 0; i < q; i++) { var t = x; x = -y; y = t; } return [x + 12, y + 12]; }
    b.group(ramp(BLUE), 2.2, function (m) { m.P([[2, 8.5], [12, 8.5], [12, 3], [22, 12], [12, 21], [12, 15.5], [2, 15.5]].map(T)); });
  }

  var ICONS = {
    /* ふっかつの ほこら：とりい */
    "⛩": function (b) {
      var r = ramp(RED);
      b.group(r, 2, function (m) { m.R(6, 7, 3, 16); m.R(15, 7, 3, 16); });
      b.group(r, 2, function (m) { m.R(4, 10, 16, 2); m.R(11, 7, 2, 3); });
      b.group(r, 2, function (m) { m.P([[1, 4], [23, 4], [21, 8], [3, 8]]); });
      b.group(ramp("#3a2a44"), 1.5, function (m) { m.P([[0, 2], [24, 2], [23, 4.6], [1, 4.6]]); });
    },
    /* まおうの しろ：火山 */
    "🌋": function (b) {
      b.group(ramp("#7d5a4c"), 5, function (m) { m.P([[1, 23], [8, 9], [16, 9], [23, 23]]); });
      b.group(ramp("#ff7a2a", "#7a1030", "#fff0a0"), 2.5, function (m) { m.E(12, 9.5, 4.4, 2); m.S(10, 10, 8, 17, 2); m.S(14, 10, 16, 15, 2); m.S(12, 10, 12, 13, 2); });
      b.group(ramp("#ffb03b", "#c0401a", "#fff6c0"), 2.5, function (m) { m.E(12, 5.5, 3, 3.2); m.E(9, 3.5, 1.6, 1.6); m.E(15.5, 2.8, 1.4, 1.4); });
    },
    /* エキスパートの おくち：かぎ */
    "🗝": function (b) {
      var r = ramp(GOLD);
      b.group(r, 2.2, function (m) { m.E(8, 8, 6, 6); m.S(11.5, 11.5, 20, 20, 3); m.S(17.5, 17.5, 15, 20, 2.4); m.S(20.5, 20.5, 18, 23, 2.4); });
      b.ell(8, 8, 2.4, 2.4, null);
    },
    /* むげんの めいきゅう：うず */
    "🌀": function (b) {
      b.group(ramp("#4f8fe0"), 6, function (m) { m.E(12, 12, 10.5, 10.5); });
      for (var a = 0.6; a < 13.5; a += 0.06) { var r = a * 0.76; over(b, 12 + Math.cos(a) * r, 12 + Math.sin(a) * r, a > 9 ? "#d6ecff" : WHITE); }
    },
    /* もぎ けんてい：メモと えんぴつ */
    "📝": function (b) {
      b.group(ramp(PAPER, "#5a4a6a"), 2, function (m) { m.R(3, 2, 14, 20); });
      for (var y = 6; y < 20; y += 3) b.rect(5, y, y === 18 ? 5 : 9, 1, "#8a84a0");
      b.group(ramp("#f2c230"), 1.8, function (m) { m.S(21, 5, 13, 16, 3.4); });
      b.rect(11, 17, 2, 2, "#f2c9a0"); b.set(10, 19, DARK); b.rect(20, 3, 2, 2, "#ff8aa0");
    },
    /* じっせん どうじょう：ハンマーと スパナ */
    "🛠": function (b) {
      b.group(ramp(STONE), 2, function (m) { m.S(5, 20, 17, 7, 3); m.E(18.5, 5.5, 4, 4); });
      b.ell(20, 3.6, 1.8, 1.8, null);
      b.group(ramp(WOOD), 1.8, function (m) { m.S(19, 20, 8, 9, 2.8); });
      b.group(ramp("#6f7890"), 2.2, function (m) { m.S(3.5, 10, 10, 3.5, 5); });
    },
    /* アバター・しょくぎょう：人と パソコン */
    "🧑": function (b) {
      b.group(ramp(BLUE), 3.5, function (m) { m.E(12, 18, 8, 6); });
      b.group(ramp("#f2c9a0", "#7a4a3a"), 3, function (m) { m.E(12, 8, 4.6, 4.8); });
      b.group(ramp("#4a3a2a"), 2, function (m) { m.E(12, 5, 5.2, 3); });
      b.rect(10, 8, 1, 2, DARK); b.rect(13, 8, 1, 2, DARK);
      b.group(ramp("#aab2c4"), 2, function (m) { m.R(5, 15, 14, 8); });
      b.rect(10, 18, 4, 2, "#e8f6ff");
    },
    /* まなびガチャ：スロット */
    "🎰": function (b) {
      b.group(ramp(RED), 3, function (m) { m.R(2, 3, 16, 20); });
      b.rect(4, 5, 12, 2, GOLD);
      b.rect(4, 9, 12, 7, WHITE);
      b.rect(5, 11, 2, 3, RED); b.rect(9, 11, 2, 3, "#3aa0e8"); b.rect(13, 11, 2, 3, "#3ac06a");
      b.rect(8, 9, 1, 7, "#9a9ab0"); b.rect(12, 9, 1, 7, "#9a9ab0");
      b.rect(6, 19, 8, 2, "#3a2a44");
      b.group(ramp(STONE), 1.2, function (m) { m.S(20.5, 8, 20.5, 16, 1.8); m.R(18, 14, 3, 2); });
      b.group(ramp(GOLD), 1.6, function (m) { m.E(20.5, 6, 2.2, 2.2); });
    },
    /* ランキング：おうかん */
    "👑": function (b) {
      b.group(ramp(GOLD), 3, function (m) { m.P([[3, 20], [1.5, 8], [7, 13], [12, 4], [17, 13], [22.5, 8], [21, 20]]); m.E(2, 7.5, 1.6, 1.6); m.E(12, 4, 1.8, 1.8); m.E(22, 7.5, 1.6, 1.6); });
      b.rect(4, 17, 16, 1, mix(GOLD, "#1b1238", 0.4));
      b.rect(11, 12, 2, 3, "#e8483a"); b.set(11, 12, "#ffb0b0"); b.rect(6, 15, 2, 2, "#4fa0f0"); b.rect(16, 15, 2, 2, "#4fd08a");
    },
    /* ぼうけんの しょ：まきもの */
    "📜": function (b) {
      b.group(ramp("#ead9a8", "#6a4a3a"), 3, function (m) { m.R(5, 4, 14, 16); });
      for (var y = 8; y < 18; y += 3) b.rect(8, y, y === 17 ? 5 : 8, 1, "#8a6a4a");
      b.group(ramp("#c9a86a", "#5a3a2a"), 1.6, function (m) { m.E(12, 4, 9.5, 2.4); });
      b.group(ramp("#c9a86a", "#5a3a2a"), 1.6, function (m) { m.E(12, 20, 9.5, 2.4); });
    },
    /* エクセルの とう：とう */
    "🗼": function (b) {
      b.group(ramp(RED), 2.5, function (m) { m.P([[11, 1], [13, 1], [15, 10], [19, 23], [5, 23], [9, 10]]); });
      for (var y = 5; y < 23; y += 6) for (var x = 4; x < 20; x++) { over(b, x, y, WHITE); over(b, x, y + 1, "#e0e0ea"); }
      for (y = 17; y < 24; y++) for (x = 12 - (y - 16) * 0.5; x < 12 + (y - 16) * 0.5; x++) b.set(x, y, null);
      b.group(ramp(STONE), 1.2, function (m) { m.R(7, 10, 10, 2); });
    },
    /* ワードの しろ：しろ */
    "🏰": function (b) {
      var r = ramp(STONE);
      b.group(r, 3, function (m) { m.R(5, 11, 14, 12); });
      b.group(r, 2.5, function (m) { m.R(2, 7, 6, 16); m.R(16, 7, 6, 16); });
      for (var x = 8; x < 16; x += 3) b.rect(x, 9, 2, 2, r[3]);
      b.group(ramp(BLUE), 2, function (m) { m.P([[0.5, 8], [5, 0.5], [9.5, 8]]); m.P([[14.5, 8], [19, 0.5], [23.5, 8]]); });
      b.rect(10, 17, 4, 6, "#2a2440"); b.rect(11, 16, 2, 1, "#2a2440");
      b.rect(4, 11, 2, 3, "#2a2440"); b.rect(18, 11, 2, 3, "#2a2440"); b.rect(11, 12, 2, 2, "#ffd98a");
    },
    /* 科目A の まち：ノートパソコン */
    "💻": function (b) {
      b.group(ramp("#7d8698"), 2, function (m) { m.R(3, 3, 18, 13); });
      b.rect(5, 5, 14, 9, "#10283a");
      for (var y = 6; y < 13; y += 2) b.rect(6, y, 4 + (y * 5) % 7, 1, y % 4 ? "#5fe0a0" : "#6fc8ff");
      b.group(ramp("#aab2c4"), 1.6, function (m) { m.P([[2, 17], [22, 17], [24, 21], [0, 21]]); });
      b.rect(9, 19, 6, 1, "#6a7286");
    },
    /* 科目B の 道場：どうぎ */
    "🥋": function (b) {
      b.group(ramp("#eef0f6", "#4a4a7a", "#ffffff"), 3, function (m) { m.P([[5, 5], [10, 3], [12, 7], [14, 3], [19, 5], [23, 14], [18, 15], [18, 22], [6, 22], [6, 15], [1, 14]]); });
      b.line(10, 4, 14, 13, "#9a9ac0"); b.line(14, 4, 10, 13, "#9a9ac0");
      b.rect(6, 14, 12, 2, "#2a2440"); b.rect(11, 16, 2, 4, "#2a2440"); b.rect(13, 16, 2, 3, "#2a2440");
    },
    /* 科目の ボタン（予備）：本 */
    "📘": function (b) {
      b.group(ramp(BLUE), 2.5, function (m) { m.R(4, 2, 16, 20); });
      b.rect(4, 2, 2, 20, mix(BLUE, "#1b1238", 0.45));
      b.rect(6, 19, 14, 2, WHITE); b.rect(6, 20, 14, 1, "#c8c8dc");
      b.rect(9, 6, 8, 5, "#e8f2ff"); b.rect(10, 8, 6, 1, BLUE);
    },
    /* はじめての ぼうけん：わかばマーク */
    "🔰": function (b) {
      b.group(ramp("#f2d230"), 3, function (m) { m.P([[3, 2], [12, 8], [12, 23], [3, 16]]); });
      b.group(ramp(GREEN), 3, function (m) { m.P([[21, 2], [12, 8], [12, 23], [21, 16]]); });
    },
    /* マウス */
    "🖱": function (b) {
      b.group(ramp("#dfe3ee", "#4a4a7a"), 4, function (m) { m.E(12, 14, 7, 9); });
      for (var x = 5; x < 19; x++) over(b, x, 12, "#8a8fa8");
      b.rect(12, 6, 1, 6, "#8a8fa8"); b.rect(11, 7, 3, 4, "#5a6078");
      b.line(12, 5, 13, 2, DARK); b.line(13, 2, 16, 1, DARK);
    },
    /* キーボード */
    "⌨": function (b) {
      b.group(ramp("#6f7890"), 2, function (m) { m.R(1, 6, 22, 13); });
      for (var y = 8; y < 15; y += 3) for (var x = 3 + (y % 2); x < 21; x += 3) b.rect(x, y, 2, 2, "#e6e9f4");
      b.rect(7, 16, 10, 1, "#e6e9f4");
    },
    /* 表（エクセルの はじまりの へや） */
    "▦": function (b) {
      b.group(ramp("#f4f6f8", "#3a5a4a"), 2, function (m) { m.R(2, 3, 20, 18); });
      b.rect(3, 4, 18, 4, "#2f9a5a");
      for (var x = 8; x < 20; x += 6) b.rect(x, 4, 1, 16, "#8ab89a");
      for (var y = 8; y < 20; y += 4) b.rect(3, y, 18, 1, "#8ab89a");
      b.rect(9, 13, 5, 3, "#c8f0d4");
    },
    /* フォルダー */
    "📁": function (b) {
      b.group(ramp("#d9a23a"), 2, function (m) { m.R(2, 4, 9, 5); });
      b.group(ramp("#f2c84a"), 3, function (m) { m.R(1, 7, 22, 14); });
    },
    /* ほぞん */
    "💾": function (b) {
      b.group(ramp("#3f6fd0"), 2.5, function (m) { m.P([[2, 2], [19, 2], [22, 5], [22, 22], [2, 22]]); });
      b.rect(7, 2, 10, 6, "#c8ccd8"); b.rect(13, 3, 2, 4, "#3a4470");
      b.rect(5, 12, 14, 10, WHITE); b.rect(7, 15, 10, 1, "#9aa0b8"); b.rect(7, 18, 7, 1, "#9aa0b8");
    },
    /* クリップボード */
    "📋": function (b) {
      b.group(ramp(WOOD), 2.5, function (m) { m.R(3, 4, 18, 19); });
      b.rect(5, 7, 14, 14, WHITE);
      for (var y = 10; y < 20; y += 3) b.rect(7, y, y === 19 ? 6 : 10, 1, "#8a84a0");
      b.group(ramp(STONE), 1.5, function (m) { m.R(8, 1, 8, 5); });
    },
    /* たす */
    "➕": function (b) {
      b.group(ramp(GREEN), 2.5, function (m) { m.R(9, 3, 6, 18); m.R(3, 9, 18, 6); });
    },
    /* まなびメダル */
    "🪙": function (b) {
      b.group(ramp(GOLD), 4, function (m) { m.E(12, 12, 10, 10); });
      P.ring({ fillRect: function (x, y) { over(b, x, y, mix(GOLD, "#1b1238", 0.35)); } }, 12, 12, 7, 7, "", 1);
      b.rect(11, 8, 2, 8, "#fff3c4"); b.rect(8, 11, 8, 2, "#fff3c4");
    },
    /* じっせき：メダル */
    "🏅": function (b) {
      b.group(ramp(BLUE), 1.6, function (m) { m.P([[6, 1], [11, 1], [13, 10], [9, 10]]); });
      b.group(ramp(RED), 1.6, function (m) { m.P([[18, 1], [13, 1], [11, 10], [15, 10]]); });
      b.group(ramp(GOLD), 3.5, function (m) { m.E(12, 15.5, 7, 7); });
      b.rect(11, 13, 2, 5, "#fff3c4"); b.rect(9, 15, 6, 1, "#fff3c4");
    },
    /* ずかん・解説：ひらいた 本 */
    "📖": function (b) {
      b.group(ramp(BLUE), 2, function (m) { m.P([[1, 6], [12, 9], [23, 6], [23, 21], [12, 23], [1, 21]]); });
      b.group(ramp("#f4f1e6", "#5a5a8a"), 2.5, function (m) { m.P([[2.5, 5], [11.5, 7.5], [11.5, 20.5], [2.5, 18.5]]); });
      b.group(ramp("#f4f1e6", "#5a5a8a"), 2.5, function (m) { m.P([[21.5, 5], [12.5, 7.5], [12.5, 20.5], [21.5, 18.5]]); });
      for (var y = 9; y < 18; y += 3) { b.line(4, y, 9, y + 1, "#9a94b0"); b.line(15, y + 1, 20, y, "#9a94b0"); }
    },
    /* ご意見箱：ポスト */
    "📮": function (b) {
      b.group(ramp(STONE), 1.6, function (m) { m.R(10, 16, 4, 7); });
      b.group(ramp(RED), 3, function (m) { m.E(12, 8, 7.5, 6); m.R(4.5, 8, 15, 10); });
      b.rect(7, 8, 10, 2, "#2a1420"); b.rect(8, 12, 8, 4, WHITE); b.rect(9, 13, 6, 1, "#9a94b0");
    },
    /* おまかせ：サイコロ */
    "🎲": function (b) {
      b.group(ramp("#f2f2f8", "#4a4a7a", "#ffffff"), 3, function (m) { m.R(3, 3, 18, 18); });
      [[7, 7], [16, 7], [12, 12], [7, 16], [16, 16]].forEach(function (q) { b.rect(q[0], q[1], 2, 2, "#2a2440"); });
    },
    /* データの はこ */
    "📦": function (b) {
      b.group(ramp("#c9925a"), 2.5, function (m) { m.R(3, 8, 18, 14); });
      b.group(ramp("#dfae76"), 1.6, function (m) { m.P([[3, 8], [7, 3], [17, 3], [21, 8]]); });
      b.rect(11, 3, 2, 12, "#f0dcb0");
    },
    /* せつぞく：アンテナ */
    "📡": function (b) {
      b.group(ramp(STONE), 1.6, function (m) { m.S(11, 14, 8, 22, 2); m.S(11, 14, 15, 22, 2); m.R(6, 21, 12, 2); });
      b.group(ramp("#dfe3ee", "#4a4a7a"), 3, function (m) { m.P([[2, 9], [15, 20], [13, 22], [4, 18], [1, 12]]); });
      b.line(8, 14, 14, 8, DARK); b.rect(14, 6, 2, 2, RED);
      for (var a = 0; a < 8; a++) { var t = -0.2 - a * 0.18; b.set(15 + Math.cos(t) * 5, 7 + Math.sin(t) * 5, "#6fc8ff"); b.set(15 + Math.cos(t) * 8, 7 + Math.sin(t) * 8, "#6fc8ff"); }
    },
    /* ヒント：でんきゅう */
    "💡": function (b) {
      b.group(ramp("#ffd84a", "#b06a1a", "#ffffff"), 4, function (m) { m.E(12, 9.5, 7, 7.5); m.R(9, 14, 6, 4); });
      b.group(ramp(STONE), 1.4, function (m) { m.R(9, 17, 6, 5); });
      b.rect(9, 19, 6, 1, "#5a6078"); b.rect(11, 22, 2, 1, "#5a6078");
      b.set(9, 6, WHITE); b.set(10, 5, WHITE); b.set(9, 7, WHITE);
    },
    /* ---------- はじめての ぼうけん（入門の へや）で 使う 絵 ---------- */
    "🖥": function (b) {
      b.group(ramp("#8a92a6"), 2, function (m) { m.R(2, 3, 20, 14); });
      b.rect(4, 5, 16, 10, "#10283a"); b.rect(5, 7, 8, 1, "#6fc8ff"); b.rect(5, 9, 11, 1, "#5fe0a0"); b.rect(5, 11, 6, 1, "#6fc8ff");
      b.group(ramp("#aab2c4"), 1.4, function (m) { m.R(10, 17, 4, 3); m.R(6, 20, 12, 2.4); });
    },
    "🌐": function (b) {
      b.group(ramp("#4f9be8"), 6, function (m) { m.E(12, 12, 10.4, 10.4); });
      [[7, 7, 3, 2.4], [9, 11, 2.4, 3], [16, 9, 3, 2], [17, 15, 2.6, 3], [10, 18, 2.4, 1.6]].forEach(function (q) {
        for (var y = q[1] - q[3]; y <= q[1] + q[3]; y++) for (var x = q[0] - q[2]; x <= q[0] + q[2]; x++) if (Math.pow((x - q[0]) / q[2], 2) + Math.pow((y - q[1]) / q[3], 2) <= 1) over(b, x, y, "#5fc27a");
      });
    },
    "🗃": function (b) {
      b.group(ramp("#f2f0e6", "#5a5a8a"), 1.6, function (m) { m.R(5, 5, 14, 7); m.R(7, 3, 5, 3); });
      b.rect(7, 8, 9, 1, "#9a94b0");
      b.group(ramp("#a8805a"), 2.5, function (m) { m.R(2, 10, 20, 12); });
      b.rect(9, 14, 6, 3, "#f2f0e6");
    },
    "🔒": function (b) {
      b.group(ramp(STONE), 1.8, function (m) { m.E(12, 9, 6.4, 7); });
      b.ell(12, 9.5, 3.4, 4.2, null);
      b.group(ramp(GOLD), 3, function (m) { m.R(4, 10, 16, 12.4); });
      b.rect(11, 14, 2, 2, "#3a2a1a"); b.rect(11.5, 16, 1, 3, "#3a2a1a");
    },
    "🤖": function (b) {
      b.rect(11.5, 2, 1, 4, "#6a7286"); b.rect(10.5, 1, 3, 2, RED);
      b.group(ramp(STONE), 2.5, function (m) { m.R(4, 6, 16, 14); m.R(2, 11, 2.4, 5); m.R(19.6, 11, 2.4, 5); });
      b.rect(7, 10, 3, 3, "#6ff0ff"); b.rect(14, 10, 3, 3, "#6ff0ff"); b.set(7, 10, WHITE); b.set(14, 10, WHITE);
      b.rect(8, 16, 8, 2, "#3a4058"); for (var x = 9; x < 16; x += 2) b.set(x, 16, "#c8ccd8");
      b.group(ramp("#6f7890"), 1.4, function (m) { m.R(8, 20, 8, 3); });
    },
    "🔁": function (b) {
      b.group(ramp(BLUE), 1.8, function (m) { m.S(4, 12, 4, 8, 3); m.S(4, 8, 16, 8, 3); m.P([[15, 3], [22, 8], [15, 13]]); });
      b.group(ramp(BLUE), 1.8, function (m) { m.S(20, 12, 20, 16, 3); m.S(20, 16, 8, 16, 3); m.P([[9, 11], [2, 16], [9, 21]]); });
    },
    "🗄": function (b) {
      b.group(ramp(STONE), 2.5, function (m) { m.R(4, 2, 16, 20.4); });
      for (var y = 8; y < 20; y += 7) b.rect(5, y, 14, 1, "#4a5068");
      for (y = 4; y < 20; y += 7) b.rect(10, y, 4, 2, "#e6e9f4");
    },
    "🔍": function (b) { glass(b, 1); },
    "🔎": function (b) { glass(b, -1); },
    "📊": function (b) {
      b.group(ramp("#f4f6f8", "#4a4a7a"), 2, function (m) { m.R(2, 2, 20, 20); });
      b.rect(5, 13, 3, 7, BLUE); b.rect(10, 7, 3, 13, RED); b.rect(15, 10, 3, 10, GREEN); b.rect(4, 20, 16, 1, "#6a6a8a");
    },
    "🗓": function (b) {
      b.group(ramp("#f4f6f8", "#4a4a7a"), 2, function (m) { m.R(3, 4, 18, 18); });
      b.rect(4, 5, 16, 5, RED); b.rect(7, 2, 2, 4, "#5a6078"); b.rect(15, 2, 2, 4, "#5a6078");
      for (var y = 12; y < 20; y += 3) for (var x = 6; x < 18; x += 4) b.rect(x, y, 2, 2, x === 14 && y === 15 ? RED : "#9a94b0");
    },
    "💰": function (b) {
      b.group(ramp("#c99a4a"), 4, function (m) { m.E(12, 15.5, 8.4, 7); m.P([[8, 9], [9, 3], [15, 3], [16, 9]]); });
      b.rect(8, 8, 8, 2, "#7a4a2a");
      b.rect(11, 12, 2, 7, "#fff3c4"); b.rect(9, 13, 6, 1, "#fff3c4"); b.rect(9, 16, 6, 1, "#fff3c4");
    },
    "🏢": function (b) {
      b.group(ramp("#8fa0c0"), 2.5, function (m) { m.R(5, 2, 14, 21); });
      for (var y = 4; y < 18; y += 3) for (var x = 7; x < 17; x += 3) b.rect(x, y, 2, 2, (x + y) % 4 ? "#dff4ff" : "#ffe9a0");
      b.rect(10, 19, 4, 4, "#3a4058");
    },
    "⚖": function (b) {
      b.group(ramp(GOLD), 1.6, function (m) { m.R(11, 3, 2, 17); m.R(3, 5, 18, 2); m.R(7, 20, 10, 2.4); m.E(12, 3.5, 2, 2); });
      b.line(5, 7, 2, 14, "#8a6a2a"); b.line(5, 7, 8, 14, "#8a6a2a"); b.line(19, 7, 16, 14, "#8a6a2a"); b.line(19, 7, 22, 14, "#8a6a2a");
      b.group(ramp(GOLD), 1.4, function (m) { m.E(5, 15, 4.2, 1.8); m.E(19, 15, 4.2, 1.8); });
    },
    "👆": function (b) {
      b.group(ramp(SKIN, "#7a4a3a"), 2.5, function (m) { m.S(12, 4, 12, 14, 4.2); m.E(12.5, 16.5, 6.4, 5.6); m.S(7, 15, 5, 11, 3.2); m.R(8, 20, 9, 3); });
      b.line(15, 13, 15, 16, "#b07a5a"); b.line(18, 14, 18, 17, "#b07a5a");
    },
    "👉": function (b) {
      b.group(ramp(SKIN, "#7a4a3a"), 2.5, function (m) { m.S(10, 10, 20, 10, 4.2); m.E(8, 13, 6, 6.4); m.S(8, 8, 12, 5, 3.2); });
      b.line(9, 13, 12, 13, "#b07a5a"); b.line(9, 16, 12, 16, "#b07a5a");
    },
    "✊": function (b) {
      b.group(ramp(SKIN, "#7a4a3a"), 3, function (m) { m.E(12, 12, 8.4, 7.6); m.R(8, 18, 8, 5); });
      for (var x = 8; x < 18; x += 3) b.line(x, 6, x, 10, "#b07a5a");
      b.group(ramp(SKIN, "#7a4a3a"), 1.6, function (m) { m.S(6, 14, 15, 14, 3.4); });
    },
    "✋": function (b) {
      b.group(ramp(SKIN, "#7a4a3a"), 2.4, function (m) {
        m.S(7, 13, 7, 6, 3); m.S(10.4, 12, 10.4, 3, 3); m.S(13.8, 12, 13.8, 3.5, 3); m.S(17, 13, 17, 6.5, 3);
        m.E(12, 16.5, 6.6, 6); m.S(18, 17, 22, 13, 3);
      });
    },
    "👀": function (b) {
      b.group(ramp("#f6f6fc", "#5a5a8a", "#ffffff"), 3, function (m) { m.E(7, 12, 4.8, 6.4); m.E(17, 12, 4.8, 6.4); });
      b.ell(8, 13, 2.2, 3, "#2a2440"); b.ell(18, 13, 2.2, 3, "#2a2440"); b.set(7, 11, WHITE); b.set(17, 11, WHITE);
    },
    "➡": function (b) { arrow(b, 0); },
    "⬇": function (b) { arrow(b, 1); },
    "⬆": function (b) { arrow(b, 3); },
    "🎵": function (b) {
      b.group(ramp("#4a6ae8"), 1.8, function (m) { m.R(9, 4, 2, 14); m.R(18, 3, 2, 12); m.P([[9, 4], [20, 2], [20, 6], [9, 8]]); m.E(7.5, 18, 3.6, 2.8); m.E(16.5, 15.5, 3.6, 2.8); });
    },
    "🖼": function (b) {
      b.group(ramp(WOOD), 2, function (m) { m.R(2, 3, 20, 18); });
      b.rect(4, 5, 16, 14, "#9fd8ff"); b.ell(16, 8, 1.8, 1.8, "#ffe066");
      for (var y = 0; y < 8; y++) b.rect(8 - y, 11 + y, y * 2 + 1 > 12 ? 12 : y * 2 + 1, 1, "#4fb86a");
      for (y = 0; y < 5; y++) b.rect(15 - y, 14 + y, Math.min(y * 2 + 1, 20 - (15 - y)), 1, "#3a9a5a");
    },
    "📄": function (b) {
      b.group(ramp("#f4f6f8", "#4a4a7a"), 2, function (m) { m.P([[5, 2], [15, 2], [19, 6], [19, 22], [5, 22]]); });
      b.rect(15, 2, 1, 4, "#9a94b0"); b.rect(15, 6, 4, 1, "#9a94b0");
      for (var y = 9; y < 20; y += 3) b.rect(7, y, y === 18 ? 6 : 10, 1, "#8a84a0");
    },
    "🖨": function (b) {
      b.group(ramp("#f4f6f8", "#4a4a7a"), 1.6, function (m) { m.R(7, 2, 10, 7); });
      b.group(ramp("#7d8698"), 2.5, function (m) { m.R(2, 8, 20, 10); });
      b.rect(18, 10, 2, 1, "#59ff8a");
      b.group(ramp("#f4f6f8", "#4a4a7a"), 1.6, function (m) { m.R(6, 15, 12, 8); });
      b.rect(8, 18, 8, 1, "#8a84a0"); b.rect(8, 20, 5, 1, "#8a84a0");
    },
    "✂": function (b) {
      b.group(ramp("#c8ccd8", "#4a4a7a"), 1.6, function (m) { m.S(6, 2, 14, 15, 2.6); m.S(18, 2, 10, 15, 2.6); });
      b.group(ramp(RED), 1.6, function (m) { m.E(7.5, 19, 4, 4); m.E(16.5, 19, 4, 4); });
      b.ell(7.5, 19, 1.8, 1.8, null); b.ell(16.5, 19, 1.8, 1.8, null); b.set(12, 11, DARK);
    },
    "📚": function (b) {
      b.group(ramp(RED), 1.8, function (m) { m.R(3, 16, 18, 6.4); });
      b.group(ramp(GREEN), 1.8, function (m) { m.R(5, 9.6, 16, 6.4); });
      b.group(ramp(BLUE), 1.8, function (m) { m.R(2, 3.2, 17, 6.4); });
      b.rect(17, 5, 2, 3, WHITE); b.rect(19, 11, 2, 3, WHITE); b.rect(19, 18, 2, 3, WHITE);
    },
    "🚫": function (b) {
      b.group(ramp(RED), 2, function (m) { m.E(12, 12, 10.4, 10.4); });
      b.ell(12, 12, 6.6, 6.6, null);
      b.group(ramp(RED), 1.6, function (m) { m.S(6.5, 6.5, 17.5, 17.5, 3.4); });
    },
    "📤": function (b) {
      b.group(ramp(STONE), 2, function (m) { m.P([[2, 14], [7, 14], [9, 17], [15, 17], [17, 14], [22, 14], [22, 22.4], [2, 22.4]]); });
      b.group(ramp(BLUE), 1.8, function (m) { m.R(10, 6, 4, 9); m.P([[5.5, 8], [12, 1], [18.5, 8]]); });
    },
    "💪": function (b) {
      b.group(ramp(SKIN, "#7a4a3a"), 3, function (m) { m.S(5, 20, 10, 12, 6.4); m.E(11, 14, 5.4, 4.8); m.S(10, 10, 17, 6, 5); m.E(18, 5, 3.8, 3.6); });
    },
    "🌊": function (b) {
      b.group(ramp("#3f8fe0"), 4, function (m) { m.P([[1, 22.4], [1, 13], [6, 7], [12, 4.5], [17, 7], [18.5, 12], [14, 10.5], [12, 14], [16, 18], [23, 16], [23, 22.4]]); });
      [[12, 5], [14, 5], [16, 7], [17, 9], [17, 11], [10, 6], [8, 7]].forEach(function (q) { b.set(q[0], q[1], WHITE); });
    },
    "📈": function (b) {
      b.group(ramp("#f4f6f8", "#4a4a7a"), 2, function (m) { m.R(2, 2, 20, 20); });
      for (var y = 7; y < 20; y += 4) b.rect(4, y, 16, 1, "#d0d4e4");
      b.group(ramp(RED), 1.2, function (m) { m.S(4.5, 18, 9, 13, 2); m.S(9, 13, 13, 15, 2); m.S(13, 15, 19, 6, 2); m.P([[15.5, 5], [20, 4], [19.5, 9]]); });
    },
    "🎨": function (b) {
      b.group(ramp("#dcb480"), 4, function (m) { m.E(12, 12, 10.4, 8.6); });
      b.ell(16.5, 15.5, 2, 1.8, null);
      [[7, 9, RED], [11, 6.5, "#ffd23b"], [16, 8, BLUE], [6.5, 14, GREEN], [10.5, 16.5, "#b06ae0"]].forEach(function (q) { b.ell(q[0], q[1], 1.7, 1.6, q[2]); });
    },
    "✍": function (b) {
      b.group(ramp(BLUE), 1.6, function (m) { m.S(19, 2, 9, 16, 3); });
      b.rect(7, 17, 2, 2, "#f2c9a0"); b.set(6, 19, DARK);
      b.group(ramp(SKIN, "#7a4a3a"), 2.5, function (m) { m.E(15, 13, 5.4, 4.6); m.S(17, 15, 22, 21, 5); });
      b.rect(2, 21, 9, 1, "#8a84a0");
    },
    "✅": function (b) {
      b.group(ramp(GREEN), 2.5, function (m) { m.R(2, 2, 20, 20); });
      b.group(ramp("#f6fff6", "#2a6a3a", "#ffffff"), 1.4, function (m) { m.S(6, 12, 10, 16.5, 3); m.S(10, 16.5, 18, 7, 3); });
    },
    "❌": function (b) {
      b.group(ramp(RED), 2, function (m) { m.S(4.5, 4.5, 19.5, 19.5, 4.2); m.S(19.5, 4.5, 4.5, 19.5, 4.2); });
    },
    /* クイズ：はてな */
    "❓": function (b) {
      b.group(ramp(RED), 1.8, function (m) { m.S(7, 8, 9, 4.5, 3.4); m.S(9, 4.5, 14, 3.5, 3.4); m.S(14, 3.5, 17, 7, 3.4); m.S(17, 7, 12.5, 12, 3.4); m.S(12.5, 12, 12.5, 15, 3.4); m.E(12.5, 20, 2.3, 2.3); });
    }
  };

  /* ---------- そうびの アイコン（24×24）。c = [本体色, かげ色, アクセント色]（js/items.js の colors） ---------- */
  var ITEMS = {
    knife: function (b, c) {
      b.group(ramp(c[2]), 1.6, function (m) { m.S(4, 20, 9, 15, 3.2); });
      b.group(ramp(c[1]), 1.4, function (m) { m.S(7, 11, 13, 17, 2.4); });
      b.group(ramp(c[0]), 2, function (m) { m.P([[9, 13], [18, 3], [21, 3], [21, 6], [11, 15]]); });
    },
    sword: function (b, c) {
      b.group(ramp(c[2]), 1.6, function (m) { m.S(3.5, 20.5, 8, 16, 2.8); m.E(3, 21, 2, 2); });
      b.group(ramp(c[1]), 1.5, function (m) { m.S(5.5, 11, 13, 18.5, 2.6); });
      b.group(ramp(c[0]), 2, function (m) { m.P([[8.5, 13.5], [19, 3], [22.5, 1.5], [21, 5], [10.5, 15.5]]); });
      b.line(11, 13, 19, 5, WHITE);
    },
    spear: function (b, c) {
      b.group(ramp(c[2]), 1.4, function (m) { m.S(2, 22, 16, 8, 2.2); });
      b.group(ramp(c[0]), 2, function (m) { m.P([[13.5, 8], [18, 3], [22.5, 1.5], [21, 6], [16, 10.5]]); });
      b.rect(13, 9, 2, 2, c[1]);
    },
    bow: function (b, c) {
      b.line(7, 3, 7, 21, "#e8e8f4");
      b.group(ramp(c[0]), 1.6, function (m) { m.S(7, 3, 15, 6, 2.6); m.S(15, 6, 18, 12, 2.6); m.S(18, 12, 15, 18, 2.6); m.S(15, 18, 7, 21, 2.6); });
      b.group(ramp(c[2]), 1.4, function (m) { m.S(17, 10, 17, 14, 3.4); });
      b.rect(3, 12, 13, 1, c[1]); b.rect(2, 11, 2, 3, c[1]);
    },
    whip: function (b, c) {
      b.group(ramp(c[0]), 1.4, function (m) { m.S(8, 16, 13, 8, 2.2); m.S(13, 8, 19, 5, 2.2); m.S(19, 5, 21, 10, 2.2); m.S(21, 10, 17, 14, 2.2); m.S(17, 14, 14, 12, 2); });
      b.group(ramp(c[2]), 1.6, function (m) { m.S(3, 21, 8, 16, 3.4); });
    },
    staff: function (b, c) {
      b.group(ramp(c[2]), 1.4, function (m) { m.S(4, 22, 15, 9, 2.4); });
      b.group(ramp(c[1]), 1.4, function (m) { m.S(13, 9, 14, 3, 2); m.S(15, 11, 21, 10, 2); });
      b.group(ramp(c[0]), 3, function (m) { m.E(18, 6, 4, 4); });
      b.set(16, 4, WHITE); b.set(17, 4, WHITE); b.set(16, 5, WHITE);
    },
    boomerang: function (b, c) {
      b.group(ramp(c[0]), 2.4, function (m) { m.S(4, 6, 12, 17, 4.6); m.S(12, 17, 20, 6, 4.6); });
      b.group(ramp(c[2]), 1.6, function (m) { m.E(4, 6, 2.4, 2.4); m.E(20, 6, 2.4, 2.4); });
    },
    axe: function (b, c) {
      b.group(ramp(c[2]), 1.4, function (m) { m.S(4, 22, 16, 6, 2.6); });
      b.group(ramp(c[0]), 2.4, function (m) { m.P([[11, 5], [16, 1.5], [22, 5], [22.5, 12], [17, 13], [18, 8], [14, 9]]); });
      b.line(20, 5, 21, 11, WHITE);
    },
    shield: function (b, c) {
      b.group(ramp(c[1]), 2, function (m) { m.P([[3, 2], [21, 2], [21, 12], [12, 23], [3, 12]]); });
      b.group(ramp(c[0]), 3, function (m) { m.P([[5, 4], [19, 4], [19, 11.5], [12, 20.5], [5, 11.5]]); });
      b.rect(11, 6, 2, 11, c[2]); b.rect(7, 9, 10, 2, c[2]);
    },
    armor: function (b, c) {
      b.group(ramp(c[0]), 3, function (m) { m.P([[5, 4], [9, 2.5], [12, 6], [15, 2.5], [19, 4], [22, 9], [18, 10.5], [18, 22], [6, 22], [6, 10.5], [2, 9]]); });
      b.rect(7, 16, 10, 1, c[1]); b.rect(7, 19, 10, 1, c[1]); b.line(9, 4, 12, 8, c[1]); b.line(15, 4, 12, 8, c[1]);
      b.rect(11, 10, 2, 3, c[2]); b.set(11, 10, WHITE);
    },
    cape: function (b, c) {
      b.group(ramp(c[0]), 3.5, function (m) { m.P([[7, 3], [17, 3], [22, 21], [17, 19], [12, 22.5], [7, 19], [2, 21]]); });
      b.line(9, 7, 7, 18, c[1]); b.line(15, 7, 17, 18, c[1]); b.line(12, 6, 12, 20, c[1]);
      b.group(ramp(c[2]), 1.4, function (m) { m.R(8, 2, 8, 3); });
    },
    ring: function (b, c) {
      b.group(ramp(c[0]), 2, function (m) { m.E(12, 15, 7.4, 7.4); });
      b.ell(12, 15, 4, 4, null);
      b.group(ramp(c[2]), 2, function (m) { m.P([[8.5, 6], [12, 2], [15.5, 6], [12, 10]]); });
      b.set(11, 4, WHITE); b.set(12, 4, WHITE);
    },
    feather: function (b, c) {
      b.group(ramp(c[0]), 2.6, function (m) { m.P([[5, 20], [8, 10], [15, 3], [21, 2.5], [20, 9], [13, 16]]); });
      b.line(3, 22, 18, 6, c[2]); b.line(9, 13, 12, 12, c[1]); b.line(12, 9, 16, 9, c[1]); b.line(10, 16, 14, 14, c[1]);
    },
    book: function (b, c) {
      b.group(ramp(c[0]), 2.5, function (m) { m.R(4, 2, 16, 20); });
      b.rect(4, 2, 2, 20, c[1]); b.rect(6, 19, 14, 2, WHITE); b.rect(6, 20, 14, 1, "#c8c8dc");
      b.rect(9, 6, 8, 5, c[2]); b.rect(10, 8, 6, 1, c[1]);
    },
    glasses: function (b, c) {
      b.group(ramp(c[0]), 1.6, function (m) { m.E(6.5, 13, 5, 5); m.E(17.5, 13, 5, 5); m.R(10, 12, 4, 2); m.S(2, 11, 1, 8, 1.6); m.S(22, 11, 23, 8, 1.6); });
      b.ell(6.5, 13, 3, 3, c[2]); b.ell(17.5, 13, 3, 3, c[2]);
      b.set(5, 11, WHITE); b.set(16, 11, WHITE);
    },
    amulet: function (b, c) {
      for (var a = 0; a <= 20; a++) { var t = a / 20 * Math.PI; b.set(12 - Math.cos(t) * 7, 9 - Math.sin(t) * 7, c[1]); }
      b.line(5, 9, 10, 12, c[1]); b.line(19, 9, 14, 12, c[1]);
      b.group(ramp(c[0]), 3, function (m) { m.P([[12, 9.5], [17.5, 15.5], [12, 22.5], [6.5, 15.5]]); });
      b.rect(11, 14, 2, 3, c[2]); b.set(10, 13, WHITE);
    },
    boots: function (b, c) {
      b.group(ramp(c[0]), 3, function (m) { m.P([[7, 3], [14, 3], [14, 13], [20, 15], [22, 20], [7, 20]]); });
      b.group(ramp(c[1]), 1.4, function (m) { m.R(6, 20, 17, 2.4); });
      b.group(ramp(c[2]), 1.4, function (m) { m.R(6, 2, 9, 3.4); });
    }
  };
  var itemBuf = null;
  /* そうびの アイコンを px ピクセルの 正方形で 描く。silhouette が true なら かげだけ（まだ 持っていない） */
  function item(canvas, shape, colors, px, silhouette) {
    if (!ITEMS[shape]) return false;
    if (!itemBuf) itemBuf = new P.Buf(N, N);
    itemBuf.clear();
    ITEMS[shape](itemBuf, colors);
    itemBuf.outline();
    if (silhouette) for (var i = 0; i < itemBuf.px.length; i++) if (itemBuf.px[i]) itemBuf.px[i] = [42, 42, 74];
    var dpr = window.devicePixelRatio || 1, F = Math.max(1, Math.ceil(px * dpr / N));
    canvas.width = canvas.height = N * F;
    canvas.style.width = canvas.style.height = px + "px";
    canvas.style.imageRendering = "auto";
    var cx = canvas.getContext("2d");
    cx.imageSmoothingEnabled = false;
    cx.clearRect(0, 0, canvas.width, canvas.height);
    cx.drawImage(itemBuf.render(), 0, 0, canvas.width, canvas.height);
    return true;
  }

  /* ---------- たからばこ（32×28） ---------- */
  var chestBuf = null;
  function chest(canvas, open, px) {
    var CW = 32, CH = 28;
    if (!chestBuf) chestBuf = new P.Buf(CW, CH);
    var b = chestBuf, wood = ramp("#a8703a"), dark = ramp("#6a4424"), gold = ramp(GOLD), i;
    b.clear();
    if (open) {
      /* ふたが うしろに ひらいて、中から 金色の ひかり */
      b.group(dark, 3, function (m) { m.P([[4, 3], [28, 3], [29, 12], [3, 12]]); });
      b.group(gold, 1.6, function (m) { m.R(7, 3, 3, 9); m.R(22, 3, 3, 9); });
      b.group(ramp("#ffe27a", "#b06a1a", "#ffffff"), 3, function (m) { m.E(16, 13.5, 11.5, 3.6); });
      [[9, 8], [16, 5], [23, 9], [13, 10], [20, 7]].forEach(function (q, k) { b.set(q[0], q[1], WHITE); if (k % 2 === 0) { b.set(q[0] - 1, q[1], "#fff3c4"); b.set(q[0] + 1, q[1], "#fff3c4"); b.set(q[0], q[1] - 1, "#fff3c4"); b.set(q[0], q[1] + 1, "#fff3c4"); } });
    } else {
      b.group(wood, 4, function (m) { m.E(16, 11, 13, 7.5); m.R(3, 10, 26, 4); });
      for (i = 6; i < 27; i += 5) b.line(i, 5, i, 12, dark[1]);
      b.group(gold, 1.6, function (m) { m.R(7, 4.2, 3, 10); m.R(22, 4.2, 3, 10); });
    }
    b.group(wood, 3.5, function (m) { m.R(3, 14, 26, 12); });
    for (i = 18; i < 26; i += 4) b.rect(4, i, 24, 1, dark[1]);
    b.group(gold, 1.6, function (m) { m.R(7, 14, 3, 12); m.R(22, 14, 3, 12); });
    b.group(gold, 1.4, function (m) { m.R(3, 13.4, 26, 2); });
    b.group(gold, 2, function (m) { m.R(13.5, 13, 5, 6); });
    b.rect(15.5, 15, 1, 2, "#3a2a1a");
    b.outline();
    var dpr = window.devicePixelRatio || 1, F = Math.max(1, Math.ceil(px * dpr / CW));
    canvas.width = CW * F; canvas.height = CH * F;
    canvas.style.width = px + "px"; canvas.style.height = Math.round(px * CH / CW) + "px";
    canvas.style.imageRendering = "auto";
    var c = canvas.getContext("2d");
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, canvas.width, canvas.height);
    c.drawImage(b.render(), 0, 0, canvas.width, canvas.height);
  }

  /* 文字の 中に まざる 小さな しるし（12×12） */
  function heart(col, shine) {
    return function (b) {
      b.group(ramp(col), 2.2, function (m) { m.E(4, 4.5, 2.6, 2.6); m.E(8, 4.5, 2.6, 2.6); m.P([[1.5, 5.5], [10.5, 5.5], [6, 10.7]]); });
      if (shine) { b.set(3, 3, WHITE); b.set(2, 4, WHITE); }
    };
  }
  function star(col, shine) {
    return function (b) {
      var pts = [];
      for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 2.3 : 5.2; pts.push([6 + Math.cos(a) * r, 6.4 + Math.sin(a) * r]); }
      b.group(ramp(col), 2, function (m) { m.P(pts); });
      if (shine) b.set(5, 4, WHITE);
    };
  }
  var SMALL = { "♥": heart("#ff5d7a", true), "♡": heart("#3b2f52", false), "★": star("#ffd23b", true), "☆": star("#3a3a6a", false) };
  var SMALL_RE = /[♥♡★☆]/;

  /* 絵文字の 1文字目だけで 見る（うしろに つく 見えない 記号・つなぎ文字は むしする） */
  function keyOf(text) {
    var t = (text || "").replace(/^\s+|\s+$/g, "");
    if (!t || t.length > 8) return null;
    var cp = t.codePointAt ? t.codePointAt(0) : t.charCodeAt(0);
    var k = String.fromCodePoint ? String.fromCodePoint(cp) : t.charAt(0);
    return ICONS[k] ? k : null;
  }

  var cache = {};
  function sprite(key) {
    if (cache[key]) return cache[key];
    var n = SMALL[key] ? 12 : N, b = new P.Buf(n, n);
    (SMALL[key] || ICONS[key])(b);
    b.outline(key === "♡" || key === "☆" ? "#241c3a" : undefined);
    var cv = P.mk(n, n);
    b.blit(cv.getContext("2d"), 0, 0);
    return (cache[key] = cv);
  }

  /* px ピクセルの 正方形で 描く */
  function draw(canvas, key, px) {
    var n = SMALL[key] ? 12 : N;
    var dpr = window.devicePixelRatio || 1, F = Math.max(1, Math.ceil(px * dpr / n));
    canvas.width = canvas.height = n * F;
    canvas.style.width = canvas.style.height = px + "px";
    canvas.style.imageRendering = "auto";
    var c = canvas.getContext("2d");
    c.imageSmoothingEnabled = false;
    c.drawImage(sprite(key), 0, 0, canvas.width, canvas.height);
  }

  /* 要素の 中身が 絵文字 1つ なら、ドット絵の キャンバスに 置きかえる（大きさは 文字の 大きさ ×1.3） */
  function swap(el) {
    if (el.firstChild && el.firstChild.nodeName === "CANVAS") return;
    var key = keyOf(el.textContent);
    if (!key) return;
    var fs = parseFloat(window.getComputedStyle(el).fontSize) || 24;
    var cv = document.createElement("canvas");
    cv.className = "px-icon";
    cv.setAttribute("aria-hidden", "true");
    draw(cv, key, Math.round(fs * 1.3 / 4) * 4);
    el.textContent = "";
    el.appendChild(cv);
  }
  /* 文字の 中の ♥ ♡ ★ ☆ を、同じ 高さの ドット絵に 置きかえる（ほかの 文字は そのまま） */
  function inline(el, set, mul) {
    var nodes = [], i, j;
    for (i = 0; i < el.childNodes.length; i++) if (el.childNodes[i].nodeType === 3 && /[^\x00-\u2000]/.test(el.childNodes[i].nodeValue)) nodes.push(el.childNodes[i]);
    if (!nodes.length) return;
    var px = 0;
    for (i = 0; i < nodes.length; i++) {
      var text = nodes[i].nodeValue, frag = document.createDocumentFragment(), run = "", hit = false;
      for (j = 0; j < text.length;) {
        var cp = text.codePointAt(j), ch = String.fromCodePoint(cp), len = ch.length;
        if (!set[ch]) { run += ch; j += len; continue; }
        /* うしろに つく 見えない 記号（U+FE0F）と、つなぎ文字（U+200D）で つながる 絵文字も いっしょに 置きかえる */
        j += len;
        while (j < text.length) {
          var nx = text.charCodeAt(j);
          if (nx === 0xFE0F) { j++; continue; }
          if (nx === 0x200D) { j++; j += String.fromCodePoint(text.codePointAt(j)).length; continue; }
          break;
        }
        hit = true;
        if (run) { frag.appendChild(document.createTextNode(run)); run = ""; }
        if (!px) px = Math.round((parseFloat(window.getComputedStyle(el).fontSize) || 16) * mul);
        var cv = document.createElement("canvas");
        cv.className = "px-inline";
        cv.setAttribute("role", "img"); cv.setAttribute("aria-label", ch);
        draw(cv, ch, px);
        frag.appendChild(cv);
      }
      if (!hit) continue;
      if (run) frag.appendChild(document.createTextNode(run));
      el.replaceChild(frag, nodes[i]);
    }
  }
  function apply(root) {
    var list = (root || document).querySelectorAll(SELECTOR), i;
    for (i = 0; i < list.length; i++) swap(list[i]);
    list = (root || document).querySelectorAll(INLINE_SELECTOR);
    for (i = 0; i < list.length; i++) inline(list[i], SMALL, 1.1);
    list = (root || document).querySelectorAll(LABEL_SELECTOR);
    for (i = 0; i < list.length; i++) inline(list[i], ICONS, 1.25);
  }

  /* あとから 作られる ボタン（科目・へや・対策項目）も 置きかえる */
  function watch() {
    apply(document);
    if (typeof MutationObserver === "undefined") return;
    var pending = false;
    new MutationObserver(function () {
      if (pending) return;
      pending = true;
      setTimeout(function () { pending = false; apply(document); }, 0);
    }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", watch); else watch();

  return { ICONS: ICONS, ITEMS: ITEMS, draw: draw, item: item, chest: chest, apply: apply };
})();
