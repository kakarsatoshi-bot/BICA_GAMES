/* =========================================================
 * はじめての ぼうけん（入門）の しくみ（js/lessons.js）
 * 中身は js/lessons_data.js。ここは「絵を うごかす」「さわって ためす」「クリアの きろく」を うけもつ。
 *
 * ことばを 読ませるより、見て・さわって わかる ことを だいじにする：
 *  - 👀 みる     … マウス・キーボード・画面の 絵が、じっさいの うごきを くりかえし 見せる
 *  - ✋ やってみる … じっさいに クリック／ダブルクリック／ドラッグ／キーを おす。できたら ⭕ で つぎへ
 *                   しばらく できないと、👆 の 手が おてほんを 見せる（ことばの せつめいは 出さない）
 *  - ❓ クイズ   … 絵の カードを えらぶ。まちがえても ♥ は へらない。何回でも えらべる
 *  - 🔊 よみあげ … 字が にがてな人のために、ブラウザの 音声で ひとことを よむ（ON／OFF は save.lessonVoice）
 *
 * きろく：save.lessons[しょうの id] = { done: 1, at: クリアした時刻, clears: 回数 }
 * EXP は はじめて クリアした ときだけ（くりかえして ランキングを あげる ことが できないように）。
 * ========================================================= */
var LESSON_XP = 15;       // しょうを はじめて クリアしたときの EXP
var LESSON_MEDALS = 5;    // しょうを はじめて クリアしたときの まなびメダル

var Lesson = (function () {
  /* ---------- データ ---------- */
  function subjects() {
    var list = [];
    COURSES.forEach(function (c) { (c.lessons || []).forEach(function (s) { list.push(s); }); });
    return list;
  }
  function subjectDef(key) {
    return subjects().filter(function (s) { return s.key === key; })[0] || null;
  }
  function isDone(chap) { return !!(save.lessons && save.lessons[chap.id] && save.lessons[chap.id].done); }
  function doneCount(sub) { return sub.chapters.filter(isDone).length; }
  function unlocked(sub, i) { return i === 0 || isDone(sub.chapters[i - 1]); }

  function el(tag, cls, text, parent) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }

  /* ---------- いまの しょう ---------- */
  var cur = null;   // { sub, chap, idx, step, ok, timers, keys, token }
  var lastSub = null;   // クリア画面で ✕ を おしたときに もどる へや

  /* ---------- 音声（よみあげ） ---------- */
  var canSpeak = typeof window.speechSynthesis !== "undefined" && typeof window.SpeechSynthesisUtterance !== "undefined";
  function stripEmoji(s) {
    return String(s || "").replace(/[\u{1F000}-\u{1FFFF}←-⇿⌀-⏿①-➿⬀-⯿️‍]/gu, " ")
      .replace(/\s+/g, " ").trim();
  }
  function speak(text) {
    if (!canSpeak) return;
    try {
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = "ja-JP";
      u.rate = 0.95;
      window.speechSynthesis.speak(u);
    } catch (e) { /* よめない端末では なにもしない */ }
  }
  function stopSpeak() { if (canSpeak) try { window.speechSynthesis.cancel(); } catch (e) {} }
  function sayStep(step) { speak(step.say || stripEmoji(step.cap)); }
  function voiceOn() { return !!(save && save.lessonVoice); }
  function renderVoiceBtn() {
    var b = document.getElementById("lesson-voice");
    if (!b) return;
    b.classList.toggle("hidden", !canSpeak);
    b.textContent = voiceOn() ? "🔊" : "🔈";
    b.classList.toggle("is-on", voiceOn());
    b.setAttribute("aria-label", voiceOn() ? "よみあげ オン" : "よみあげ オフ");
  }

  /* =========================================================
   * 絵の 部品（ctx）。1ステップごとに 作りなおす
   * ======================================================= */
  function makeCtx(stage, step) {
    var token = cur.token;
    var c = {
      stage: stage,
      layer: stage,
      step: step,
      isDo: step.kind === "do",
      isQuiz: step.kind === "quiz",
      target: null,
      el: el,
      live: function () { return cur && cur.token === token; },
      after: function (ms, fn) {
        /* 「はじめる」を おすまでは うごかさない（あんないを 読んでから はじまるように）。おしたら まとめて うごかす */
        if (cur.gated) { cur.pending.push([ms, fn]); return null; }
        var id = setTimeout(function () { if (c.live()) fn(); }, ms);
        cur.timers.push(id);
        return id;
      },
      /* 👀 みる：reset → 時間ごとの うごき を くりかえす（list は [待つms, fn] の ならび） */
      loop: function (reset, list, gap) {
        var first = true;
        function run() {
          if (!c.live()) return;
          reset();
          var t = 0;
          list.forEach(function (s) { t += s[0]; c.after(t, s[1]); });
          c.after(t + (gap || 1400), function () {
            if (first) { first = false; nudgeNext(); }
            run();
          });
        }
        c.after(250, run);
      },
      onKey: function (fn) {
        var h = function (e) { if (c.live() && !cur.gated) fn(e); };
        document.addEventListener("keydown", h, true);
        cur.keys.push(h);
      },
      done: function () { stepDone(); },
      miss: function (target) {
        if (cur.ok) return;
        Sound.soft();
        c.stage.classList.remove("ls-shake");
        void c.stage.offsetWidth;
        c.stage.classList.add("ls-shake");
        c.hint(target);
      },
      /* 👆 の手が、おてほんの ばしょを トントンと しめす */
      hint: function (target) {
        var t = target || (typeof c.target === "function" ? c.target() : c.target);
        if (!t || cur.ok) return;
        var old = c.layer.querySelector(".ls-ghost");
        if (old) old.remove();
        var g = el("div", "ls-ghost", "👆", c.layer);
        var p = c.posOf(t);
        g.style.left = p.x + "%";
        g.style.top = p.y + "%";
        t.classList.add("ls-target-glow");
        c.after(2600, function () { g.remove(); });
      },
      /* el の まんなかが layer の どこか（%） */
      posOf: function (e, layer) {
        var L = (layer || c.layer).getBoundingClientRect(), r = e.getBoundingClientRect();
        if (!L.width) return { x: 50, y: 50 };
        return { x: (r.left + r.width / 2 - L.left) / L.width * 100, y: (r.top + r.height / 2 - L.top) / L.height * 100 };
      },
      place: function (e, x, y) { e.style.left = x + "%"; e.style.top = y + "%"; return e; },
      pop: function (text, target, cls) {
        var p = c.posOf(target);
        var b = el("div", "ls-pop" + (cls ? " " + cls : ""), text, c.layer);
        c.place(b, p.x, p.y);
        c.after(1100, function () { b.remove(); });
        return b;
      }
    };

    /* モニター（中の「画面」が layer になる） */
    c.monitor = function (opts) {
      opts = opts || {};
      var mon = el("div", "ls-monitor" + (opts.wide ? " wide" : ""), null, stage);
      var scr = el("div", "ls-screen", null, mon);
      if (opts.taskbar !== false) {
        var tb = el("div", "ls-taskbar", null, scr);
        el("span", "ls-start", "⊞", tb);
        c.clock = el("span", "ls-clock", "12:00", tb);
      }
      c.layer = scr;
      return scr;
    };
    /* デスクトップの アイコン（emoji の絵＋下に小さな名前） */
    c.icon = function (pic, x, y, label, parent) {
      var ic = el("div", "ls-icon", null, parent || c.layer);
      el("span", "ls-icon-pic", pic, ic);
      if (label) el("span", "ls-icon-label", label, ic);
      c.place(ic, x, y);
      return ic;
    };
    /* ファイル（白い紙の上に 絵） */
    c.file = function (pic, x, y, parent) {
      var f = el("div", "ls-icon ls-file", null, parent || c.layer);
      var paper = el("span", "ls-paper", null, f);
      el("span", "ls-paper-pic", pic || "", paper);
      c.place(f, x, y);
      return f;
    };
    /* フォルダ（はこ。右下に 中身の しるし） */
    c.folder = function (badge, x, y, parent) {
      var f = el("div", "ls-icon ls-folder", null, parent || c.layer);
      el("span", "ls-icon-pic", "📁", f);
      if (badge) el("span", "ls-folder-badge", badge, f);
      c.place(f, x, y);
      return f;
    };
    /* 画面の やじるし（ほんものの マウスの かわりに うごく） */
    c.cursor = function (x, y) {
      var cu = el("div", "ls-cursor", null, c.layer);
      cu.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 1 L2 19 L7 14.5 L10.5 22 L13.5 20.7 L10 13.3 L16.5 13.3 Z" fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/></svg>';
      c.place(cu, x == null ? 80 : x, y == null ? 80 : y);
      return {
        el: cu,
        to: function (t, ms) {
          cu.style.transitionDuration = (ms == null ? 700 : ms) + "ms";
          if (Array.isArray(t)) c.place(cu, t[0], t[1]);
          else { var p = c.posOf(t); c.place(cu, p.x, p.y); }
        },
        jump: function (x2, y2) { cu.style.transitionDuration = "0ms"; c.place(cu, x2, y2); },
        hide: function () { cu.classList.add("hidden"); }
      };
    };
    /* つくえの上の マウス（ボタンが 光る） */
    c.mouse = function () {
      var m = el("div", "ls-mouse", null, stage);
      m.innerHTML = '<svg viewBox="0 0 60 96" aria-hidden="true">' +
        '<path d="M30 4 C30 -4 30 -4 30 -10" stroke="#9a9ac0" stroke-width="3" fill="none"/>' +
        '<rect x="4" y="6" width="52" height="86" rx="26" fill="#e8e8f2" stroke="#222" stroke-width="3"/>' +
        '<path class="ls-mb ls-mb-l" d="M30 8 L30 42 L6 42 L6 32 A24 24 0 0 1 30 8 Z" stroke="#222" stroke-width="2"/>' +
        '<path class="ls-mb ls-mb-r" d="M30 8 A24 24 0 0 1 54 32 L54 42 L30 42 Z" stroke="#222" stroke-width="2"/>' +
        '<rect x="26" y="16" width="8" height="14" rx="4" fill="#555"/></svg>';
      return {
        el: m,
        /* side: "l" | "r"、times: 何回 おすか、hold: おしたままに するか */
        press: function (side, times, hold) {
          var b = m.querySelector(".ls-mb-" + (side || "l"));
          var n = times || 1;
          for (var i = 0; i < n; i++) {
            (function (k) {
              c.after(k * 200, function () {
                b.classList.add("on");
                Sound.select();
                if (!hold) c.after(130, function () { b.classList.remove("on"); });
              });
            })(i);
          }
        },
        release: function () { m.querySelectorAll(".ls-mb").forEach(function (b) { b.classList.remove("on"); }); },
        light: function (side) { m.querySelector(".ls-mb-" + side).classList.add("glow"); },
        slide: function (dx, dy) { m.style.transform = "translate(" + (dx || 0) + "%, " + (dy || 0) + "%)"; }
      };
    };
    /* ミニ キーボード（日本の キーボードの ならびを ちいさく。だいじな キーだけ 名前を出す） */
    c.keyboard = function (parent) {
      var kb = el("div", "ls-kb", null, parent || stage);
      var rows = [
        [["Zen", "半/全", 1.2], ["1"], ["2"], ["3"], ["4"], ["5"], ["6"], ["7"], ["8"], ["9"], ["0"], ["-", "-"], ["^", "^"], ["BS", "BS ⌫", 1.8]],
        [["Tab", "Tab", 1.5], ["Q"], ["W"], ["E"], ["R"], ["T"], ["Y"], ["U"], ["I"], ["O"], ["P"], ["@", "@"], ["[", "["], ["Enter", "Enter ↵", 1.5]],
        [["Caps", "", 1.8], ["A"], ["S"], ["D"], ["F"], ["G"], ["H"], ["J"], ["K"], ["L"], [";", ";"], ["*", "*"], ["]", "]"], ["Enter2", "", 1.2]],
        [["Shift", "Shift", 2.3], ["Z"], ["X"], ["C"], ["V"], ["B"], ["N"], ["M"], [",", ","], [".", "."], ["/", "/"], ["ShiftR", "Shift", 2.7]],
        [["Ctrl", "Ctrl", 1.6], ["Win", "⊞", 1], ["Alt", "Alt", 1], ["Muhenkan", "", 1.2], ["Space", "", 5], ["Henkan", "", 1.2], ["AltR", "Alt", 1], ["CtrlR", "Ctrl", 1.6]]
      ];
      var keys = {};
      rows.forEach(function (row) {
        var r = el("div", "ls-kb-row", null, kb);
        row.forEach(function (k) {
          var id = k[0], label = k.length > 1 ? k[1] : k[0];
          var key = el("div", "ls-key", label, r);
          key.style.flexGrow = k[2] || 1;
          key.dataset.key = id;
          keys[id] = key;
        });
      });
      /* Enter は 2だんに またがる形。どちらを光らせても 両方 光る */
      function ids(id) { return id === "Enter" ? ["Enter", "Enter2"] : [id]; }
      return {
        el: kb,
        key: function (id) { return keys[id]; },
        light: function (list, on) {
          list.forEach(function (id) { ids(id).forEach(function (i) { if (keys[i]) keys[i].classList.toggle("lit", on !== false); }); });
        },
        press: function (list) {
          list.forEach(function (id) {
            ids(id).forEach(function (i) {
              if (!keys[i]) return;
              keys[i].classList.add("down");
              c.after(220, function () { keys[i].classList.remove("down"); });
            });
          });
        }
      };
    };
    /* キーの 絵（[Ctrl] ＋ [C]） */
    c.keycaps = function (list, parent, cls) {
      var w = el("span", "ls-caps" + (cls ? " " + cls : ""), null, parent);
      list.forEach(function (k, i) {
        if (i) el("span", "ls-plus", "＋", w);
        el("kbd", "ls-cap", k, w);
      });
      return w;
    };
    /* Excel の 画面（リボン・数式バー・ます目） */
    c.sheet = function (opts) {
      opts = opts || {};
      var scr = c.monitor({ taskbar: false, wide: true });
      var app = el("div", "ls-xl", null, scr);
      var bar = el("div", "ls-xl-title", null, app);
      el("span", "ls-xl-logo", "X", bar);
      el("span", null, "Excel", bar);
      var ribbon = el("div", "ls-xl-ribbon", null, app);
      var fbar = el("div", "ls-xl-fbar", null, app);
      var nameBox = el("span", "ls-xl-name", "", fbar);
      el("span", "ls-xl-fx", "fx", fbar);
      var fx = el("span", "ls-xl-formula", "", fbar);
      var cols = opts.cols || 5, rows = opts.rows || 6;
      var grid = el("div", "ls-xl-grid", null, app);
      grid.style.gridTemplateColumns = "0.6fr repeat(" + cols + ", 1fr)";
      var cells = {}, colHeads = {}, rowHeads = {};
      el("div", "ls-xl-corner", "", grid);
      for (var ci = 0; ci < cols; ci++) {
        var L = String.fromCharCode(65 + ci);
        colHeads[L] = el("div", "ls-xl-head ls-xl-colhead", L, grid);
      }
      for (var ri = 1; ri <= rows; ri++) {
        rowHeads[ri] = el("div", "ls-xl-head ls-xl-rowhead", String(ri), grid);
        for (var cj = 0; cj < cols; cj++) {
          var ref = String.fromCharCode(65 + cj) + ri;
          var cell = el("div", "ls-xl-cell", "", grid);
          cell.dataset.ref = ref;
          cells[ref] = cell;
        }
      }
      var S = {
        app: app, ribbon: ribbon, grid: grid, fx: fx, nameBox: nameBox,
        cell: function (ref) { return cells[ref]; },
        cells: cells,
        colHead: function (L) { return colHeads[L]; },
        rowHead: function (n) { return rowHeads[n]; },
        set: function (ref, v, cls) {
          var e = cells[ref];
          e.textContent = v == null ? "" : String(v);
          e.classList.toggle("num", typeof v === "number" || /^-?\d+(\.\d+)?$/.test(String(v)));
          if (cls) e.classList.add(cls);
          return e;
        },
        select: function (ref) {
          Object.keys(cells).forEach(function (k) { cells[k].classList.remove("sel"); });
          Object.keys(colHeads).forEach(function (k) { colHeads[k].classList.remove("on"); });
          Object.keys(rowHeads).forEach(function (k) { rowHeads[k].classList.remove("on"); });
          if (!ref) { nameBox.textContent = ""; return; }
          cells[ref].classList.add("sel");
          colHeads[ref.charAt(0)].classList.add("on");
          rowHeads[ref.slice(1)].classList.add("on");
          nameBox.textContent = ref;
        },
        /* B2:B4 のような はんい（たて1れつ）の セル */
        range: function (from, to) {
          var L = from.charAt(0), a = +from.slice(1), b = +to.slice(1), out = [];
          for (var i = a; i <= b; i++) out.push(cells[L + i]);
          return out;
        }
      };
      return S;
    };
    /* ドラッグできる ものに する。onDrop(x%, y%) が true を かえせば その場に のこす。false なら もとに もどる */
    c.draggable = function (item, onDrop) {
      var home = null, dragging = false, offX = 0, offY = 0;
      item.classList.add("ls-draggable");
      item.addEventListener("pointerdown", function (e) {
        if (cur.ok && !item.dataset.multi) return;
        if (item.dataset.locked) return;
        e.preventDefault();
        dragging = true;
        home = home || { x: parseFloat(item.style.left), y: parseFloat(item.style.top) };
        var p = c.posOf(item);
        var L = c.layer.getBoundingClientRect();
        offX = (e.clientX - L.left) / L.width * 100 - p.x;
        offY = (e.clientY - L.top) / L.height * 100 - p.y;
        item.classList.add("dragging");
        try { item.setPointerCapture(e.pointerId); } catch (err) {}
      });
      item.addEventListener("pointermove", function (e) {
        if (!dragging) return;
        var L = c.layer.getBoundingClientRect();
        var x = (e.clientX - L.left) / L.width * 100 - offX;
        var y = (e.clientY - L.top) / L.height * 100 - offY;
        c.place(item, Math.max(0, Math.min(100, x)), Math.max(0, Math.min(100, y)));
      });
      function end() {
        if (!dragging) return;
        dragging = false;
        item.classList.remove("dragging");
        var p = c.posOf(item);
        if (!onDrop(p.x, p.y)) {
          item.classList.add("ls-back");
          c.place(item, home.x, home.y);
          c.after(350, function () { item.classList.remove("ls-back"); });
        }
      }
      item.addEventListener("pointerup", end);
      item.addEventListener("pointercancel", end);
      return { home: function () { return home; } };
    };
    /* (x, y) が target の上か（すこし ひろめに みる） */
    c.over = function (x, y, target) {
      var p = c.posOf(target);
      return Math.abs(p.x - x) < 11 && Math.abs(p.y - y) < 16;
    };
    /* ダブルクリック（指でも すばやく 2かい タップで 同じ）。single は 1かい目の とき */
    c.onDouble = function (target, onDouble, onSingle) {
      var last = 0, timer = null;
      target.addEventListener("pointerdown", function (e) {
        e.preventDefault();
        var now = Date.now();
        if (now - last < 500) {
          last = 0;
          clearTimeout(timer);
          onDouble();
        } else {
          last = now;
          if (onSingle) onSingle(true);
          clearTimeout(timer);
          timer = setTimeout(function () { if (last && c.live() && onSingle) onSingle(false); }, 520);
        }
      });
    };
    /* みぎクリック（指では ながおし） */
    c.onRight = function (target, onRight, onLeft) {
      var press = null;
      target.addEventListener("contextmenu", function (e) { e.preventDefault(); onRight(); });
      target.addEventListener("pointerdown", function (e) {
        if (e.pointerType === "mouse") { if (e.button === 0 && onLeft) onLeft(); return; }
        press = setTimeout(function () { press = null; if (c.live()) onRight(); }, 550);
      });
      ["pointerup", "pointerleave", "pointercancel"].forEach(function (ev) {
        target.addEventListener(ev, function () { if (press) { clearTimeout(press); press = null; if (onLeft && ev === "pointerup") onLeft(); } });
      });
    };
    return c;
  }

  /* 絵（ならべた 絵文字・キー・字）。pic シーン と クイズの カード で つかう */
  function renderPicItem(item, parent, c) {
    if (item && typeof item === "object") {
      if (item.keys) return c.keycaps(item.keys, parent);
      if (item.text != null) { var tx = el("span", "ls-pic-text", item.text, parent); if (item.u) tx.style.textDecoration = "underline"; return tx; }
    }
    return el("span", "ls-pic-item" + (item === "➡" || item === "⬇" || item === "＝" ? " ls-pic-arrow" : ""), item, parent);
  }

  /* =========================================================
   * シーン（js/lessons_data.js の scene）
   * ======================================================= */
  var SCENES = {
    /* 並べた 絵（まとめ・クイズの 問題） */
    pic: function (c, p) {
      var box = el("div", "ls-pic", null, c.stage);
      (p.rows || []).forEach(function (row, ri) {
        var r = el("div", "ls-pic-row", null, box);
        r.style.animationDelay = (ri * 0.25) + "s";
        row.forEach(function (it) { if (it !== "") renderPicItem(it, r, c); });
        /* ながい ならびは 字を ちいさく（ぶたいから はみ出さないように） */
        var len = row.reduce(function (n, it) {
          if (it === "") return n;
          if (it && it.keys) return n + it.keys.join("").length * 0.45 + 1;
          if (it && it.text != null) return n + String(it.text).length * 0.45 + 1;
          return n + Math.max(1, Array.from(String(it)).length) + 0.4;
        }, 0);
        /* ながい 文は 字を 小さくしすぎず、おりかえして 2ぎょうに する */
        if (len > 22) { r.style.fontSize = "3.9cqw"; r.classList.add("ls-pic-wrap"); }
        else if (len > 9) r.style.fontSize = Math.max(3.9, 84 / len) + "cqw";
      });
    },

    /* クイズ：まえ ➡ あと の もじの はこ（p.before・p.after は ぎょうの ならび） */
    editorQuiz: function (c, p) {
      var box = el("div", "ls-edq", null, c.stage);
      function ed(lines) {
        var e = el("div", "ls-editor ls-edq-box", null, box);
        lines.forEach(function (t, i) {
          var ln = el("div", "ls-line", null, e);
          el("span", null, t, ln);
          if (i === lines.length - 1) el("span", "ls-caret", "", ln);
        });
      }
      ed(p.before);
      el("span", "ls-pic-item ls-pic-arrow ls-edq-arrow", "➡", box);
      ed(p.after);
    },

    /* クイズ：セルに うちこんだ ところ（きめる まえ） */
    typingQuiz: function (c) {
      var S = c.sheet();
      S.set("B1", "てん");
      S.select("B2");
      S.cell("B2").textContent = "100";
      S.cell("B2").classList.add("editing");
      S.fx.textContent = "100";
      var nx = el("div", "ls-xl-goal", "⬇ ✅", S.app);
      nx.classList.add("ls-xl-next");
    },

    /* ---------- IPA：2しんすうの ランプ ----------
     * mode "onoff"（1つの ランプが つく・きえる）／"count"（0〜15 を かぞえる）、
     * target（クリックで その かずを つくる）、show（[0,1,1,0] の ように ならべて 見せるだけ） */
    bits: function (c, p) {
      var box = el("div", "ls-bits", null, c.stage);
      c.layer = box;
      var weights = p.mode === "onoff" ? [1] : [8, 4, 2, 1];
      var s = weights.map(function () { return 0; });
      if (p.show) s = p.show.slice();
      var row = el("div", "ls-bits-row", null, box);
      var lamps = weights.map(function (w, i) {
        var col = el("div", "ls-bit", null, row);
        el("div", "ls-bit-w", p.mode === "onoff" ? "" : String(w), col);
        var lamp = el("button", "ls-lamp", null, col);
        lamp.type = "button";
        lamp.setAttribute("aria-label", String(w));
        el("div", "ls-bit-d", "0", col);
        return { col: col, lamp: lamp };
      });
      var out = el("div", "ls-bits-out", null, box);
      var formula = el("div", "ls-bits-formula", "", out);
      var value = el("div", "ls-bits-value", "", out);
      var goal = null;
      function val() { return s.reduce(function (n, b, i) { return n + b * weights[i]; }, 0); }
      function render() {
        lamps.forEach(function (L, i) {
          L.lamp.classList.toggle("on", !!s[i]);
          L.col.querySelector(".ls-bit-d").textContent = String(s[i]);
        });
        var on = weights.filter(function (w, i) { return s[i]; });
        if (p.mode === "onoff") { formula.textContent = s[0] ? "💡 ＝ 1" : "⚫ ＝ 0"; value.textContent = ""; return; }
        if (p.show) { formula.textContent = s.join(""); value.textContent = "＝ ？"; return; }
        formula.textContent = on.length ? on.join(" ＋ ") : "0";
        value.textContent = "＝ " + val() + (p.hex ? "　➡ 16進 " + val().toString(16).toUpperCase() : "");
      }
      function setVal(n) { s = weights.map(function (w) { var b = n >= w ? 1 : 0; if (b) n -= w; return b; }); render(); }
      render();
      if (p.show) return;
      if (p.mode === "onoff") {
        c.loop(function () { s = [0]; render(); }, [[600, function () { s = [1]; render(); Sound.select(); }], [1100, function () { s = [0]; render(); }], [900, function () { s = [1]; render(); Sound.select(); }]], 1100);
        return;
      }
      if (p.mode === "count") {
        var list = [];
        for (var n = 1; n <= 15; n++) (function (k) { list.push([k === 1 ? 500 : 750, function () { setVal(k); value.classList.remove("ls-flash"); void value.offsetWidth; value.classList.add("ls-flash"); }]); })(n);
        c.loop(function () { setVal(0); }, list, 1500);
        return;
      }
      /* やってみる：ランプを おして target を つくる */
      goal = el("div", "ls-bits-goal", "🎯 " + (p.hex ? "16進 " + p.target.toString(16).toUpperCase() + "（＝ " + p.target + "）" : p.target), box);
      var want = weights.map(function (w) { return (p.target & w) ? 1 : 0; });
      c.target = function () {
        for (var i = 0; i < s.length; i++) if (s[i] !== want[i]) return lamps[i].lamp;
        return lamps[0].lamp;
      };
      lamps.forEach(function (L, i) {
        L.lamp.classList.add("ls-target");
        L.lamp.addEventListener("click", function () {
          if (cur.ok) return;
          s[i] = s[i] ? 0 : 1;
          Sound.select();
          render();
          if (val() === p.target) { goal.classList.add("ok"); c.done(); }
        });
      });
    },

    /* ---------- IPA：5だいそうち（データの ながれ） ---------- */
    five: function (c) {
      var box = el("div", "ls-five", null, c.stage);
      c.layer = box;
      function unit(pic, name, sub, x, y, cls) {
        var u = el("div", "ls-unit " + (cls || ""), null, box);
        el("div", "ls-unit-pic", pic, u);
        el("div", "ls-unit-name", name, u);
        if (sub) el("div", "ls-unit-sub", sub, u);
        c.place(u, x, y);
        return u;
      }
      var inp = unit("⌨️", "にゅうりょく", "入力装置", 12, 50);
      var mem = unit("💾", "きおく", "記憶装置（メモリ）", 46, 26);
      var cpu = unit("🧠", "CPU", "演算装置 ＋ 制御装置", 46, 76, "ls-unit-cpu");
      var outp = unit("🖥️", "しゅつりょく", "出力装置", 84, 50);
      [["➡", 28, 40], ["⬇", 52, 51], ["⬆", 40, 51], ["➡", 66, 40]].forEach(function (a) { c.place(el("div", "ls-five-arrow", a[0], box), a[1], a[2]); });
      var dot = el("div", "ls-flyer ls-five-data", "📄", box);
      var units = [inp, mem, cpu, mem, outp];
      function lit(u) { [inp, mem, cpu, outp].forEach(function (x) { x.classList.toggle("on", x === u); }); }
      var list = [];
      units.forEach(function (u, i) {
        list.push([i ? 900 : 300, function () {
          var q = c.posOf(u);
          dot.style.transitionDuration = i ? "700ms" : "0ms";
          c.place(dot, q.x, q.y - 12);
          lit(u);
          if (u === cpu) c.pop("けいさん！", cpu);
        }]);
      });
      c.loop(function () { lit(null); dot.style.transitionDuration = "0ms"; var q = c.posOf(inp); c.place(dot, q.x, q.y - 12); }, list, 1400);
    },

    /* ---------- なかまの はこへ わける（ドラッグ）。p.bins・p.items ---------- */
    bins: function (c, p) {
      var box = el("div", "ls-binsbox", null, c.stage);
      c.layer = box;
      var n = p.bins.length;
      var bins = {};
      p.bins.forEach(function (b, i) {
        var d = el("div", "ls-bin", null, box);
        d.style.width = Math.min(28, 94 / n - 2) + "cqw";
        el("div", "ls-bin-pic", b.pic, d);
        el("div", "ls-bin-label", b.label, d);
        el("div", "ls-bin-got", "", d);
        c.place(d, (i + 0.5) * 100 / n, 74);
        bins[b.key] = d;
      });
      var left = p.items.length;
      var items = shuffleCopy(p.items);
      items.forEach(function (it, i) {
        var e = el("div", "ls-bin-item ls-target" + (it.text ? " is-text" : ""), it.pic || it.text, box);
        /* ことばの カードは となりと かさならない はばで おりかえす */
        if (it.text) e.style.maxWidth = (94 / items.length - 1.5) + "cqw";
        e.dataset.multi = "1";
        c.place(e, (i + 0.5) * 100 / items.length, 22);
        c.draggable(e, function (x, y) {
          var keys = Object.keys(bins);
          for (var k = 0; k < keys.length; k++) {
            var b = bins[keys[k]];
            var q = c.posOf(b);
            if (Math.abs(q.x - x) < 50 / n && Math.abs(q.y - y) < 22) {
              if (keys[k] === it.bin) {
                e.dataset.locked = "1";
                e.classList.add("ls-gone");
                b.querySelector(".ls-bin-got").textContent += it.pic || "✅";
                if (it.text) b.classList.add("ls-bin-done");
                b.classList.add("ls-bounce");
                Sound.select();
                c.after(300, function () { b.classList.remove("ls-bounce"); });
                left--;
                if (left === 0) c.done();
                return true;
              }
              c.miss(bins[it.bin]);
              return false;
            }
          }
          return false;
        });
      });
      c.target = function () { return box.querySelector(".ls-bin-item:not(.ls-gone)"); };
    },

    /* ---------- IPA：ネットワーク（IPアドレス・パケット・ルータ） ---------- */
    packet: function (c, p) {
      var box = el("div", "ls-net", null, c.stage);
      c.layer = box;
      var NODES = { pc: [10, 55], r1: [36, 55], r2: [62, 28], r3: [62, 82], sv: [89, 55] };
      var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "0 0 100 100");
      svg.setAttribute("preserveAspectRatio", "none");
      svg.setAttribute("class", "ls-net-lines");
      var lines = {};
      [["pc", "r1"], ["r1", "r2"], ["r1", "r3"], ["r2", "sv"], ["r3", "sv"]].forEach(function (e) {
        var l = document.createElementNS("http://www.w3.org/2000/svg", "line");
        l.setAttribute("x1", NODES[e[0]][0]); l.setAttribute("y1", NODES[e[0]][1]);
        l.setAttribute("x2", NODES[e[1]][0]); l.setAttribute("y2", NODES[e[1]][1]);
        l.setAttribute("vector-effect", "non-scaling-stroke");
        svg.appendChild(l);
        lines[e.join("-")] = l;
      });
      box.appendChild(svg);
      function node(key, pic, tag) {
        var n = el("div", "ls-node", null, box);
        el("div", "ls-node-pic", pic, n);
        if (tag) el("div", "ls-node-tag", tag, n);
        c.place(n, NODES[key][0], NODES[key][1]);
        return n;
      }
      var ADDR = "203.0.113.8";
      var pc = node("pc", "💻", p.mode === "ip" ? "🏠 192.168.1.5" : "");
      var r1 = node("r1", "📡", p.mode === "router" ? "ルータ" : "");
      node("r2", "📡", "");
      node("r3", "📡", "");
      var sv = node("sv", "🖥️", p.mode === "packet" ? "" : "🏠 " + ADDR);
      function path(keys) { return keys.map(function (k) { return NODES[k]; }); }
      function travel(e, pts, step, then) {
        pts.forEach(function (pt, i) {
          c.after(i * step, function () { e.style.transitionDuration = i ? step + "ms" : "0ms"; c.place(e, pt[0], pt[1] - 9); });
        });
        if (then) c.after(pts.length * step, then);
      }
      function clearFly() { box.querySelectorAll(".ls-net-fly").forEach(function (x) { x.remove(); }); }
      if (p.mode === "packet") {
        var msg = el("div", "ls-net-msg", "こんにちは", box);
        c.place(msg, 15, 22);
        var got = el("div", "ls-net-msg ls-net-got", "", box);
        c.place(got, 84, 22);
        var arrived = [];
        c.loop(function () { clearFly(); msg.style.opacity = 1; got.textContent = ""; arrived = []; }, [
          [500, function () {
            msg.style.opacity = .35;
            ["こん", "にち", "は"].forEach(function (t, i) {
              var e = el("div", "ls-flyer ls-net-fly ls-net-pkt", "📦" + t, box);
              c.place(e, 10, 46);
              var route = i === 1 ? ["pc", "r1", "r3", "sv"] : ["pc", "r1", "r2", "sv"];
              c.after(i * 350, function () {
                travel(e, path(route), 650, function () {
                  e.remove();
                  arrived[i] = t;
                  /* とどいた じゅんばんは ばらばらでも、もとの じゅんに ならべなおす */
                  got.textContent = ["こん", "にち", "は"].map(function (x, j) { return arrived[j] ? x : "□"; }).join("");
                  if (arrived.filter(Boolean).length === 3) c.pop("✨ もとどおり", sv);
                });
              });
            });
          }]
        ], 4200);
        return;
      }
      var env = el("div", "ls-flyer ls-net-fly ls-net-env", "✉️", box);
      el("span", "ls-net-to", "あて先 " + ADDR, env);
      if (p.mode === "ip") {
        c.loop(function () { sv.classList.remove("on"); env.style.transitionDuration = "0ms"; c.place(env, 10, 46); }, [
          [400, function () { travel(env, path(["pc", "r1", "r2", "sv"]), 800, function () { sv.classList.add("on"); c.pop("📬 とどいた！", sv); }); }]
        ], 4400);
        return;
      }
      /* ルータ：あて先を みて、つぎの みちを えらぶ */
      c.loop(function () {
        env.style.transitionDuration = "0ms"; c.place(env, 10, 46);
        Object.keys(lines).forEach(function (k) { lines[k].classList.remove("go", "no"); });
        r1.classList.remove("on");
      }, [
        [400, function () { travel(env, path(["pc", "r1"]), 800); }],
        [900, function () { r1.classList.add("on"); c.pop("❓ " + ADDR + " ➡ どっち？", r1); }],
        [1300, function () { lines["r1-r2"].classList.add("go"); lines["r1-r3"].classList.add("no"); }],
        [500, function () { travel(env, path(["r1", "r2", "sv"]), 800, function () { c.pop("📬", sv); }); }]
      ], 3200);
    },

    /* ---------- IPA：データベースの ひょう ---------- */
    table: function (c, p) {
      var box = el("div", "ls-dbbox", null, c.stage);
      c.layer = box;
      el("div", "ls-db-name", "🗃️ せいと", box);
      var t = el("div", "ls-db", null, box);
      var head = ["ばんごう", "なまえ", "クラス"];
      var data = [["1", "たなか", "1年IT"], ["2", "すずき", "2年IT"], ["3", "たなか", "1年SE"]];
      var cells = [];   // cells[r][col]（r=0 は 見出し）
      [head].concat(data).forEach(function (row, r) {
        var tr = el("div", "ls-db-row" + (r ? "" : " head"), null, t);
        cells.push(row.map(function (v, k) { var d = el("div", "ls-db-cell", v, tr); d.dataset.col = k; return d; }));
      });
      function clear() { t.querySelectorAll(".ls-db-cell").forEach(function (d) { d.classList.remove("hl", "bad", "good"); }); }
      function col(k, cls) { cells.forEach(function (r) { r[k].classList.add(cls || "hl"); }); }
      function row(r) { cells[r].forEach(function (d) { d.classList.add("hl"); }); }
      if (p.show === "none") return;
      if (p.target === "key") {
        c.target = cells[0][0];
        t.querySelectorAll(".ls-db-cell").forEach(function (d) {
          d.classList.add("ls-pick");
          d.addEventListener("click", function () {
            if (cur.ok) return;
            clear();
            var k = +d.dataset.col;
            if (k === 0) { col(0, "good"); cells[0][0].textContent = "🔑 ばんごう"; c.done(); return; }
            col(k, "hl");
            /* かぶっている データを 赤く（なまえ：たなか が 2人／クラス：ちがう人で おなじに なりうる） */
            if (k === 1) { cells[1][1].classList.add("bad"); cells[3][1].classList.add("bad"); c.pop("❌ たなか が 2人", cells[3][1]); }
            else c.pop("❌ かぶるかも", cells[2][2]);
            c.miss(cells[0][0]);
          });
        });
        return;
      }
      var list;
      if (p.show === "row") list = [1, 2, 3].map(function (r, i) { return [i ? 900 : 300, function () { clear(); row(r); }]; });
      else if (p.show === "col") list = [0, 1, 2].map(function (k, i) { return [i ? 900 : 300, function () { clear(); col(k); }]; });
      else list = [
        [400, function () { clear(); col(1); }],
        [800, function () { cells[1][1].classList.add("bad"); cells[3][1].classList.add("bad"); c.pop("❌ おなじ なまえ", cells[3][1]); }],
        [1300, function () { clear(); col(0, "good"); cells[0][0].textContent = "🔑 ばんごう"; c.pop("✅ ぜったい かぶらない", cells[0][0]); }]
      ];
      c.loop(function () { clear(); cells[0][0].textContent = "ばんごう"; }, list, 1600);
    },

    /* ---------- IPA：ロボットで アルゴリズム（じゅんじ・くりかえし・ぶんき・じぶんで くみたてる） ---------- */
    robot: function (c, p) {
      var box = el("div", "ls-robot", null, c.stage);
      c.layer = box;
      var COLS = 5, ROWS = 3;
      var cfg = {
        seq:   { start: [0, 1], goal: [3, 1], walls: [] },
        loop:  { start: [0, 1], goal: [3, 1], walls: [] },
        "if":  { start: [0, 1], goal: [3, 0], walls: [[2, 1]] },
        build: { start: [0, 1], goal: [4, 1], walls: [[2, 1]] }
      }[p.mode];
      var grid = el("div", "ls-rb-grid", null, box);
      var cellEls = {};
      for (var y = 0; y < ROWS; y++) for (var x = 0; x < COLS; x++) {
        var ce = el("div", "ls-rb-cell", null, grid);
        cellEls[x + "," + y] = ce;
      }
      cfg.walls.forEach(function (w) { cellEls[w.join(",")].textContent = "🧱"; cellEls[w.join(",")].classList.add("wall"); });
      cellEls[cfg.goal.join(",")].textContent = "⭐";
      var bot = el("div", "ls-rb-bot", "🤖", grid);
      var pos;
      function put(xy, ms) {
        pos = xy.slice();
        bot.style.transitionDuration = (ms == null ? 350 : ms) + "ms";
        bot.style.left = (xy[0] * 100 / COLS) + "%";
        bot.style.top = (xy[1] * 100 / ROWS) + "%";
      }
      put(cfg.start, 0);
      var prog = el("div", "ls-rb-prog", null, box);
      var D = { "➡": [1, 0], "⬅": [-1, 0], "⬆": [0, -1], "⬇": [0, 1] };
      function isWall(xy) { return cfg.walls.some(function (w) { return w[0] === xy[0] && w[1] === xy[1]; }); }
      function line(text, cls) { return el("div", "ls-rb-line" + (cls ? " " + cls : ""), text, prog); }
      function hl(lineEl) { prog.querySelectorAll(".ls-rb-line").forEach(function (l) { l.classList.toggle("now", l === lineEl); }); }

      if (p.mode === "seq" || p.mode === "loop") {
        var lines = p.mode === "seq" ? [line("1. ➡"), line("2. ➡"), line("3. ➡")] : [line("🔁 3かい くりかえす", "block"), line("　➡", "inner")];
        var count = p.mode === "loop" ? el("div", "ls-rb-count", "", prog) : null;
        var list = [];
        for (var i = 0; i < 3; i++) (function (k) {
          list.push([k ? 800 : 500, function () {
            hl(p.mode === "seq" ? lines[k] : lines[1]);
            if (count) count.textContent = (k + 1) + " / 3";
            put([pos[0] + 1, pos[1]]);
            Sound.select();
            if (k === 2) c.after(400, function () { c.pop("⭐", bot); });
          }]);
        })(i);
        c.loop(function () { put(cfg.start, 0); hl(null); if (count) count.textContent = ""; }, list, 1500);
        return;
      }
      if (p.mode === "if") {
        var L1 = line("1. ➡"), L2 = line("2. もし まえが 🧱 なら ⬆", "cond"), L3 = line("3. ➡"), L4 = line("4. ➡");
        c.loop(function () { put(cfg.start, 0); hl(null); }, [
          [500, function () { hl(L1); put([1, 1]); Sound.select(); }],
          [800, function () { hl(L2); c.pop("❓ 🧱 ある？ ➡ はい", bot); }],
          [1100, function () { put([1, 0]); Sound.select(); }],
          [800, function () { hl(L3); put([2, 0]); Sound.select(); }],
          [800, function () { hl(L4); put([3, 0]); Sound.select(); c.after(400, function () { c.pop("⭐", bot); }); }]
        ], 1500);
        return;
      }
      /* じぶんで くみたてる */
      var list2 = el("div", "ls-rb-list", null, prog);
      var cmds = [];
      function renderList() {
        list2.innerHTML = "";
        if (!cmds.length) el("span", "ls-rb-empty", "？", list2);
        cmds.forEach(function (k) { el("span", "ls-rb-chip", k, list2); });
      }
      renderList();
      var pad = el("div", "ls-rb-pad", null, prog);
      var running = false;
      function btn(label, fn, cls) {
        var b = el("button", "ls-keybtn ls-rb-btn" + (cls ? " " + cls : ""), label, pad);
        b.type = "button";
        b.addEventListener("click", function () { if (!cur.ok && !running) fn(); });
        return b;
      }
      ["⬆", "⬇", "⬅", "➡"].forEach(function (k) { btn(k, function () { if (cmds.length < 10) { cmds.push(k); Sound.select(); renderList(); } }); });
      btn("⌫", function () { cmds.pop(); renderList(); }, "del");
      var run = btn("▶ じっこう", function () { exec(); }, "run");
      c.target = function () { return cmds.length ? run : pad.querySelector(".ls-rb-btn"); };
      pad.querySelectorAll(".ls-rb-btn").forEach(function (b) { b.classList.add("ls-target"); });
      function exec() {
        if (!cmds.length) { c.miss(pad.querySelector(".ls-rb-btn")); return; }
        running = true;
        var chips = list2.querySelectorAll(".ls-rb-chip");
        var i = 0;
        function stepOne() {
          if (!c.live()) return;
          chips.forEach(function (ch, j) { ch.classList.toggle("now", j === i); });
          if (i >= cmds.length) {
            running = false;
            if (pos[0] === cfg.goal[0] && pos[1] === cfg.goal[1]) { c.done(); return; }
            fail("❓ ⭐ に とどかない");
            return;
          }
          var d = D[cmds[i]], nx = [pos[0] + d[0], pos[1] + d[1]];
          if (nx[0] < 0 || nx[1] < 0 || nx[0] >= COLS || nx[1] >= ROWS || isWall(nx)) {
            running = false;
            bot.classList.add("ls-bump");
            fail(isWall(nx) ? "💥 🧱" : "💥");
            return;
          }
          put(nx);
          Sound.select();
          i++;
          c.after(450, stepOne);
        }
        function fail(msg) {
          c.pop(msg, bot);
          c.miss(run);
          c.after(900, function () { bot.classList.remove("ls-bump"); put(cfg.start, 200); chips.forEach(function (ch) { ch.classList.remove("now"); }); });
        }
        stepOne();
      }
    },

    /* ---------- 科目B：擬似言語を 1ぎょうずつ うごかす ----------
     * 左に プログラム、右に へんすうの はこ・配列・トレース表。
     * 👀 みる：p.run を じゅんに じどうで うごかす（くりかえし）
     * ✋ やってみる：「▶ つぎの ぎょう」で 1つずつ。ask の ある 行では、うごかす まえに あたいを あてる
     * ❓ クイズ：p.state の ようすを 見せるだけ（"?" の はこを こたえる） */
    code: function (c, p) {
      var box = el("div", "ls-pc", null, c.stage);
      c.layer = box;
      var codeBox = el("div", "ls-pc-code", null, box);
      /* いちばん ながい 行に あわせて 字の 大きさを きめる（半角は 全角の 半分くらい） */
      var longest = Math.max.apply(null, p.code.map(function (t) {
        var w = 0;
        for (var k = 0; k < t.length; k++) w += t.charCodeAt(k) < 0x80 ? 0.56 : 1;
        return w;
      }));
      codeBox.style.fontSize = Math.min(4.2, 57 / Math.max(longest + 1.4, 1)) + "cqw";
      var lines = p.code.map(function (t) {
        var ln = el("div", "ls-pc-line", null, codeBox);
        el("span", "ls-pc-mark", "", ln);
        el("span", "ls-pc-text", t || " ", ln);
        return ln;
      });
      var side = el("div", "ls-pc-side", null, box);
      var varsBox = el("div", "ls-pc-vars", null, side);
      var arrBox = el("div", "ls-pc-arrs", null, side);
      var tableBox = p.table ? el("div", "ls-pc-table", null, side) : null;
      var ctrl = el("div", "ls-pc-ctrl", null, side);
      var vars = {}, arrs = {}, values = {};

      function setVar(name, v, quiet) {
        var b = vars[name];
        if (!b) {
          b = vars[name] = el("div", "ls-pc-var", null, varsBox);
          el("div", "ls-pc-var-name", name, b);
          el("div", "ls-pc-var-box", null, b);
        }
        var inner = b.querySelector(".ls-pc-var-box");
        var old = inner.querySelector(".ls-pc-val:not(.ls-old)");
        if (old && !quiet && String(values[name]) !== String(v)) {
          old.classList.add("ls-old");   /* まえの あたいは とんで きえる（うわがき） */
          c.after(500, function () { old.remove(); });
        } else if (old) old.remove();
        var nv = el("span", "ls-pc-val" + (quiet ? "" : " ls-new") + (v === "?" ? " ls-q" : ""), String(v), inner);
        values[name] = v;
        b.classList.toggle("ls-unset", v === "―");
        return nv;
      }
      function setArr(name, list) {
        var a = arrs[name];
        if (!a) {
          a = arrs[name] = { el: el("div", "ls-pc-arr", null, arrBox), cells: [] };
          el("div", "ls-pc-var-name", name, a.el);
        }
        var row = a.el.querySelector(".ls-pc-arr-row") || el("div", "ls-pc-arr-row", null, a.el);
        row.innerHTML = "";
        a.cells = list.map(function (v, i) {
          var cell = el("div", "ls-pc-cell", null, row);
          el("div", "ls-pc-cell-v", String(v), cell);
          el("div", "ls-pc-cell-i", "[" + (i + 1) + "]", cell);
          return cell;
        });
      }
      function setElem(name, idx, v) {
        var cell = arrs[name].cells[idx - 1];
        var vEl = cell.querySelector(".ls-pc-cell-v");
        vEl.textContent = String(v);
        vEl.classList.remove("ls-new"); void vEl.offsetWidth; vEl.classList.add("ls-new");
      }
      /* 2じげん はいれつ：ぎょう・れつの ばんごうつきの ます */
      function setArr2(name, rows) {
        var a = arrs[name];
        if (!a) { a = arrs[name] = { el: el("div", "ls-pc-arr ls-pc-arr2", null, arrBox), cells: [], grid: true }; el("div", "ls-pc-var-name", name, a.el); }
        var g = a.el.querySelector(".ls-pc-grid") || el("div", "ls-pc-grid", null, a.el);
        g.innerHTML = "";
        g.style.gridTemplateColumns = "auto repeat(" + rows[0].length + ", 1fr)";
        el("div", "ls-pc-gh", "", g);
        rows[0].forEach(function (_, j) { el("div", "ls-pc-gh", "[" + (j + 1) + "]", g); });
        a.cells = rows.map(function (r, i) {
          el("div", "ls-pc-gh", "[" + (i + 1) + "]", g);
          return r.map(function (v) { var cell = el("div", "ls-pc-cell ls-pc-gc", null, g); el("div", "ls-pc-cell-v", String(v), cell); return cell; });
        });
      }
      function point2(name, rc) {
        Object.keys(arrs).forEach(function (k) {
          if (!arrs[k].grid) return;
          arrs[k].cells.forEach(function (r, i) { r.forEach(function (cl, j) { cl.classList.toggle("on", k === name && i === rc[0] - 1 && j === rc[1] - 1); }); });
        });
      }
      function point(name, idx) {
        Object.keys(arrs).forEach(function (k) { if (arrs[k].grid) return; arrs[k].cells.forEach(function (cl, i) { cl.classList.toggle("on", k === name && i === idx - 1); }); });
      }
      function addRow() {
        if (!tableBox) return;
        var tr = el("div", "ls-pc-tr", null, tableBox);
        p.table.forEach(function (k) { el("div", "ls-pc-td", values[k] == null ? "" : String(values[k]), tr); });
        tr.classList.add("ls-new");
        /* 古い 行は 上から けして、さいごの 4行だけ のこす */
        var rows = tableBox.querySelectorAll(".ls-pc-tr:not(.ls-pc-th)");
        if (rows.length > 4) rows[0].remove();
      }
      function resetAll() {
        varsBox.innerHTML = ""; arrBox.innerHTML = "";
        vars = {}; arrs = {}; values = {};
        if (tableBox) {
          tableBox.innerHTML = "";
          var th = el("div", "ls-pc-tr ls-pc-th", null, tableBox);
          p.table.forEach(function (k) { el("div", "ls-pc-td", k, th); });
        }
        lines.forEach(function (l) { l.classList.remove("now", "skip"); l.querySelector(".ls-pc-mark").textContent = ""; });
        box.querySelectorAll(".ls-pc-cond, .ls-pc-note").forEach(function (x) { x.remove(); });
      }
      function bubble(cls, text, anchor) {
        box.querySelectorAll("." + cls).forEach(function (x) { x.remove(); });
        var b = el("div", cls, text, anchor);
        if (cls === "ls-pc-cond") b.classList.add(/いいえ|❌/.test(text) ? "no" : "yes");
        return b;
      }
      /* 1つの うごきを する */
      function apply(ev) {
        lines.forEach(function (l, i) {
          l.classList.toggle("now", i === ev.line);
          l.querySelector(".ls-pc-mark").textContent = i === ev.line ? "▶" : "";
        });
        if (ev.skip) ev.skip.forEach(function (i) { lines[i].classList.add("skip"); });
        if (ev.arr) Object.keys(ev.arr).forEach(function (k) { setArr(k, ev.arr[k]); });
        if (ev.arr2) Object.keys(ev.arr2).forEach(function (k) { setArr2(k, ev.arr2[k]); });
        if (ev.point2) Object.keys(ev.point2).forEach(function (k) { point2(k, ev.point2[k]); });
        else point2(null, [0, 0]);
        if (ev.seta2) Object.keys(ev.seta2).forEach(function (k) {
          var q = ev.seta2[k], vEl = arrs[k].cells[q[0] - 1][q[1] - 1].querySelector(".ls-pc-cell-v");
          vEl.textContent = String(q[2]); vEl.classList.remove("ls-new"); void vEl.offsetWidth; vEl.classList.add("ls-new");
        });
        if (ev.point) Object.keys(ev.point).forEach(function (k) { point(k, ev.point[k]); });
        else point(null, 0);
        if (ev.seta) Object.keys(ev.seta).forEach(function (k) { setElem(k, ev.seta[k][0], ev.seta[k][1]); });
        if (ev.set) Object.keys(ev.set).forEach(function (k) { setVar(k, ev.set[k]); });
        if (ev.cond) bubble("ls-pc-cond", ev.cond, lines[ev.line]);
        else box.querySelectorAll(".ls-pc-cond").forEach(function (x) { x.remove(); });
        if (ev.note) bubble("ls-pc-note", "💬 " + ev.note, side);
        else box.querySelectorAll(".ls-pc-note").forEach(function (x) { x.remove(); });
        if (ev.row) addRow();
      }

      resetAll();
      if (p.state) {
        Object.keys(p.state.arr || {}).forEach(function (k) { setArr(k, p.state.arr[k]); });
        Object.keys(p.state.arr2 || {}).forEach(function (k) { setArr2(k, p.state.arr2[k]); });
        Object.keys(p.state.vars || {}).forEach(function (k) { setVar(k, p.state.vars[k], true); });
        return;
      }
      if (!c.isDo) {
        var list = p.run.map(function (ev, i) { return [i ? 1300 : 500, function () { apply(ev); if (ev.set || ev.seta) Sound.select(); }]; });
        c.loop(resetAll, list, 2000);
        return;
      }
      /* やってみる：1ぎょうずつ */
      var pos = 0;
      var next = el("button", "ls-keybtn ls-pc-next", "▶ つぎの ぎょう", ctrl);
      next.type = "button";
      next.classList.add("ls-target");
      var askBox = el("div", "ls-pc-ask hidden", null, ctrl);
      c.target = function () { return askBox.classList.contains("hidden") ? next : askBox.querySelector(".ls-pc-choice:not(:disabled)"); };
      function showAsk(ev) {
        /* その 行を しめしてから、うごかす まえに あてる */
        lines.forEach(function (l, i) { l.classList.toggle("now", i === ev.line); l.querySelector(".ls-pc-mark").textContent = i === ev.line ? "▶" : ""; });
        next.classList.add("hidden");
        askBox.classList.remove("hidden");
        askBox.innerHTML = "";
        el("div", "ls-pc-ask-q", "❓ " + ev.ask.q, askBox);
        var row = el("div", "ls-pc-ask-row", null, askBox);
        ev.ask.choices.forEach(function (ch, i) {
          var b = el("button", "ls-pc-choice", ch, row);
          b.type = "button";
          b.addEventListener("click", function () {
            if (cur.ok) return;
            if (i === ev.ask.a) {
              Sound.correct();
              askBox.classList.add("hidden");
              next.classList.remove("hidden");
              apply(ev);
              pos++;
              if (pos >= p.run.length) finishRun();
            } else {
              b.disabled = true;
              b.classList.add("wrong");
              c.miss(row.children[ev.ask.a]);
            }
          });
        });
      }
      function finishRun() { next.classList.add("hidden"); c.done(); }
      next.addEventListener("click", function () {
        if (cur.ok || pos >= p.run.length) return;
        var ev = p.run[pos];
        if (ev.ask) { showAsk(ev); return; }
        apply(ev);
        if (ev.set || ev.seta) Sound.select();
        pos++;
        if (pos >= p.run.length) finishRun();
      });
    },

    /* ---------- マネジメント：アローダイアグラム ----------
     * 作業 A〜E（やじるし）と にっすう。みち（スタート→ゴール）を ぜんぶ たし、いちばん ながい みち ＝ クリティカルパス。
     * mode なし：みちを 1つずつ たして 見せる／"critical"：クリティカルパスを 赤く／"find"：カードを おして たし、さいたんの にっすうを こたえる */
    arrow: function (c, p) {
      var box = el("div", "ls-ad", null, c.stage);
      c.layer = box;
      var N = { s: [7, 46], m1: [38, 18], m2: [38, 74], g: [70, 46] };
      var T = { A: ["s", "m1", 3], B: ["s", "m2", 2], C: ["m1", "g", 4], D: ["m2", "g", 6], E: ["m1", "m2", 1] };
      var PATHS = [["A", "C"], ["B", "D"], ["A", "E", "D"]];
      var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "0 0 100 100");
      svg.setAttribute("preserveAspectRatio", "none");
      svg.setAttribute("class", "ls-ad-svg");
      var lineEls = {}, labelEls = {};
      Object.keys(T).forEach(function (k) {
        var a = N[T[k][0]], b = N[T[k][1]];
        var l = document.createElementNS("http://www.w3.org/2000/svg", "line");
        /* まるの ふちで とめる（やじるしの 先が まるに かくれないように） */
        /* ぶたいは 16:10 なので、たての 1 は よこの 0.625 ぶん。長さは 見た目（よこの 単位）で はかる */
        var dx = b[0] - a[0], dy = b[1] - a[1], len = Math.sqrt(dx * dx + dy * 0.625 * dy * 0.625), r = 5.5;
        var x2 = b[0] - dx / len * r, y2 = b[1] - dy / len * r;
        l.setAttribute("x1", a[0] + dx / len * r); l.setAttribute("y1", a[1] + dy / len * r);
        l.setAttribute("x2", x2); l.setAttribute("y2", y2);
        l.setAttribute("vector-effect", "non-scaling-stroke");
        svg.appendChild(l);
        lineEls[k] = l;
        var head = el("div", "ls-ad-head", "▶", box);
        c.place(head, x2, y2);
        head.style.transform = "translate(-70%, -50%) rotate(" + (Math.atan2(dy * 0.625, dx) * 180 / Math.PI) + "deg)";
        head.style.transformOrigin = "70% 50%";
        var lab = el("div", "ls-ad-task", k + " " + T[k][2] + "日", box);
        c.place(lab, (a[0] + b[0]) / 2 + (k === "E" ? 6 : 0), (a[1] + b[1]) / 2 - (k === "E" ? 0 : 6));
        labelEls[k] = lab;
      });
      box.appendChild(svg);
      Object.keys(N).forEach(function (k) {
        var n = el("div", "ls-ad-node", k === "s" ? "S" : k === "g" ? "G" : "", box);
        c.place(n, N[k][0], N[k][1]);
      });
      var panel = el("div", "ls-ad-panel", null, box);
      function sum(path) { return path.reduce(function (n, k) { return n + T[k][2]; }, 0); }
      function text(path) { return path.join("→") + "　" + path.map(function (k) { return T[k][2]; }).join("＋") + " ＝ " + sum(path) + "日"; }
      function hl(path, cls) {
        Object.keys(lineEls).forEach(function (k) {
          var on = path && path.indexOf(k) >= 0;
          lineEls[k].setAttribute("class", on ? cls : "");
          labelEls[k].classList.toggle(cls, !!on);
        });
      }
      var cards = PATHS.map(function (path) {
        var cd = el("div", "ls-ad-card", path.join("→") + "　？", panel);
        return cd;
      });
      var longest = PATHS.reduce(function (a, b) { return sum(b) > sum(a) ? b : a; });
      if (!p.mode || p.mode === "critical") {
        var list = [];
        if (!p.mode) PATHS.forEach(function (path, i) {
          list.push([i ? 1500 : 500, function () { hl(path, "on"); cards[i].textContent = text(path); cards[i].classList.add("on"); Sound.select(); }]);
        });
        else {
          PATHS.forEach(function (path, i) { cards[i].textContent = text(path); });
          list.push([500, function () { hl(longest, "crit"); cards[PATHS.indexOf(longest)].classList.add("crit"); c.pop("🔴 さいたん " + sum(longest) + "日", cards[PATHS.indexOf(longest)]); }]);
        }
        c.loop(function () {
          hl(null, "on"); hl(null, "crit");
          cards.forEach(function (cd, i) { cd.classList.remove("on", "crit"); if (!p.mode) cd.textContent = PATHS[i].join("→") + "　？"; });
        }, list, 1800);
        return;
      }
      /* さがす：カードを おして たす ➡ ぜんぶ たしたら「さいたん なんにち？」 */
      var opened = 0;
      var ask = el("div", "ls-pc-ask hidden", null, panel);
      c.target = function () { return panel.querySelector(".ls-ad-card:not(.on)") || ask.querySelector(".ls-pc-choice:not(:disabled)"); };
      cards.forEach(function (cd, i) {
        cd.classList.add("ls-target", "ls-pick");
        cd.addEventListener("click", function () {
          if (cur.ok || cd.classList.contains("on")) return;
          cd.classList.add("on");
          cd.classList.remove("ls-target");
          cd.textContent = text(PATHS[i]);
          hl(PATHS[i], "on");
          Sound.select();
          opened++;
          if (opened === PATHS.length) showAsk();
        });
      });
      function showAsk() {
        ask.classList.remove("hidden");
        el("div", "ls-pc-ask-q", "❓ さいたん なんにち？", ask);
        var row = el("div", "ls-pc-ask-row", null, ask);
        ["7日", "8日", "10日"].forEach(function (t) {
          var b = el("button", "ls-pc-choice", t, row);
          b.type = "button";
          b.addEventListener("click", function () {
            if (cur.ok) return;
            if (t === sum(longest) + "日") { hl(longest, "crit"); cards[PATHS.indexOf(longest)].classList.add("crit"); c.done(); }
            else { b.disabled = true; b.classList.add("wrong"); c.miss(row.children[2]); }
          });
        });
      }
    },

    /* ---------- マネジメント：バーンダウンチャート ---------- */
    burndown: function (c) {
      var box = el("div", "ls-bd", null, c.stage);
      c.layer = box;
      var plan = [10, 8, 6, 4, 2, 0], real = [10, 9, 8, 6, 5, 4];
      var W = 100, H = 100, X0 = 12, X1 = 92, Y0 = 84, Y1 = 10;
      function xy(i, v) { return [X0 + (X1 - X0) * i / 5, Y0 - (Y0 - Y1) * v / 10]; }
      var svgNS = "http://www.w3.org/2000/svg";
      var svg = document.createElementNS(svgNS, "svg");
      svg.setAttribute("viewBox", "0 0 " + W + " " + H);
      svg.setAttribute("preserveAspectRatio", "none");
      svg.setAttribute("class", "ls-bd-svg");
      function line(pts, cls) {
        var pl = document.createElementNS(svgNS, "polyline");
        pl.setAttribute("points", pts.map(function (q) { return q.join(","); }).join(" "));
        pl.setAttribute("class", cls);
        pl.setAttribute("vector-effect", "non-scaling-stroke");
        svg.appendChild(pl);
        return pl;
      }
      line([[X0, Y1 - 2], [X0, Y0], [X1 + 2, Y0]], "axis");
      line(plan.map(function (v, i) { return xy(i, v); }), "plan");
      var realLine = line([xy(0, real[0])], "real");
      box.appendChild(svg);
      c.place(el("div", "ls-bd-label ls-bd-y", "のこりの しごと", box), 2, 4);
      c.place(el("div", "ls-bd-label", "ひにち ➡", box), 86, 92);
      var lp = xy(4, plan[4]);
      c.place(el("div", "ls-bd-tag plan", "よてい", box), lp[0] + 2, lp[1] + 8);
      var tag = el("div", "ls-bd-tag real", "じっさい", box);
      var pts = [xy(0, real[0])];
      var list = real.slice(1).map(function (v, i) {
        return [i ? 700 : 500, function () {
          pts.push(xy(i + 1, v));
          realLine.setAttribute("points", pts.map(function (q) { return q.join(","); }).join(" "));
          var q = pts[pts.length - 1];
          c.place(tag, q[0] + 2, q[1] - 8);
          if (i === real.length - 2) c.pop("⚠️ よていより うえ ＝ おくれ", tag);
        }];
      });
      c.loop(function () { pts = [xy(0, real[0])]; realLine.setAttribute("points", pts[0].join(",")); c.place(tag, pts[0][0] + 8, pts[0][1] + 2); }, list, 2000);
    },

    /* ---------- ストラテジ：りえきの けいさん（きっさてん） ----------
     * 1ぱい 500円、ざいりょう 200円、やちん 1日 3,000円。りえき ＝ 300 × おきゃく － 3,000
     * target なし：おきゃくを 0→16人に ふやして 見せる（10人で そんえきぶんきてん）／target：＋－で その りえきに する */
    profit: function (c, p) {
      var box = el("div", "ls-pf", null, c.stage);
      c.layer = box;
      var PRICE = 500, VAR = 200, FIX = 3000, MAX = 10000;
      var head = el("div", "ls-pf-head", null, box);
      el("div", "ls-pf-rule", "☕ 500円 ／ ざいりょう 200円 ／ やちん 3,000円", head);
      var countRow = el("div", "ls-pf-count", null, box);
      var minus = el("button", "ls-keybtn ls-pf-btn", "－", countRow);
      var countEl = el("div", "ls-pf-n", "", countRow);
      var plus = el("button", "ls-keybtn ls-pf-btn", "＋", countRow);
      minus.type = plus.type = "button";
      var bars = el("div", "ls-pf-bars", null, box);
      function bar(label) {
        var col = el("div", "ls-pf-col", null, bars);
        var area = el("div", "ls-pf-area", null, col);
        el("div", "ls-pf-lab", label, col);
        var val = el("div", "ls-pf-val", "", col);
        return { area: area, val: val };
      }
      var sales = bar("💴 うりあげ"), cost = bar("💸 ひよう");
      var sFill = el("div", "ls-pf-fill sales", null, sales.area);
      var cFix = el("div", "ls-pf-fill fix", "やちん", cost.area);
      var cVar = el("div", "ls-pf-fill var", null, cost.area);
      var res = el("div", "ls-pf-res", "", box);
      var n = 0;
      function yen(v) { return (v < 0 ? "－" : "") + Math.abs(v).toLocaleString("ja-JP") + "円"; }
      function render() {
        var s = PRICE * n, k = FIX + VAR * n, r = s - k;
        countEl.textContent = "👥 " + n + "人";
        sFill.style.height = Math.min(100, s / MAX * 100) + "%";
        cFix.style.height = (FIX / MAX * 100) + "%";
        cVar.style.height = Math.min(100 - FIX / MAX * 100, VAR * n / MAX * 100) + "%";
        sales.val.textContent = yen(s);
        cost.val.textContent = yen(k);
        res.textContent = "💰 りえき " + yen(r) + (r === 0 ? "（そんえきぶんきてん）" : "");
        res.className = "ls-pf-res " + (r > 0 ? "plus" : r < 0 ? "minus" : "zero");
        return r;
      }
      render();
      if (p.target == null) {
        minus.disabled = plus.disabled = true;
        var list = [];
        for (var i = 1; i <= 16; i++) (function (k) {
          list.push([k === 1 ? 500 : 420, function () {
            n = k;
            var r = render();
            if (r === 0) { Sound.heal(); c.pop("⚖️ そんえきぶんきてん", res); }
          }]);
        })(i);
        list.push([0, function () {}]);
        c.loop(function () { n = 0; render(); }, list, 2400);
        return;
      }
      var goal = el("div", "ls-bits-goal ls-pf-goal", "🎯 りえき " + yen(p.target), countRow.parentNode);
      plus.classList.add("ls-target");
      c.target = function () { return (PRICE - VAR) * n - FIX < p.target ? plus : minus; };
      function change(d) {
        if (cur.ok) return;
        n = Math.max(0, Math.min(30, n + d));
        Sound.select();
        if (render() === p.target) { goal.classList.add("ok"); c.done(); }
      }
      plus.addEventListener("click", function () { change(1); });
      minus.addEventListener("click", function () { change(-1); });
    },

    /* ---------- IPA：ろんりえんざん（AND・OR・XOR） ----------
     * スイッチ A・B と ランプ Y。右に しんりちひょう（いまの くみあわせの 行が 光る）。
     * see：00→01→10→11 と じゅんに／target：スイッチを おして Y を その あたいに／show：[A, B] を 見せるだけ */
    logic: function (c, p) {
      var box = el("div", "ls-lg", null, c.stage);
      c.layer = box;
      var F = { AND: function (a, b) { return a & b; }, OR: function (a, b) { return a | b; }, XOR: function (a, b) { return a ^ b; } }[p.op];
      var NAME = { AND: "AND（論理積）", OR: "OR（論理和）", XOR: "XOR（排他的論理和）" }[p.op];
      var left = el("div", "ls-lg-left", null, box);
      var sw = ["A", "B"].map(function (n) {
        var row = el("div", "ls-lg-in", null, left);
        el("span", "ls-lg-name", n, row);
        var b = el("button", "ls-lg-sw", "0", row);
        b.type = "button";
        return b;
      });
      var gate = el("div", "ls-lg-gate", p.op, left);
      var out = el("div", "ls-lg-out", null, left);
      el("span", "ls-lg-name", "Y", out);
      var lamp = el("div", "ls-lamp ls-lg-lamp", null, out);
      var yv = el("span", "ls-lg-yv", "0", out);
      var right = el("div", "ls-lg-right", null, box);
      el("div", "ls-lg-title", NAME, right);
      var table = el("div", "ls-lg-table", null, right);
      var th = el("div", "ls-lg-tr th", null, table);
      ["A", "B", "Y"].forEach(function (h) { el("div", "ls-lg-td", h, th); });
      var rows = [[0, 0], [0, 1], [1, 0], [1, 1]].map(function (ab) {
        var tr = el("div", "ls-lg-tr", null, table);
        el("div", "ls-lg-td", String(ab[0]), tr); el("div", "ls-lg-td", String(ab[1]), tr);
        el("div", "ls-lg-td y", p.show ? "" : String(F(ab[0], ab[1])), tr);
        return tr;
      });
      var s = p.show ? p.show.slice() : [0, 0];
      function render() {
        sw.forEach(function (b, i) { b.textContent = String(s[i]); b.classList.toggle("on", !!s[i]); });
        var y = F(s[0], s[1]);
        lamp.classList.toggle("on", !!y && !p.show);
        yv.textContent = p.show ? "？" : String(y);
        rows.forEach(function (tr, i) { tr.classList.toggle("now", i === s[0] * 2 + s[1]); });
        return y;
      }
      render();
      if (p.show) return;
      if (p.target == null) {
        var list = [[0, 1], [1, 0], [1, 1], [0, 0]].map(function (ab, i) {
          return [i ? 1200 : 800, function () { s = ab.slice(); render(); Sound.select(); }];
        });
        c.loop(function () { s = [0, 0]; render(); }, list, 600);
        return;
      }
      c.target = function () { return sw[s[0] ? 1 : 0]; };
      sw.forEach(function (b, i) {
        b.classList.add("ls-target");
        b.addEventListener("click", function () {
          if (cur.ok) return;
          s[i] = s[i] ? 0 : 1;
          Sound.select();
          if (render() === p.target) c.done();
        });
      });
    },

    /* ---------- IPA：キャッシュメモリ（ヒット・ミス） ---------- */
    cache: function (c) {
      var box = el("div", "ls-ch", null, c.stage);
      c.layer = box;
      function unit(pic, name, sub, x, y, cls) {
        var u = el("div", "ls-unit " + (cls || ""), null, box);
        el("div", "ls-unit-pic", pic, u);
        el("div", "ls-unit-name", name, u);
        if (sub) el("div", "ls-unit-sub", sub, u);
        c.place(u, x, y);
        return u;
      }
      var cpu = unit("🧠", "CPU", "", 12, 50);
      var cache = unit("⚡", "キャッシュ", "はやい・ちいさい", 45, 50, "ls-ch-cache");
      var mem = unit("📚", "しゅきおく", "おそい・おおきい", 82, 50, "ls-ch-mem");
      var slots = el("div", "ls-ch-slots", null, cache);
      var reqEl = el("div", "ls-ch-req", "", box);
      c.place(reqEl, 12, 18);
      var res = el("div", "ls-ch-res", "", box);
      c.place(res, 50, 86);
      var dot = el("div", "ls-flyer ls-ch-dot", "", box);
      var held = [];
      function showSlots() { slots.innerHTML = ""; held.forEach(function (k) { el("span", "ls-ch-slot", k, slots); }); }
      var seq = ["A", "B", "A", "A", "C"];
      var list = [], t;
      seq.forEach(function (k, i) {
        list.push([i ? 900 : 500, function () {
          reqEl.textContent = "❓ " + k + " が ほしい";
          var hit = held.indexOf(k) >= 0;
          dot.textContent = k;
          dot.style.transitionDuration = "0ms";
          var a = c.posOf(cpu); c.place(dot, a.x, a.y - 14);
          void dot.offsetWidth;
          if (hit) {
            dot.style.transitionDuration = "300ms";
            var q = c.posOf(cache); c.place(dot, q.x, q.y - 14);
            cache.classList.add("on"); mem.classList.remove("on");
            c.after(320, function () { res.textContent = "⚡ ヒット！ はやい（10ns）"; res.className = "ls-ch-res hit"; Sound.select(); dot.style.transitionDuration = "300ms"; c.place(dot, a.x, a.y - 14); });
          } else {
            dot.style.transitionDuration = "900ms";
            var m = c.posOf(mem); c.place(dot, m.x, m.y - 14);
            mem.classList.add("on"); cache.classList.remove("on");
            res.textContent = "🐢 ミス… しゅきおくまで いく（100ns）"; res.className = "ls-ch-res miss";
            c.after(950, function () {
              held.push(k); if (held.length > 2) held.shift(); showSlots();
              dot.style.transitionDuration = "600ms"; c.place(dot, a.x, a.y - 14);
            });
          }
        }]);
        if (!(held.indexOf(k) >= 0)) list.push([800, function () {}]);
      });
      c.loop(function () { held = []; showSlots(); res.textContent = ""; res.className = "ls-ch-res"; reqEl.textContent = ""; cache.classList.remove("on"); mem.classList.remove("on"); var a = c.posOf(cpu); dot.style.transitionDuration = "0ms"; dot.textContent = ""; c.place(dot, a.x, a.y - 14); }, list, 1800);
    },

    /* ---------- IPA：かどうりつ（MTBF・MTTR） ----------
     * target なし：MTBF 4000・MTTR 1000 の じかんの おびを 見せる／target：MTBF 900 で、＋－で MTTR を かえて その かどうりつに */
    uptime: function (c, p) {
      var box = el("div", "ls-up", null, c.stage);
      c.layer = box;
      var mtbf = p.target ? 900 : 4000, mttr = p.target ? 300 : 1000;
      var band = el("div", "ls-up-band", null, box);
      var info = el("div", "ls-up-info", null, box);
      var lineB = el("div", "ls-up-line b", "", info);
      var lineR = el("div", "ls-up-line r", "", info);
      var res = el("div", "ls-up-res", "", box);
      var ctrl = el("div", "ls-pf-count ls-up-ctrl", null, box);
      function render() {
        band.innerHTML = "";
        for (var k = 0; k < 3; k++) {
          var g = el("div", "ls-up-seg g", "🟢 うごく", band); g.style.flexGrow = mtbf;
          var r = el("div", "ls-up-seg r", "🔧", band); r.style.flexGrow = mttr;
        }
        lineB.textContent = "🟢 MTBF（うごく じかん）＝ " + mtbf;
        lineR.textContent = "🔧 MTTR（なおす じかん）＝ " + mttr;
        var v = mtbf / (mtbf + mttr);
        res.textContent = "かどうりつ ＝ " + mtbf + " ÷ （" + mtbf + " ＋ " + mttr + "） ＝ " + (Math.round(v * 100) / 100);
        return v;
      }
      render();
      if (!p.target) { ctrl.remove(); return; }
      var minus = el("button", "ls-keybtn ls-pf-btn", "－", ctrl);
      el("div", "ls-up-label", "🔧 MTTR", ctrl);
      var plus = el("button", "ls-keybtn ls-pf-btn", "＋", ctrl);
      minus.type = plus.type = "button";
      var goal = el("div", "ls-bits-goal ls-goal-inline", "🎯 かどうりつ " + p.target, ctrl);
      minus.classList.add("ls-target");
      c.target = function () { return mtbf / (mtbf + mttr) < p.target ? minus : plus; };
      function change(d) {
        if (cur.ok) return;
        mttr = Math.max(50, Math.min(900, mttr + d));
        Sound.select();
        if (Math.abs(render() - p.target) < 1e-9) { goal.classList.add("ok"); c.done(); }
      }
      minus.addEventListener("click", function () { change(-50); });
      plus.addEventListener("click", function () { change(50); });
    },

    /* ---------- IPA：SQL（SELECT・FROM・WHERE） ----------
     * see：FROM → WHERE → SELECT の じゅんに ひょうが しぼられる／target：ボタンで SELECT と WHERE を えらび、🎯 の けっかに */
    sql: function (c, p) {
      var box = el("div", "ls-sq", null, c.stage);
      c.layer = box;
      var HEAD = ["ばんごう", "なまえ", "クラス"];
      var DATA = [[1, "たなか", "1年IT"], [2, "すずき", "2年IT"], [3, "さとう", "1年IT"], [4, "やまだ", "2年IT"]];
      var q = el("div", "ls-sq-query", null, box);
      var qSel = el("span", "ls-sq-kw", "", q), qFrom = el("span", "ls-sq-kw", "", q), qWhere = el("span", "ls-sq-kw", "", q);
      var t = el("div", "ls-db ls-sq-table", null, box);
      var cells = [HEAD].concat(DATA).map(function (row, r) {
        var tr = el("div", "ls-db-row" + (r ? "" : " head"), null, t);
        return row.map(function (v) { return el("div", "ls-db-cell", String(v), tr); });
      });
      var res = el("div", "ls-sq-res", "", box);
      var state = { col: 1, cls: "1年IT" };
      function apply(step) {
        t.querySelectorAll(".ls-db-cell").forEach(function (d) { d.classList.remove("hl", "dim", "good"); });
        if (step >= 1) t.classList.add("from"); else t.classList.remove("from");
        if (step >= 2) DATA.forEach(function (row, i) { if (row[2] !== state.cls) cells[i + 1].forEach(function (d) { d.classList.add("dim"); }); });
        if (step >= 3) cells.forEach(function (r, i) { if (i === 0 || DATA[i - 1][2] === state.cls) r[state.col].classList.add("good"); });
        var out = DATA.filter(function (row) { return row[2] === state.cls; }).map(function (row) { return row[state.col]; });
        res.textContent = step >= 3 ? "けっか：" + out.join("・") : "";
        qSel.textContent = "SELECT " + HEAD[state.col];
        qFrom.textContent = " FROM せいと";
        qWhere.textContent = " WHERE クラス ＝ '" + state.cls + "'";
        [qFrom, qWhere, qSel].forEach(function (k, i) { k.classList.toggle("on", step === i + 1); });
        return out.join("・");
      }
      if (!p.target) {
        c.loop(function () { apply(0); }, [[700, function () { apply(1); }], [1300, function () { apply(2); }], [1300, function () { apply(3); Sound.select(); }]], 2200);
        return;
      }
      /* やってみる：2年IT の なまえ を だす */
      var want = "すずき・やまだ";
      box.classList.add("is-do");
      var goal = el("div", "ls-sq-goal", "🎯 けっか：" + want, null);
      box.insertBefore(goal, t);
      var pad = el("div", "ls-sq-pad", null, box);
      function group(label, opts, key) {
        var g = el("div", "ls-sq-group", null, pad);
        el("span", "ls-sq-glabel", label, g);
        return opts.map(function (o) {
          var b = el("button", "ls-sq-chip", o[0], g);
          b.type = "button";
          b.addEventListener("click", function () {
            if (cur.ok) return;
            state[key] = o[1];
            g.querySelectorAll(".ls-sq-chip").forEach(function (x) { x.classList.toggle("on", x === b); });
            Sound.select();
            var now = apply(3);
            showGoal(now);
            if (now === want) { goal.classList.add("ok"); c.done(); }
          });
          if (state[key] === o[1]) b.classList.add("on");
          return b;
        });
      }
      var selBtns = group("SELECT", [["ばんごう", 0], ["なまえ", 1], ["クラス", 2]], "col");
      var whBtns = group("WHERE クラス ＝", [["'1年IT'", "1年IT"], ["'2年IT'", "2年IT"]], "cls");
      whBtns[1].classList.add("ls-target");
      c.target = function () { return state.cls !== "2年IT" ? whBtns[1] : selBtns[1]; };
      /* もくひょう と いまの けっかを ならべて くらべる */
      function showGoal(now) { goal.textContent = "🎯 " + want + "　｜　いま：" + now; }
      showGoal(apply(3));
    },

    /* ---------- IPA：トランザクション（COMMIT・ROLLBACK） ---------- */
    tx: function (c, p) {
      var box = el("div", "ls-tx", null, c.stage);
      c.layer = box;
      function acct(name, x) {
        var a = el("div", "ls-tx-acct", null, box);
        el("div", "ls-tx-name", "🏦 " + name, a);
        var v = el("div", "ls-tx-val", "", a);
        c.place(a, x, 42);
        return v;
      }
      var A = acct("A さん", 22), B = acct("B さん", 78);
      var steps = el("div", "ls-tx-steps", null, box);
      var s1 = el("div", "ls-tx-step", "① A から 1,000円 ひく", steps);
      var s2 = el("div", "ls-tx-step", p.mode === "fail" ? "⚡ エラー！" : "② B に 1,000円 たす", steps);
      var s3 = el("div", "ls-tx-step", p.mode === "fail" ? "↩ ROLLBACK（もとに もどす）" : "✅ COMMIT（かくてい）", steps);
      var money = el("div", "ls-flyer ls-tx-money", "💴", box);
      function yen(v) { return v.toLocaleString("ja-JP") + "円"; }
      function set(el2, v) { el2.textContent = yen(v); el2.classList.remove("ls-flash"); void el2.offsetWidth; el2.classList.add("ls-flash"); }
      var list = [
        [600, function () { s1.classList.add("on"); set(A, 4000); money.style.transitionDuration = "0ms"; c.place(money, 22, 26); money.style.opacity = 1; void money.offsetWidth; money.style.transitionDuration = "900ms"; c.place(money, p.mode === "fail" ? 50 : 78, 26); Sound.select(); }]
      ];
      if (p.mode === "fail") {
        list.push([1100, function () { s2.classList.add("on", "bad"); c.stage.classList.remove("ls-shake"); void c.stage.offsetWidth; c.stage.classList.add("ls-shake"); Sound.soft(); }]);
        list.push([1100, function () { s3.classList.add("on"); money.style.transitionDuration = "800ms"; c.place(money, 22, 26); c.after(800, function () { set(A, 5000); money.style.opacity = 0; }); }]);
      } else {
        list.push([1000, function () { s2.classList.add("on"); set(B, 3000); money.style.opacity = 0; Sound.select(); }]);
        list.push([900, function () { s3.classList.add("on"); Sound.heal(); }]);
      }
      c.loop(function () {
        A.textContent = yen(5000); B.textContent = yen(2000);
        [s1, s2, s3].forEach(function (x) { x.classList.remove("on", "bad"); });
        money.style.opacity = 0;
      }, list, 2200);
    },

    /* ---------- IPA：あんごう（共通鍵・公開鍵） ----------
     * mode "common"・"public"：てがみに かぎを かけて おくり、あける ところを 見せる／"pick"：どの かぎで かけるか えらぶ */
    crypto: function (c, p) {
      var box = el("div", "ls-cr", null, c.stage);
      c.layer = box;
      function person(name, x) {
        var d = el("div", "ls-cr-person", null, box);
        el("div", "ls-cr-face", name === "A" ? "🧑" : "👩", d);
        el("div", "ls-cr-name", name + " さん", d);
        c.place(d, x, 30);
        return d;
      }
      person("A", 12); person("B", 88);
      var letter = el("div", "ls-flyer ls-cr-letter", "📄", box);
      var keyA = el("div", "ls-cr-key", "", box), keyB = el("div", "ls-cr-key", "", box);
      c.place(keyA, 12, 52); c.place(keyB, 88, 52);
      var msg = el("div", "ls-cr-msg", "", box);
      c.place(msg, 50, 84);
      var thief = el("div", "ls-cr-thief", "🦹", box);
      c.place(thief, 50, 58);
      function reset() { letter.textContent = "📄"; letter.style.transitionDuration = "0ms"; c.place(letter, 25, 30); msg.textContent = ""; thief.classList.remove("on"); }
      reset();
      if (p.mode === "common") {
        keyA.textContent = "🔑 おなじ かぎ"; keyB.textContent = "🔑 おなじ かぎ";
        c.loop(reset, [
          [700, function () { letter.textContent = "🔒"; msg.textContent = "A：🔑 で かぎを かける"; Sound.select(); }],
          [900, function () { letter.style.transitionDuration = "1200ms"; c.place(letter, 75, 30); thief.classList.add("on"); msg.textContent = "とちゅうで みられても よめない"; }],
          [1400, function () { letter.textContent = "📄"; msg.textContent = "B：おなじ 🔑 で あける"; Sound.heal(); }]
        ], 1800);
        return;
      }
      keyA.textContent = ""; keyB.innerHTML = "";
      var pub = el("div", "ls-cr-k pub", "🔓 B の 公開鍵", keyB), sec = el("div", "ls-cr-k sec", "🗝️ B の 秘密鍵", keyB);
      if (p.mode === "public") {
        var copy = el("div", "ls-flyer ls-cr-k pub", "🔓 B の 公開鍵", box);
        c.loop(function () { reset(); copy.style.transitionDuration = "0ms"; c.place(copy, 88, 52); copy.style.opacity = 0; }, [
          [600, function () { copy.style.opacity = 1; copy.style.transitionDuration = "1000ms"; c.place(copy, 12, 52); msg.textContent = "B：公開鍵を みんなに くばる（見せて いい）"; }],
          [1400, function () { letter.textContent = "🔒"; msg.textContent = "A：B の 公開鍵で かぎを かける"; Sound.select(); }],
          [1000, function () { letter.style.transitionDuration = "1200ms"; c.place(letter, 75, 30); thief.classList.add("on"); msg.textContent = "公開鍵では あけられない"; }],
          [1400, function () { letter.textContent = "📄"; sec.classList.add("on"); msg.textContent = "B：じぶんの 秘密鍵で あける"; Sound.heal(); c.after(900, function () { sec.classList.remove("on"); }); }]
        ], 1800);
        return;
      }
      /* えらぶ：B さんに おくる てがみに かける かぎ */
      var ask = el("div", "ls-pc-ask ls-cr-ask", null, box);
      el("div", "ls-pc-ask-q", "❓ A さんは どの かぎで かける？", ask);
      var row = el("div", "ls-pc-ask-row", null, ask);
      var opts = [["🔓 B の 公開鍵", true], ["🗝️ B の 秘密鍵", false], ["🗝️ A の 秘密鍵", false]];
      var btns = opts.map(function (o) {
        var b = el("button", "ls-pc-choice", o[0], row);
        b.type = "button";
        b.addEventListener("click", function () {
          if (cur.ok) return;
          if (!o[1]) { b.disabled = true; b.classList.add("wrong"); c.miss(btns[0]); return; }
          ask.remove();
          letter.textContent = "🔒";
          msg.textContent = "B の 公開鍵で かけた ➡ B だけが あけられる";
          letter.style.transitionDuration = "1000ms";
          c.place(letter, 75, 30);
          c.after(1000, function () { letter.textContent = "📄"; sec.classList.add("on"); c.done(); });
        });
        return b;
      });
      c.target = btns[0];
    },

    /* ---------- かいはつ：ウォーターフォール と アジャイル ---------- */
    dev: function (c, p) {
      var box = el("div", "ls-dev", null, c.stage);
      c.layer = box;
      if (p.mode === "waterfall") {
        var names = ["ようけんていぎ", "せっけい", "プログラミング", "テスト", "うんよう"];
        var steps = names.map(function (n, i) {
          var d = el("div", "ls-dev-fall", n, box);
          c.place(d, 12 + i * 19, 16 + i * 15);
          return d;
        });
        var drop = el("div", "ls-flyer ls-dev-drop", "💧", box);
        var back = el("div", "ls-dev-back", "↩ もどるのは たいへん", box);
        c.place(back, 34, 86);
        var list = steps.map(function (d, i) {
          return [i ? 800 : 400, function () {
            steps.forEach(function (x, j) { x.classList.toggle("on", j <= i); });
            var q = c.posOf(d);
            drop.style.transitionDuration = i ? "700ms" : "0ms";
            c.place(drop, q.x, q.y - 9);
            Sound.select();
          }];
        });
        list.push([900, function () { back.classList.add("on"); }]);
        c.loop(function () { steps.forEach(function (x) { x.classList.remove("on"); }); back.classList.remove("on"); }, list, 1600);
        return;
      }
      /* アジャイル：みじかい くりかえしで すこしずつ できあがる */
      var ring = el("div", "ls-dev-ring", null, box);
      var parts = ["けいかく", "つくる", "みせる", "ふりかえり"];
      var cells = parts.map(function (n, i) {
        var d = el("div", "ls-dev-step", n, ring);
        var ang = (i / parts.length) * Math.PI * 2 - Math.PI / 2;
        d.style.left = (50 + Math.cos(ang) * 38) + "%";
        d.style.top = (50 + Math.sin(ang) * 38) + "%";
        return d;
      });
      var label = el("div", "ls-dev-sprint", "", ring);
      var product = el("div", "ls-dev-product", null, box);
      el("div", "ls-dev-plabel", "できあがり", product);
      var pieces = el("div", "ls-dev-pieces", "", product);
      var list2 = [];
      [1, 2, 3].forEach(function (n) {
        parts.forEach(function (_, i) {
          list2.push([i || n > 1 ? 450 : 300, function () {
            label.textContent = "スプリント " + n;
            cells.forEach(function (x, j) { x.classList.toggle("on", j === i); });
            if (i === 2) { pieces.textContent += "🧩"; Sound.select(); }
          }]);
        });
      });
      c.loop(function () { pieces.textContent = ""; label.textContent = ""; cells.forEach(function (x) { x.classList.remove("on"); }); }, list2, 1800);
    },

    /* ---------- じゅんばんに クリック（p.items が ただしい じゅん） ---------- */
    order: function (c, p) {
      var box = el("div", "ls-ord", null, c.stage);
      c.layer = box;
      var slots = el("div", "ls-ord-slots", null, box);
      var slotEls = p.items.map(function (_, i) {
        var s = el("div", "ls-ord-slot", null, slots);
        el("span", "ls-ord-num", String(i + 1), s);
        el("span", "ls-ord-text", "", s);
        return s;
      });
      var pool = el("div", "ls-ord-pool", null, box);
      var pos = 0;
      var cards = shuffleCopy(p.items.map(function (t, i) { return { t: t, i: i }; })).map(function (it) {
        var b = el("button", "ls-ord-card ls-target", it.t, pool);
        b.type = "button";
        b.addEventListener("click", function () {
          if (cur.ok || b.disabled) return;
          if (it.i !== pos) { c.miss(cardFor(pos)); return; }
          b.disabled = true;
          b.classList.add("used");
          slotEls[pos].classList.add("on");
          slotEls[pos].querySelector(".ls-ord-text").textContent = it.t;
          Sound.select();
          pos++;
          if (pos >= p.items.length) c.done();
        });
        b._i = it.i;
        return b;
      });
      function cardFor(i) { return cards.filter(function (b) { return b._i === i; })[0]; }
      c.target = function () { return cardFor(pos); };
    },

    /* ---------- ワード：もじ・かざり・そろえ・ひょう ----------
     * mode "type"（うつ と 段落の しるし ↵。日本語版 Word の 画面と 同じ 形）／"select"（ダブルクリックで えらぶ）／"bold"（B で 太字）／"size"（A▲ で 大きく）／
     * "align"（中央揃え）／"alignQuiz"（右揃えの 日づけを 見せるだけ）／"table"（挿入 ➡ 表 ➡ ますを えらぶ） */
    word: function (c, p) {
      var scr = c.monitor({ taskbar: false, wide: true });
      var app = el("div", "ls-wd", null, scr);
      var bar = el("div", "ls-wd-title", null, app);
      el("span", "ls-wd-logo", "W", bar);
      el("span", null, "Word", bar);
      var tabs = el("div", "ls-wd-tabs", null, app);
      var tabHome = el("span", "ls-wd-tab on", "ホーム", tabs);
      var tabIns = el("span", "ls-wd-tab", "挿入", tabs);
      el("span", "ls-wd-tab", "レイアウト", tabs);
      var ribbon = el("div", "ls-wd-ribbon", null, app);
      var page = el("div", "ls-wd-page", null, app);
      var B = {};
      function btn(key, label, cls) { var b = el("button", "ls-wd-btn" + (cls ? " " + cls : ""), label, ribbon); b.type = "button"; B[key] = b; return b; }
      function homeRibbon() {
        ribbon.innerHTML = "";
        var size = el("span", "ls-wd-size", "10.5", ribbon); B.sizeBox = size;
        btn("up", "A▲"); btn("down", "A▼");
        el("span", "ls-wd-sep", "", ribbon);
        btn("b", "B", "b"); btn("i", "I", "i"); btn("u", "U", "u");
        el("span", "ls-wd-sep", "", ribbon);
        btn("left", "⬅≡"); btn("center", "≡↔≡"); btn("right", "≡➡");
      }
      function para(text, cls) {
        var d = el("div", "ls-wd-p" + (cls ? " " + cls : ""), null, page);
        if (text != null) d.textContent = text;
        return d;
      }
      homeRibbon();
      if (p.mode === "type") {
        var p1 = para(""), p2 = para("");
        var full1 = "きょうは はれ。", full2 = "あしたも はれ。";
        function show(d, t, mark, caret) { d.innerHTML = ""; el("span", null, t, d); if (mark) el("span", "ls-wd-mark", "↵", d); if (caret) el("span", "ls-caret", "", d); }
        var list = [];
        full1.split("").forEach(function (_, i) { list.push([i ? 160 : 500, function () { show(p1, full1.slice(0, i + 1), false, true); }]); });
        list.push([600, function () { show(p1, full1, true, false); show(p2, "", false, true); c.pop("↵ Enter", p1); Sound.select(); }]);
        full2.split("").forEach(function (_, i) { list.push([i ? 160 : 600, function () { show(p2, full2.slice(0, i + 1), false, true); }]); });
        list.push([500, function () { show(p2, full2, true, false); }]);
        c.loop(function () { show(p1, "", false, true); p2.innerHTML = ""; }, list, 1800);
        return;
      }
      if (p.mode === "select" || p.mode === "bold") {
        var d = para(null);
        var w = el("span", "ls-wd-word", "ねこ", d);
        el("span", null, "が すき。", d);
        el("span", "ls-wd-mark", "↵", d);
        if (p.mode === "select") {
          if (!c.isDo) {
            var cu = c.cursor(80, 80);
            c.loop(function () { w.classList.remove("sel"); cu.jump(80, 80); }, [
              [0, function () { cu.to(w); }],
              [850, function () { c.pop("カチカチッ", w); Sound.select(); }],
              [300, function () { w.classList.add("sel"); }]
            ], 1800);
            return;
          }
          w.classList.add("ls-target");
          c.target = w;
          c.onDouble(w, function () { if (cur.ok) return; w.classList.add("sel"); c.done(); }, function (first) { if (!first && !cur.ok) c.pop("👆👆", w, "ls-pop-hint"); });
          return;
        }
        w.classList.add("sel");
        if (!c.isDo) {
          var cu2 = c.cursor(80, 80);
          c.loop(function () { w.classList.remove("bold"); B.b.classList.remove("on"); cu2.jump(80, 80); }, [
            [0, function () { cu2.to(B.b); }],
            [850, function () { B.b.classList.add("on"); w.classList.add("bold"); Sound.select(); c.pop("カチッ", B.b); }]
          ], 1800);
          return;
        }
        B.b.classList.add("ls-target");
        c.target = B.b;
        Object.keys(B).forEach(function (k) {
          if (k === "sizeBox") return;
          B[k].addEventListener("click", function () {
            if (cur.ok) return;
            if (k === "b") { B.b.classList.add("on"); w.classList.add("bold"); c.done(); }
            else c.miss(B.b);
          });
        });
        return;
      }
      if (p.mode === "size") {
        var SIZES = [10.5, 11, 12, 14, 16, 18, 20];
        var t = para("おしらせ", "ls-wd-titleline sel-all");
        para("あした は うんどうかい です。");
        var si = 0;
        function setSize(i) { si = i; B.sizeBox.textContent = String(SIZES[i]); t.style.fontSize = (SIZES[i] / 10.5 * 3) + "cqw"; }
        setSize(0);
        if (!c.isDo) {
          var cu3 = c.cursor(80, 80);
          var l3 = [[0, function () { cu3.to(B.up); }]];
          for (var k = 1; k <= 4; k++) (function (kk) { l3.push([kk === 1 ? 850 : 600, function () { setSize(kk); Sound.select(); c.pop("▲", B.up); }]); })(k);
          c.loop(function () { setSize(0); cu3.jump(80, 80); }, l3, 1800);
          return;
        }
        var goal = el("div", "ls-xl-goal", "🎯 " + p.target + " ポイント", app);
        B.up.classList.add("ls-target");
        c.target = function () { return SIZES[si] < p.target ? B.up : B.down; };
        B.up.addEventListener("click", function () { if (cur.ok) return; setSize(Math.min(SIZES.length - 1, si + 1)); Sound.select(); check(); });
        B.down.addEventListener("click", function () { if (cur.ok) return; setSize(Math.max(0, si - 1)); Sound.select(); check(); });
        function check() { if (SIZES[si] === p.target) { goal.classList.add("ok"); c.done(); } }
        return;
      }
      if (p.mode === "align" || p.mode === "alignQuiz") {
        var date = para("12月1日", p.mode === "alignQuiz" ? "right" : "");
        var title = para("おしらせ", "ls-wd-titleline" + (p.mode === "align" ? " sel-all" : ""));
        para("あした は うんどうかい です。");
        if (p.mode === "alignQuiz") { title.classList.add("center"); date.classList.add("ls-yellow-soft"); return; }
        if (!c.isDo) {
          var cu4 = c.cursor(80, 80);
          c.loop(function () { title.classList.remove("center"); B.center.classList.remove("on"); cu4.jump(80, 80); }, [
            [0, function () { cu4.to(B.center); }],
            [850, function () { B.center.classList.add("on"); title.classList.add("center"); Sound.select(); c.pop("カチッ", B.center); }]
          ], 1800);
          return;
        }
        B.center.classList.add("ls-target");
        c.target = B.center;
        ["left", "center", "right", "b", "i", "u", "up", "down"].forEach(function (k) {
          B[k].addEventListener("click", function () {
            if (cur.ok) return;
            title.classList.remove("center", "right");
            if (k === "center") { title.classList.add("center"); B.center.classList.add("on"); c.done(); }
            else { if (k === "right") title.classList.add("right"); c.miss(B.center); }
          });
        });
        return;
      }
      if (p.mode === "track") {
        /* 変更履歴：けした もじ（とりけし線）と くわえた もじ（下線）が 赤く のこる */
        tabHome.classList.remove("on");
        var tabRev = el("span", "ls-wd-tab on", "校閲", tabs);
        ribbon.innerHTML = "";
        var bTrack = el("button", "ls-wd-btn on", "🖍️ 変更履歴の記録", ribbon);
        var bOk = el("button", "ls-wd-btn", "✔ 承諾", ribbon), bNo = el("button", "ls-wd-btn", "✖ 元に戻す", ribbon);
        var bCom = el("button", "ls-wd-btn", "💬 コメント", ribbon);
        [bTrack, bOk, bNo, bCom].forEach(function (b) { b.type = "button"; });
        var line = para(null);
        function tracked() {
          line.innerHTML = "";
          el("span", null, "あした は ", line);
          el("span", "ls-wd-del", "うんどうかい", line);
          el("span", "ls-wd-ins", "えんそく", line);
          el("span", null, " です。", line);
        }
        function accept() { line.textContent = "あした は えんそく です。"; }
        function reject() { line.textContent = "あした は うんどうかい です。"; }
        tracked();
        if (!c.isDo) {
          var cu6 = c.cursor(80, 80);
          c.loop(function () { tracked(); bOk.classList.remove("on"); cu6.jump(80, 80); }, [
            [600, function () { c.pop("赤い しるし ＝ なおした ところ", line); }],
            [1100, function () { cu6.to(bOk); }],
            [850, function () { bOk.classList.add("on"); accept(); Sound.select(); c.pop("きまった", line); }]
          ], 1800);
          return;
        }
        bOk.classList.add("ls-target");
        c.target = bOk;
        bOk.addEventListener("click", function () { if (cur.ok) return; accept(); bOk.classList.add("on"); c.done(); });
        [bNo, bCom, bTrack].forEach(function (b) {
          b.addEventListener("click", function () {
            if (cur.ok) return;
            if (b === bNo) { reject(); c.pop("もとに もどった（なおしが きえた）", line); c.after(1000, function () { if (!cur.ok) tracked(); }); }
            c.miss(bOk);
          });
        });
        return;
      }
      /* ひょう：挿入タブ ➡ 表 ➡ ますを なぞる */
      para("じかんわり");
      var tablePlace = el("div", "ls-wd-tablewrap", null, page);
      function insRibbon() {
        tabHome.classList.remove("on"); tabIns.classList.add("on");
        ribbon.innerHTML = "";
        var tb = el("button", "ls-wd-btn ls-wd-tbl", "▦ 表", ribbon); tb.type = "button"; B.table = tb;
        var ib = el("button", "ls-wd-btn", "🖼️ 画像", ribbon); ib.type = "button"; B.img = ib;
      }
      insRibbon();
      var grid = el("div", "ls-wd-grid hidden", null, app);
      var gcells = [];
      for (var r = 0; r < 4; r++) for (var cc = 0; cc < 5; cc++) { var g = el("div", "ls-wd-gc", null, grid); g.dataset.r = r; g.dataset.c = cc; gcells.push(g); }
      var gl = el("div", "ls-wd-glabel", "", grid);
      function hover(cols, rows) {
        gcells.forEach(function (g) { g.classList.toggle("on", +g.dataset.c < cols && +g.dataset.r < rows); });
        gl.textContent = cols && rows ? "表 (" + cols + " x " + rows + ")" : "";
      }
      function insert(cols, rows) {
        tablePlace.innerHTML = "";
        var t2 = el("div", "ls-wd-table", null, tablePlace);
        t2.style.gridTemplateColumns = "repeat(" + cols + ", 1fr)";
        for (var i = 0; i < cols * rows; i++) el("div", "ls-wd-tc", "", t2);
        grid.classList.add("hidden");
      }
      if (!c.isDo) {
        var cu5 = c.cursor(80, 80);
        c.loop(function () { tablePlace.innerHTML = ""; grid.classList.add("hidden"); hover(0, 0); cu5.jump(80, 80); }, [
          [0, function () { cu5.to(B.table); }],
          [800, function () { grid.classList.remove("hidden"); Sound.select(); }],
          [400, function () { hover(1, 1); }], [300, function () { hover(2, 1); }], [300, function () { hover(3, 1); }], [300, function () { hover(3, 2); cu5.to(gcells[1 * 5 + 2], 300); }],
          [700, function () { insert(3, 2); Sound.select(); }]
        ], 1800);
        return;
      }
      B.table.classList.add("ls-target");
      c.target = function () { return grid.classList.contains("hidden") ? B.table : gcells[1 * 5 + 2]; };
      B.table.addEventListener("click", function () { if (cur.ok) return; grid.classList.remove("hidden"); Sound.select(); });
      B.img.addEventListener("click", function () { if (!cur.ok) c.miss(B.table); });
      gcells.forEach(function (g) {
        var cols = +g.dataset.c + 1, rows = +g.dataset.r + 1;
        g.addEventListener("pointerenter", function () { hover(cols, rows); });
        g.addEventListener("click", function () {
          if (cur.ok) return;
          hover(cols, rows);
          if (cols === 3 && rows === 2) { insert(3, 2); c.done(); }
          else { insert(cols, rows); c.miss(gcells[1 * 5 + 2]); c.after(900, function () { if (!cur.ok) { tablePlace.innerHTML = ""; grid.classList.remove("hidden"); } }); }
        });
      });
    },

    /* ---------- 科目B：セキュリティの じれい（ルールと ひょうを くらべる） ----------
     * mode "demo"：1ぎょうずつ ✅ ❌ を つけて 見せる／"pick"：ルール2 に いはん している 行を ぜんぶ えらんで けってい */
    "case": function (c, p) {
      var box = el("div", "ls-case", null, c.stage);
      c.layer = box;
      var rules = [["ルール1", "パスワードは 8もじ いじょう"], ["ルール2", "やめた 人の アカウントは すぐ けす"], ["ルール3", "USBメモリは きょかされた もの だけ"]];
      var rows = [
        ["1", "パスワードを 10もじに した", 0],
        ["2", "やめた 人の アカウントを 1か月 のこした", 2],
        ["3", "じぶんの USBメモリで データを もちだした", 3],
        ["4", "やめた 人の アカウントを その日に けした", 0],
        ["5", "やめた 人の IDで ログインできる ままだった", 2]
      ];
      var rb = el("div", "ls-case-rules", null, box);
      var ruleEls = rules.map(function (r) { var d = el("div", "ls-case-rule", null, rb); el("b", null, r[0], d); el("span", null, "　" + r[1], d); return d; });
      var t = el("div", "ls-case-table", null, box);
      var head = el("div", "ls-case-tr th", null, t);
      ["項番", "うんよう", ""].forEach(function (h) { el("div", "ls-case-td", h, head); });
      var trs = rows.map(function (r) {
        var tr = el("div", "ls-case-tr", null, t);
        el("div", "ls-case-td no", r[0], tr);
        el("div", "ls-case-td", r[1], tr);
        el("div", "ls-case-td mark", "", tr);
        return tr;
      });
      if (p.mode === "demo") {
        var list = rows.map(function (r, i) {
          return [i ? 1000 : 500, function () {
            trs.forEach(function (x, j) { x.classList.toggle("now", j === i); });
            ruleEls.forEach(function (x, j) { x.classList.toggle("on", r[2] === j + 1); });
            var m = trs[i].querySelector(".mark");
            m.textContent = r[2] ? "❌ ルール" + r[2] : "✅";
            m.className = "ls-case-td mark " + (r[2] ? "bad" : "good");
            Sound.select();
          }];
        });
        c.loop(function () { trs.forEach(function (x) { x.classList.remove("now"); x.querySelector(".mark").textContent = ""; }); ruleEls.forEach(function (x) { x.classList.remove("on"); }); }, list, 2200);
        return;
      }
      ruleEls[1].classList.add("on");
      var picked = {};
      var want = rows.filter(function (r) { return r[2] === 2; }).map(function (r) { return r[0]; }).join(",");
      trs.forEach(function (tr, i) {
        tr.classList.add("pick", "ls-target");
        tr.addEventListener("click", function () {
          if (cur.ok) return;
          picked[i] = !picked[i];
          tr.classList.toggle("picked", !!picked[i]);
          tr.querySelector(".mark").textContent = picked[i] ? "☑" : "";
          Sound.select();
        });
      });
      var go = el("button", "ls-keybtn ls-case-go", "✔ けってい", box);
      go.type = "button";
      c.target = function () { return go; };
      go.addEventListener("click", function () {
        if (cur.ok) return;
        var got = rows.filter(function (r, i) { return picked[i]; }).map(function (r) { return r[0]; }).join(",");
        if (got === want) {
          trs.forEach(function (tr, i) { var m = tr.querySelector(".mark"); m.textContent = rows[i][2] === 2 ? "❌" : ""; m.className = "ls-case-td mark bad"; });
          c.done();
        } else {
          /* まちがえた 行を みじかく しめす（えらびすぎ ＝ ピンク、たりない ＝ きいろ） */
          trs.forEach(function (tr, i) {
            var should = rows[i][2] === 2;
            tr.classList.toggle("over", !!picked[i] && !should);
            tr.classList.toggle("under", !picked[i] && should);
          });
          c.after(1400, function () { trs.forEach(function (tr) { tr.classList.remove("over", "under"); }); });
          c.miss(go);
        }
      });
    },

    /* ---------- 2分探索木（ちいさい ➡ 左、おおきい ➡ 右） ---------- */
    bst: function (c, p) {
      var box = el("div", "ls-bst", null, c.stage);
      c.layer = box;
      var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "0 0 100 100");
      svg.setAttribute("preserveAspectRatio", "none");
      svg.setAttribute("class", "ls-bst-svg");
      box.appendChild(svg);
      var nodes = {};   // value -> { x, y, el, left, right }
      var root = null;
      function addLine(a, b) {
        var l = document.createElementNS("http://www.w3.org/2000/svg", "line");
        l.setAttribute("x1", a.x); l.setAttribute("y1", a.y); l.setAttribute("x2", b.x); l.setAttribute("y2", b.y);
        l.setAttribute("vector-effect", "non-scaling-stroke");
        svg.appendChild(l);
      }
      function place(v, parent, side) {
        var depth = parent ? parent.depth + 1 : 0;
        var x = parent ? parent.x + (side === "L" ? -1 : 1) * (22 / Math.pow(2, depth - 1)) : 46;
        var y = 16 + depth * 22;
        var n = { v: v, x: x, y: y, depth: depth, parent: parent, side: side, el: el("div", "ls-bst-node", String(v), box) };
        c.place(n.el, x, y);
        if (parent) { parent[side === "L" ? "left" : "right"] = n; addLine(parent, n); }
        else root = n;
        nodes[v] = n;
        n.el.classList.add("ls-appear");
        return n;
      }
      function insertAuto(v) {
        if (!root) return place(v, null);
        var cur2 = root;
        while (true) {
          var side = v < cur2.v ? "L" : "R";
          var next = side === "L" ? cur2.left : cur2.right;
          if (!next) return place(v, cur2, side);
          cur2 = next;
        }
      }
      var hint = el("div", "ls-bst-hint", "", box);
      c.place(hint, 84, 10);
      var start = [50, 30, 70, 20, 40];
      function clearAll() { box.querySelectorAll(".ls-bst-node, .ls-bst-new").forEach(function (x) { x.remove(); }); while (svg.firstChild) svg.removeChild(svg.firstChild); nodes = {}; root = null; }
      if (!p.target) {
        var list = start.map(function (v, i) {
          return [i ? 1000 : 400, function () {
            hint.textContent = "いれる：" + v;
            var n = insertAuto(v);
            /* どの まるで 左・右を きめたか（さいごに くらべた まる） */
            if (n.parent) c.pop(n.side === "L" ? "⬅ " + v + " ＜ " + n.parent.v : v + " ＞ " + n.parent.v + " ➡", n.el);
            Sound.select();
          }];
        });
        c.loop(function () { clearAll(); hint.textContent = ""; }, list, 2000);
        return;
      }
      start.forEach(function (v) { insertAuto(v); });
      box.querySelectorAll(".ls-bst-node").forEach(function (x) { x.classList.remove("ls-appear"); });
      var v = p.target;
      hint.textContent = "いれる：" + v;
      var at = root;
      var cand = el("div", "ls-bst-new", String(v), box);
      function moveCand() { c.place(cand, at.x, at.y - 11); at.el.classList.add("now"); }
      moveCand();
      var pad = el("div", "ls-bst-pad", null, box);
      var bl = el("button", "ls-keybtn ls-bst-btn", "⬅ ちいさい", pad), br = el("button", "ls-keybtn ls-bst-btn", "おおきい ➡", pad);
      bl.type = br.type = "button";
      bl.classList.add("ls-target"); br.classList.add("ls-target");
      c.target = function () { return v < at.v ? bl : br; };
      function choose(side) {
        if (cur.ok) return;
        var right = (v < at.v ? "L" : "R");
        if (side !== right) { c.pop(v + (v < at.v ? " ＜ " : " ＞ ") + at.v, at.el); c.miss(right === "L" ? bl : br); return; }
        Sound.select();
        at.el.classList.remove("now");
        var next = side === "L" ? at.left : at.right;
        if (next) { at = next; moveCand(); return; }
        cand.remove();
        place(v, at, side);
        c.done();
      }
      bl.addEventListener("click", function () { choose("L"); });
      br.addEventListener("click", function () { choose("R"); });
    },

    /* ---------- 科目B：スタック・キュー・さいき ----------
     * mode "stack"・"queue"：p.ops（"push 3"・"pop"）を じゅんに。✋ やってみる では pop の まえに でる かずを あてる
     * mode "recur"：fact(p.n) を よぶ たびに つみかさね、こたえが もどる。✋ では もどる こたえを あてる */
    stack: function (c, p) {
      var box = el("div", "ls-st ls-st-" + p.mode, null, c.stage);
      c.layer = box;
      var holder = el("div", "ls-st-holder", null, box);
      var side = el("div", "ls-st-side", null, box);
      var opsBox = el("div", "ls-st-ops", null, side);
      var outBox = el("div", "ls-st-out", "", side);
      var ctrl = el("div", "ls-pc-ctrl", null, side);
      var events = [];   // { label, apply(), ask? }
      var items = [];    // いま 入っている もの
      var frames = [];   // さいき：よんだ かんすう
      function renderItems() {
        holder.innerHTML = "";
        if (p.mode === "queue") { el("div", "ls-st-tag", "⬅ でぐち", holder); }
        if (p.mode === "stack") el("div", "ls-st-tag", "⬆ ここから でる", holder);
        var list = el("div", "ls-st-list", null, holder);
        items.forEach(function (v, i) {
          var d = el("div", "ls-st-item", String(v), list);
          if (i === items.length - 1) d.classList.add("last");
        });
        if (p.mode === "queue") el("div", "ls-st-tag", "いりぐち ⬅", holder);
      }
      function out(text) { outBox.textContent = text; outBox.classList.remove("ls-flash"); void outBox.offsetWidth; outBox.classList.add("ls-flash"); }
      if (p.mode === "recur") {
        /* よぶ：fact(n) … fact(1) ／ もどる：fact(1)=1, fact(2)=2 … */
        for (var k = p.n; k >= 1; k--) (function (m) {
          events.push({ label: "fact(" + m + ") を よぶ", apply: function () {
            items.push(m === 1 ? "fact(1)" : "fact(" + m + ") ＝ " + m + " × fact(" + (m - 1) + ")"); frames.push(m); renderItems(); out("");
          } });
        })(k);
        var val = 1;
        for (var m2 = 1; m2 <= p.n; m2++) (function (m) {
          var v = 1; for (var t = 2; t <= m; t++) v *= t;
          var wrong = [v + m, Math.max(1, v - 1), m * m === v ? v + 2 : m * m].filter(function (x, i, a) { return x !== v && a.indexOf(x) === i; }).slice(0, 2);
          events.push({ label: "fact(" + m + ") が もどる", ask: { q: "fact(" + m + ") の こたえは？", choices: [String(v)].concat(wrong.map(String)), a: 0 }, apply: function () {
            items.pop(); renderItems(); out("⬇ fact(" + m + ") ＝ " + v + (m < p.n ? "　を したへ わたす" : "　（さいごの こたえ）"));
          } });
        })(m2);
      } else {
        p.ops.forEach(function (op) {
          var parts = op.split(" ");
          if (parts[0] === "push") {
            var v = +parts[1];
            events.push({ label: "push " + v, apply: function () { items.push(v); renderItems(); out("⬇ " + v + " を いれた"); } });
          } else {
            events.push({ label: "pop", pop: true, apply: function () {
              var got = p.mode === "stack" ? items.pop() : items.shift();
              renderItems(); out("⬆ " + got + " が でた");
              return got;
            } });
          }
        });
      }
      var opEls = events.map(function (ev) { return el("div", "ls-st-op", ev.label, opsBox); });
      function mark(i) { opEls.forEach(function (o, j) { o.classList.toggle("now", j === i); o.classList.toggle("past", j < i); }); }
      function reset() { items = []; frames = []; renderItems(); out(""); mark(-1); }
      reset();
      /* pop の まえに、でる かずを しらべる（見せる まえの ようす で） */
      function peek() { return p.mode === "stack" ? items[items.length - 1] : items[0]; }
      if (!c.isDo) {
        c.loop(reset, events.map(function (ev, i) { return [i ? 1000 : 500, function () { mark(i); ev.apply(); Sound.select(); }]; }), 1800);
        return;
      }
      var pos = 0;
      var next = el("button", "ls-keybtn ls-pc-next", "▶ つぎ", ctrl);
      next.type = "button";
      next.classList.add("ls-target");
      var askBox = el("div", "ls-pc-ask hidden", null, ctrl);
      c.target = function () { return askBox.classList.contains("hidden") ? next : askBox.querySelector(".ls-pc-choice:not(:disabled)"); };
      function step() {
        var ev = events[pos];
        mark(pos);
        ev.apply();
        Sound.select();
        pos++;
        if (pos >= events.length) { next.classList.add("hidden"); c.done(); }
      }
      function ask(q, choices, a) {
        next.classList.add("hidden");
        askBox.classList.remove("hidden");
        askBox.innerHTML = "";
        el("div", "ls-pc-ask-q", "❓ " + q, askBox);
        var row = el("div", "ls-pc-ask-row", null, askBox);
        choices.forEach(function (ch, i) {
          var b = el("button", "ls-pc-choice", ch, row);
          b.type = "button";
          b.addEventListener("click", function () {
            if (cur.ok) return;
            if (i === a) { Sound.correct(); askBox.classList.add("hidden"); next.classList.remove("hidden"); step(); }
            else { b.disabled = true; b.classList.add("wrong"); c.miss(row.children[a]); }
          });
        });
      }
      next.addEventListener("click", function () {
        if (cur.ok || pos >= events.length) return;
        var ev = events[pos];
        mark(pos);
        if (ev.pop) {
          var right = peek();
          var opts = items.filter(function (x, i, a) { return a.indexOf(x) === i; });
          var choices = [String(right)].concat(opts.filter(function (x) { return x !== right; }).map(String)).slice(0, 3);
          if (choices.length < 2) choices.push(String(right + 1));
          ask("でるのは どれ？", choices, 0);
          return;
        }
        if (ev.ask) { ask(ev.ask.q, ev.ask.choices, ev.ask.a); return; }
        step();
      });
    },

    /* ---------- エクセル：IF と VLOOKUP ---------- */
    xlif: function (c, p) {
      var S = c.sheet({ cols: 6, rows: 4 });
      if (p.mode === "vlookup") {
        S.set("A1", "コード"); S.set("B1", "ねだん");
        S.set("D1", "コード"); S.set("E1", "なまえ"); S.set("F1", "ねだん");
        [["A01", "りんご", 120], ["B02", "みかん", 80], ["C03", "ぶどう", 300]].forEach(function (r, i) { S.set("D" + (i + 2), r[0]); S.set("E" + (i + 2), r[1]); S.set("F" + (i + 2), r[2]); });
        S.set("A2", "B02");
        function clear() { Object.keys(S.cells).forEach(function (k) { S.cells[k].classList.remove("ls-band", "ls-yellow", "ref-a", "ref-b"); }); }
        c.loop(function () { clear(); S.set("B2", ""); S.select("B2"); S.fx.textContent = "=VLOOKUP(A2,D2:F4,3,FALSE)"; }, [
          [600, function () { S.cell("A2").classList.add("ref-a"); c.pop("さがす：B02", S.cell("A2")); }],
          [900, function () { S.range("D2", "D4").forEach(function (e) { e.classList.add("ls-band"); }); c.pop("ひだりの れつで さがす", S.cell("D2")); }],
          [1000, function () { S.cell("D3").classList.add("ls-yellow"); Sound.select(); }],
          [800, function () { ["D3", "E3", "F3"].forEach(function (r, i) { c.after(i * 250, function () { S.cell(r).classList.add("ref-b"); }); }); c.pop("1・2・3れつめ", S.cell("E3")); }],
          [1000, function () { S.set("B2", 80); c.pop("80", S.cell("B2")); Sound.heal(); }]
        ], 1800);
        return;
      }
      S.set("A1", "なまえ"); S.set("B1", "てん"); S.set("C1", "けっか");
      var ROWS = [["たなか", 72], ["すずき", 45], ["さとう", 60]];
      ROWS.forEach(function (r, i) { S.set("A" + (i + 2), r[0]); S.set("B" + (i + 2), r[1]); });
      var cond = el("div", "ls-xi-cond", "", S.app);
      function evalRow(i) {
        var row = i + 2, v = ROWS[i][1], ok = v >= 60;
        S.select("C" + row);
        S.fx.textContent = '=IF(B' + row + '>=60,"合格","不合格")';
        Object.keys(S.cells).forEach(function (k) { S.cells[k].classList.remove("ref-a"); });
        S.cell("B" + row).classList.add("ref-a");
        cond.textContent = v + " >= 60 → " + (ok ? "はい ✅" : "いいえ ❌");
        cond.className = "ls-xi-cond " + (ok ? "yes" : "no");
        return ok ? "合格" : "不合格";
      }
      function reset() { ROWS.forEach(function (_, i) { S.set("C" + (i + 2), ""); }); cond.textContent = ""; cond.className = "ls-xi-cond"; S.select("C2"); S.fx.textContent = ""; }
      reset();
      if (!c.isDo) {
        var list = [];
        ROWS.forEach(function (_, i) {
          list.push([i ? 900 : 500, function () { evalRow(i); }]);
          list.push([900, function () { S.set("C" + (i + 2), evalRow(i)); Sound.select(); }]);
        });
        c.loop(reset, list, 1800);
        return;
      }
      var ctrl = el("div", "ls-xi-ctrl", null, S.app);
      var next = el("button", "ls-keybtn ls-pc-next", "▶ つぎ", ctrl);
      next.type = "button";
      next.classList.add("ls-target");
      var askBox = el("div", "ls-pc-ask hidden", null, ctrl);
      var pos = 0;
      c.target = function () { return askBox.classList.contains("hidden") ? next : askBox.querySelector(".ls-pc-choice:not(:disabled)"); };
      next.addEventListener("click", function () {
        if (cur.ok || pos >= ROWS.length) return;
        var right = evalRow(pos);
        cond.textContent = ROWS[pos][1] + " >= 60 → ？";
        cond.className = "ls-xi-cond";
        next.classList.add("hidden");
        askBox.classList.remove("hidden");
        askBox.innerHTML = "";
        el("div", "ls-pc-ask-q", "❓ C" + (pos + 2) + " は？", askBox);
        var row = el("div", "ls-pc-ask-row", null, askBox);
        ["合格", "不合格"].forEach(function (t) {
          var b = el("button", "ls-pc-choice", t, row);
          b.type = "button";
          b.addEventListener("click", function () {
            if (cur.ok) return;
            if (t !== right) { b.disabled = true; b.classList.add("wrong"); c.miss(); return; }
            Sound.correct();
            evalRow(pos);
            S.set("C" + (pos + 2), right);
            askBox.classList.add("hidden");
            next.classList.remove("hidden");
            pos++;
            if (pos >= ROWS.length) { next.classList.add("hidden"); c.done(); }
          });
        });
      });
    },

    /* ---------- エクセル：並べ替え と フィルター ---------- */
    xlsort: function (c, p) {
      var S = c.sheet({ cols: 3, rows: 5 });
      var DATA = [["たなか", "1年", 72], ["すずき", "2年", 45], ["さとう", "1年", 90], ["やまだ", "2年", 60]];
      var rows = DATA.slice();
      S.set("A1", "なまえ"); S.set("B1", "学年"); S.set("C1", "てん");
      function render(hideNot) {
        rows.forEach(function (r, i) {
          ["A", "B", "C"].forEach(function (L, j) { S.set(L + (i + 2), r[j]); });
          var hide = hideNot && r[1] !== hideNot;
          ["A", "B", "C"].forEach(function (L) { S.cell(L + (i + 2)).classList.toggle("ls-hide-row", !!hide); });
          S.rowHead(i + 2).classList.toggle("ls-hide-row", !!hide);
          S.rowHead(i + 2).classList.toggle("ls-filtered", !!hideNot);
        });
      }
      render();
      S.select(null);
      if (p.mode === "sort") {
        var up = el("button", "ls-wd-btn ls-xs-btn", "↑ 昇順", S.ribbon), down = el("button", "ls-wd-btn ls-xs-btn", "↓ 降順", S.ribbon);
        up.type = down.type = "button";
        function sortBy(dir) { rows.sort(function (a, b) { return dir * (a[2] - b[2]); }); render(); S.range("C2", "C5").forEach(function (e) { e.classList.remove("ls-flash"); void e.offsetWidth; e.classList.add("ls-flash"); }); }
        if (!c.isDo) {
          var cu = c.cursor(85, 85);
          c.loop(function () { rows = DATA.slice(); render(); up.classList.remove("on"); cu.jump(85, 85); S.select("C2"); }, [
            [0, function () { cu.to(up); }],
            [850, function () { up.classList.add("on"); sortBy(1); Sound.select(); c.pop("ちいさい じゅん", S.cell("C2")); }]
          ], 2200);
          return;
        }
        S.select("C2");
        up.classList.add("ls-target");
        c.target = up;
        up.addEventListener("click", function () { if (cur.ok) return; sortBy(1); up.classList.add("on"); c.done(); });
        down.addEventListener("click", function () { if (cur.ok) return; sortBy(-1); c.pop("おおきい じゅん に なった", S.cell("C2")); c.miss(up); });
        return;
      }
      /* フィルター：学年の ▼ */
      var drop = el("button", "ls-xs-drop", "▼", S.colHead("B"));
      drop.type = "button";
      var menu = el("div", "ls-xs-menu hidden", null, S.app);
      var opts = ["すべて", "1年", "2年"].map(function (t) { var b = el("button", "ls-xs-opt", t, menu); b.type = "button"; return b; });
      function choose(t) { menu.classList.add("hidden"); render(t === "すべて" ? null : t); drop.classList.toggle("on", t !== "すべて"); }
      if (!c.isDo) {
        var cu2 = c.cursor(85, 85);
        c.loop(function () { choose("すべて"); cu2.jump(85, 85); }, [
          [0, function () { cu2.to(drop); }],
          [850, function () { menu.classList.remove("hidden"); Sound.select(); }],
          [500, function () { cu2.to(opts[1], 400); }],
          [600, function () { choose("1年"); Sound.select(); c.pop("1年 だけ", S.cell("B2")); }]
        ], 2200);
        return;
      }
      drop.classList.add("ls-target");
      c.target = function () { return menu.classList.contains("hidden") ? drop : opts[1]; };
      drop.addEventListener("click", function (e) { e.stopPropagation(); if (!cur.ok) { menu.classList.remove("hidden"); Sound.select(); } });
      opts.forEach(function (b, i) {
        b.addEventListener("click", function () {
          if (cur.ok) return;
          choose(b.textContent);
          if (i === 1) c.done(); else c.miss(drop);
        });
      });
    },

    /* ---------- エクセル：表示形式（¥・％） ---------- */
    xlfmt: function (c, p) {
      var S = c.sheet({ cols: 3, rows: 3 });
      S.set("A1", "しょうひん"); S.set("B1", "ねだん"); S.set("C1", "わりびき");
      S.set("A2", "ノート");
      var yen = el("button", "ls-wd-btn ls-xs-btn", "¥", S.ribbon), pct = el("button", "ls-wd-btn ls-xs-btn", "%", S.ribbon);
      yen.type = pct.type = "button";
      var V = { B2: 1234, C2: 0.25 };
      function show(ref, fmt) {
        var v = V[ref];
        S.set(ref, fmt === "yen" ? "¥" + v.toLocaleString("ja-JP") : fmt === "pct" ? Math.round(v * 100) + "%" : v);
        S.cell(ref).classList.add("num");
      }
      function sel(ref) { S.select(ref); S.fx.textContent = String(V[ref]); }   /* 数式バーは もとの あたいの まま */
      function reset() { show("B2"); show("C2"); yen.classList.remove("on"); pct.classList.remove("on"); sel("B2"); }
      reset();
      if (!c.isDo) {
        var cu = c.cursor(85, 85);
        c.loop(function () { reset(); cu.jump(85, 85); }, [
          [0, function () { cu.to(yen); }],
          [850, function () { yen.classList.add("on"); show("B2", "yen"); Sound.select(); c.pop("¥1,234（なかみは 1234）", S.cell("B2")); }],
          [1200, function () { sel("C2"); cu.to(pct); }],
          [850, function () { pct.classList.add("on"); show("C2", "pct"); Sound.select(); c.pop("25%（なかみは 0.25）", S.cell("C2")); }]
        ], 2000);
        return;
      }
      yen.classList.add("ls-target");
      c.target = yen;
      yen.addEventListener("click", function () { if (cur.ok) return; show("B2", "yen"); yen.classList.add("on"); c.done(); });
      pct.addEventListener("click", function () {
        if (cur.ok) return;
        show("B2", "pct");
        c.pop("123400% ？", S.cell("B2"));
        c.miss(yen);
        c.after(900, function () { if (!cur.ok) show("B2"); });
      });
    },

    /* マウスを うごかす ➡ やじるしが うごく */
    mouseMove: function (c) {
      c.monitor();
      var m = c.mouse();
      if (!c.isDo) {
        var cu = c.cursor(30, 55);
        c.loop(function () { cu.jump(30, 55); m.slide(0, 0); }, [
          [0, function () { m.slide(-40, 0); cu.to([12, 55], 800); }],
          [900, function () { m.slide(40, -20); cu.to([70, 30], 900); }],
          [1000, function () { m.slide(10, 25); cu.to([45, 75], 900); }]
        ], 1000);
        return;
      }
      var star = c.icon("⭐", 68, 40);
      star.classList.add("ls-star", "ls-target");
      c.target = star;
      var hit = function () {
        if (cur.ok) return;
        star.classList.add("ls-spin");
        c.done();
      };
      star.addEventListener("pointerenter", hit);
      star.addEventListener("pointerdown", hit);
    },

    /* クリック ＝ えらぶ */
    click: function (c) {
      c.monitor();
      var m = c.mouse();
      var file = c.file("", 35, 42), folder = c.folder("", 62, 42);
      if (!c.isDo) {
        var cu = c.cursor(80, 80);
        c.loop(function () { file.classList.remove("sel"); cu.jump(80, 80); }, [
          [0, function () { cu.to(file); }],
          [850, function () { m.press("l"); file.classList.add("sel"); c.pop("カチッ", file); }]
        ], 1700);
        return;
      }
      m.light("l");
      file.classList.add("ls-target");
      c.target = file;
      [file, folder].forEach(function (ic) {
        ic.addEventListener("click", function () {
          if (cur.ok) return;
          [file, folder].forEach(function (x) { x.classList.remove("sel"); });
          ic.classList.add("sel");
          if (ic === file) c.done(); else c.miss(file);
        });
      });
    },

    /* ダブルクリック ＝ ひらく */
    dblclick: function (c) {
      c.monitor();
      var m = c.mouse();
      var folder = c.folder("", 40, 42);
      var win = el("div", "ls-win hidden", null, c.layer);
      var wt = el("div", "ls-win-title", null, win);
      el("span", null, "📂", wt);
      el("span", "ls-win-x", "✕", wt);
      var wb = el("div", "ls-win-body", null, win);
      ["", "", ""].forEach(function (pic, i) { c.file(pic, 22 + i * 28, 50, wb); });
      function open() { win.classList.remove("hidden"); folder.classList.add("sel"); folder.querySelector(".ls-icon-pic").textContent = "📂"; }
      function close() { win.classList.add("hidden"); folder.classList.remove("sel"); folder.querySelector(".ls-icon-pic").textContent = "📁"; }
      if (!c.isDo) {
        var cu = c.cursor(80, 80);
        c.loop(function () { close(); cu.jump(80, 80); }, [
          [0, function () { cu.to(folder); }],
          [850, function () { m.press("l", 2); c.pop("カチカチッ", folder); }],
          [450, open]
        ], 1900);
        return;
      }
      m.light("l");
      folder.classList.add("ls-target");
      c.target = folder;
      c.onDouble(folder, function () {
        if (cur.ok) return;
        open();
        c.done();
      }, function (first) {
        if (cur.ok) return;
        if (first) folder.classList.add("sel");
        else c.pop("👆👆", folder, "ls-pop-hint");   /* 1かいだけ だったら「もう1かい すばやく」を 絵で */
      });
    },

    /* ドラッグ ＝ うごかす */
    drag: function (c) {
      c.monitor();
      var m = c.mouse();
      var file = c.file("", 25, 45), folder = c.folder("", 72, 45);
      if (!c.isDo) {
        var cu = c.cursor(80, 80);
        c.loop(function () {
          file.classList.remove("ls-gone", "sel", "dragging");
          file.style.transitionDuration = "0ms";
          c.place(file, 25, 45);
          cu.jump(80, 80);
          m.release();
        }, [
          [0, function () { cu.to(file); }],
          [800, function () { m.press("l", 1, true); file.classList.add("sel", "dragging"); c.pop("✊", file); }],
          [400, function () { file.style.transitionDuration = "1000ms"; c.place(file, 72, 45); cu.to(folder, 1000); }],
          [1100, function () { m.release(); file.classList.add("ls-gone"); folder.classList.add("ls-bounce"); c.pop("ポン", folder); }],
          [500, function () { folder.classList.remove("ls-bounce"); }]
        ], 1300);
        return;
      }
      m.light("l");
      file.classList.add("ls-target");
      c.target = file;
      c.draggable(file, function (x, y) {
        if (c.over(x, y, folder)) {
          file.classList.add("ls-gone");
          folder.classList.add("ls-bounce");
          c.done();
          return true;
        }
        c.hint(file);
        return false;
      });
    },

    /* みぎクリック ＝ メニュー */
    rightclick: function (c) {
      c.monitor();
      var m = c.mouse();
      var file = c.file("", 35, 38);
      var menu = el("div", "ls-menu hidden", null, c.layer);
      [["📋", "コピー"], ["✂️", "きりとり"], ["✏️", "なまえ"], ["🗑️", "さくじょ"]].forEach(function (r) {
        var row = el("div", "ls-menu-row", null, menu);
        el("span", null, r[0], row);
        el("span", "ls-menu-label", r[1], row);
      });
      c.place(menu, 52, 34);
      function show() { menu.classList.remove("hidden"); file.classList.add("sel"); }
      function hide() { menu.classList.add("hidden"); file.classList.remove("sel"); }
      if (!c.isDo) {
        var cu = c.cursor(80, 85);
        c.loop(function () { hide(); cu.jump(80, 85); }, [
          [0, function () { cu.to(file); }],
          [850, function () { m.press("r"); c.pop("みぎ カチッ", file); }],
          [250, show]
        ], 1900);
        return;
      }
      m.light("r");
      file.classList.add("ls-target");
      c.target = file;
      c.onRight(file, function () {
        if (cur.ok) return;
        show();
        c.done();
      }, function () {
        if (cur.ok) return;
        file.classList.add("sel");
        c.pop("👉", file, "ls-pop-hint");
        m.light("r");
      });
    },

    /* キーボードの だいじな キー（Enter・スペース・バックスペース・半角/全角） */
    keys: function (c, p) {
      var key = p.key;
      var box = el("div", "ls-keys", null, c.stage);
      var ed = el("div", "ls-editor", null, box);
      var ime = el("span", "ls-ime", "あ", ed);
      var lines = el("div", "ls-lines", null, ed);
      var kb = c.keyboard(box);
      var START = { Enter: ["ねこ"], Space: ["ねこ"], BS: ["ねこX"], Zen: ["ねこ"] }[key];
      var state;
      function render() {
        lines.innerHTML = "";
        state.forEach(function (t, i) {
          var ln = el("div", "ls-line", null, lines);
          var parts = t.split("␣");
          parts.forEach(function (s, j) {
            if (j) el("span", "ls-space", "␣", ln);
            el("span", null, s, ln);
          });
          if (i === state.length - 1) el("span", "ls-caret", "", ln);
        });
      }
      function reset() { state = START.slice(); ime.textContent = "あ"; render(); }
      function effect() {
        if (key === "Enter") state.push("");
        else if (key === "Space") state[state.length - 1] += "␣";
        else if (key === "BS") state[state.length - 1] = state[state.length - 1].slice(0, -1);
        else if (key === "Zen") ime.textContent = ime.textContent === "あ" ? "A" : "あ";
        render();
        ed.classList.remove("ls-flash"); void ed.offsetWidth; ed.classList.add("ls-flash");
      }
      /* そのあとに 字を うつ ところまで 見せる（スペースの「あける」、Enter の「つぎの ぎょう」が わかるように） */
      function typeMore() {
        if (key === "Enter") { state[state.length - 1] = "いぬ"; render(); }
        else if (key === "Space") { state[state.length - 1] += "いぬ"; render(); }
        else if (key === "Zen") { state[state.length - 1] += ime.textContent === "A" ? "cat" : "いぬ"; render(); }
      }
      kb.light([key]);
      reset();
      if (!c.isDo) {
        c.loop(reset, [
          [700, function () { kb.press([key]); Sound.select(); effect(); }],
          [700, typeMore],
          key === "Zen" ? [900, function () { kb.press([key]); Sound.select(); effect(); }] : [0, function () {}],
          key === "Zen" ? [500, typeMore] : [0, function () {}]
        ], 1500);
        return;
      }
      var target = kb.key(key);
      target.classList.add("ls-target");
      c.target = target;
      function ok() {
        if (cur.ok) return;
        kb.press([key]);
        effect();
        c.done();
      }
      target.addEventListener("pointerdown", function (e) { e.preventDefault(); ok(); });
      if (key === "Enter") kb.key("Enter2").addEventListener("pointerdown", function (e) { e.preventDefault(); ok(); });
      var MAP = { Enter: "Enter", " ": "Space", Spacebar: "Space", Backspace: "BS" };
      c.onKey(function (e) {
        var id = MAP[e.key];
        if (!id || e.ctrlKey || e.altKey || e.metaKey) return;
        e.preventDefault();
        if (cur.ok) return;
        if (id === key) ok();
        else { kb.press([id]); c.miss(target); }
      });
    },

    /* ファイル（かみ）が フォルダ（はこ）に はいる */
    folderIn: function (c) {
      c.monitor();
      var folder = c.folder("", 72, 45);
      var files = [c.file("", 20, 22), c.file("", 30, 48), c.file("", 20, 74)];
      var homes = [[20, 22], [30, 48], [20, 74]];
      var steps = [];
      files.forEach(function (f, i) {
        steps.push([i ? 700 : 300, function () {
          f.style.transitionDuration = "800ms";
          c.place(f, 72, 45);
        }]);
        steps.push([800, function () { f.classList.add("ls-gone"); folder.classList.add("ls-bounce"); c.after(300, function () { folder.classList.remove("ls-bounce"); }); }]);
      });
      c.loop(function () {
        files.forEach(function (f, i) { f.style.transitionDuration = "0ms"; f.classList.remove("ls-gone"); c.place(f, homes[i][0], homes[i][1]); });
      }, steps, 1600);
    },

    /* おなじ しるしの フォルダへ わける（ドラッグの れんしゅう） */
    sort: function (c) {
      c.monitor();
      var kinds = ["🖼️", "🎵", "📄"];
      var folders = kinds.map(function (k, i) { return c.folder(k, 22 + i * 28, 70); });
      var order = shuffleCopy([0, 1, 2]);
      var left = 3;
      order.forEach(function (k, i) {
        var f = c.file(kinds[k], 22 + i * 28, 25);
        f.dataset.multi = "1";
        f.classList.add("ls-target");
        c.draggable(f, function (x, y) {
          for (var j = 0; j < folders.length; j++) {
            if (c.over(x, y, folders[j])) {
              if (j === k) {
                f.dataset.locked = "1";
                f.classList.add("ls-gone");
                folders[j].classList.add("ls-bounce");
                Sound.select();
                c.after(300, function () { folders[j].classList.remove("ls-bounce"); });
                left--;
                if (left === 0) c.done();
                return true;
              }
              c.miss(folders[k]);
              return false;
            }
          }
          return false;
        });
      });
      c.target = function () { return c.layer.querySelector(".ls-file:not(.ls-gone)"); };
    },

    /* フォルダの なかに フォルダ */
    nest: function (c) {
      c.monitor();
      var big = c.folder("", 70, 45);
      big.classList.add("ls-big");
      var small = c.folder("", 25, 45);
      var win = el("div", "ls-win hidden", null, c.layer);
      var wt = el("div", "ls-win-title", null, win);
      el("span", null, "📂", wt);
      var wb = el("div", "ls-win-body", null, win);
      c.folder("", 30, 50, wb);
      c.file("", 62, 50, wb);
      c.loop(function () {
        win.classList.add("hidden");
        small.classList.remove("ls-gone");
        small.style.transitionDuration = "0ms";
        c.place(small, 25, 45);
        big.querySelector(".ls-icon-pic").textContent = "📁";
      }, [
        [300, function () { small.style.transitionDuration = "900ms"; c.place(small, 70, 45); }],
        [900, function () { small.classList.add("ls-gone"); big.classList.add("ls-bounce"); }],
        [700, function () { big.classList.remove("ls-bounce"); big.querySelector(".ls-icon-pic").textContent = "📂"; win.classList.remove("hidden"); }]
      ], 2000);
    },

    /* ほぞん しないで けすと きえる */
    nosave: function (c) { saveStory(c, false); },
    /* ほぞん してから けすと のこる */
    withsave: function (c) { saveStory(c, true); },

    /* 💾 を おす（Ctrl＋S でも） */
    saveBtn: function (c) {
      c.monitor();
      var app = memoApp(c);
      app.text.textContent = "ねこ🐱";
      var folder = c.folder("", 86, 40);
      var saved = c.file("📝", 86, 40);
      saved.classList.add("ls-gone");
      app.btns["💾"].classList.add("ls-target");
      c.target = app.btns["💾"];
      function ok() {
        if (cur.ok) return;
        app.btns["💾"].classList.add("down");
        saved.classList.remove("ls-gone");
        saved.classList.add("ls-appear");
        folder.classList.add("ls-bounce");
        c.done();
      }
      Object.keys(app.btns).forEach(function (k) {
        app.btns[k].addEventListener("click", function () { if (k === "💾") ok(); else c.miss(app.btns["💾"]); });
      });
      c.onKey(function (e) {
        if ((e.ctrlKey || e.metaKey) && (e.key === "s" || e.key === "S")) { e.preventDefault(); ok(); }
      });
    },

    /* コピー（ふえる）／きりとり（うつる） */
    copy: function (c, p) {
      var cut = p.mode === "cut";
      var box = el("div", "ls-copy", null, c.stage);
      c.layer = box;
      var slots = [0, 1, 2].map(function (i) {
        var s = el("div", "ls-slot", null, box);
        c.place(s, 20 + i * 30, 40);
        return s;
      });
      var clip = el("div", "ls-clip", "📋", box);
      c.place(clip, 50, 10);
      var clipItem = el("span", "ls-clip-item", "", clip);
      var bar = el("div", "ls-copy-keys", null, box);
      var bC = el("button", "ls-keybtn", null, bar);
      c.keycaps(["Ctrl", cut ? "X" : "C"], bC);
      var bV = el("button", "ls-keybtn", null, bar);
      c.keycaps(["Ctrl", "V"], bV);
      bC.type = bV.type = "button";
      var apple;
      function reset() {
        slots.forEach(function (s) { s.textContent = ""; s.classList.remove("filled", "cutout", "sel"); });
        slots[0].textContent = "🍎";
        slots[0].classList.add("filled", "sel");
        clipItem.textContent = "";
        clip.classList.remove("has");
      }
      function fly(from, to, then) {
        var a = el("div", "ls-flyer", "🍎", box);
        var p1 = c.posOf(from), p2 = c.posOf(to);
        a.style.transitionDuration = "0ms";
        c.place(a, p1.x, p1.y);
        void a.offsetWidth;
        a.style.transitionDuration = "600ms";
        c.place(a, p2.x, p2.y);
        c.after(620, function () { a.remove(); if (then) then(); });
      }
      function doCopy() {
        bC.classList.add("down"); c.after(200, function () { bC.classList.remove("down"); });
        Sound.select();
        if (cut) { slots[0].textContent = ""; slots[0].classList.remove("filled", "sel"); slots[0].classList.add("cutout"); }
        fly(slots[0], clip, function () { clipItem.textContent = "🍎"; clip.classList.add("has"); });
      }
      function doPaste(slot) {
        bV.classList.add("down"); c.after(200, function () { bV.classList.remove("down"); });
        Sound.select();
        fly(clip, slot, function () { slot.textContent = "🍎"; slot.classList.add("filled"); c.pop("✨", slot); });
      }
      reset();
      if (!c.isDo) {
        var list = [[700, doCopy], [1300, function () { doPaste(slots[1]); }]];
        if (!cut) list.push([1200, function () { doPaste(slots[2]); }]);
        c.loop(reset, list, 1800);
        return;
      }
      var phase = 0;
      bC.classList.add("ls-target");
      c.target = function () { return phase === 0 ? bC : bV; };
      function press(which) {
        if (cur.ok) return;
        if (which === "c" && phase === 0) { phase = 1; doCopy(); bC.classList.remove("ls-target"); bV.classList.add("ls-target"); return; }
        if (which === "v" && phase === 1) { phase = 2; doPaste(slots[1]); c.after(650, function () { c.done(); }); return; }
        c.miss(phase === 0 ? bC : bV);
      }
      bC.addEventListener("click", function () { press("c"); });
      bV.addEventListener("click", function () { press("v"); });
      c.onKey(function (e) {
        if (!(e.ctrlKey || e.metaKey)) return;
        var k = (e.key || "").toLowerCase();
        if (k === "c" || k === "v" || k === "x") { e.preventDefault(); press(k === "x" ? "c" : k); }
      });
    },

    /* Excel：れつ・ぎょう・セル */
    grid: function (c, p) {
      var S = c.sheet();
      if (p.mark) { S.cell(p.mark).classList.add("ls-yellow"); S.select(null); return; }
      if (p.target) {
        var t = S.cell(p.target);
        c.target = t;
        /* しらせるのは 見出しだけ（どこかを 自分で さがす れんしゅう） */
        S.colHead(p.target.charAt(0)).classList.add("ls-target-head");
        S.rowHead(p.target.slice(1)).classList.add("ls-target-head");
        var tag = el("div", "ls-xl-goal", p.target, S.app);
        Object.keys(S.cells).forEach(function (ref) {
          S.cells[ref].addEventListener("click", function () {
            if (cur.ok) return;
            S.select(ref);
            if (ref === p.target) { t.classList.add("ls-yellow"); tag.classList.add("ok"); c.done(); }
            else c.miss(t);
          });
        });
        return;
      }
      var all = Object.keys(S.cells);
      function clear() { all.forEach(function (r) { S.cells[r].classList.remove("ls-band", "ls-yellow"); }); S.select(null); }
      function band(refs, head) {
        all.forEach(function (r) { S.cells[r].classList.remove("ls-band"); });
        document.querySelectorAll(".ls-xl-head.on").forEach(function (h) { h.classList.remove("on"); });
        refs.forEach(function (r) { S.cells[r].classList.add("ls-band"); });
        head.classList.add("on");
      }
      function colRefs(L) { return all.filter(function (r) { return r.charAt(0) === L; }); }
      function rowRefs(n) { return all.filter(function (r) { return r.slice(1) === String(n); }); }
      var list = [];
      if (p.show === "col") ["A", "B", "C"].forEach(function (L, i) { list.push([i ? 900 : 300, function () { band(colRefs(L), S.colHead(L)); }]); });
      else if (p.show === "row") [1, 2, 3].forEach(function (n, i) { list.push([i ? 900 : 300, function () { band(rowRefs(n), S.rowHead(n)); }]); });
      else {
        var ref = p.cell || "B3";
        list = [
          [300, function () { band(colRefs(ref.charAt(0)), S.colHead(ref.charAt(0))); }],
          [900, function () { band(colRefs(ref.charAt(0)).concat(rowRefs(ref.slice(1))), S.rowHead(ref.slice(1))); S.colHead(ref.charAt(0)).classList.add("on"); }],
          [900, function () { all.forEach(function (r) { S.cells[r].classList.remove("ls-band"); }); S.select(ref); S.cell(ref).classList.add("ls-yellow"); c.pop(ref, S.cell(ref)); }]
        ];
      }
      c.loop(clear, list, 1600);
    },

    /* Excel：すうじを いれる */
    typing: function (c, p) {
      var S = c.sheet();
      S.set("B1", "てん");
      if (!c.isDo) {
        var digits = ["1", "0", "0"];
        var list = [];
        digits.forEach(function (d, i) {
          list.push([i ? 350 : 600, function () {
            var v = digits.slice(0, i + 1).join("");
            S.cell("B2").textContent = v; S.cell("B2").classList.add("editing"); S.fx.textContent = v; Sound.select();
          }]);
        });
        list.push([700, function () {
          S.cell("B2").classList.remove("editing"); S.set("B2", 100); S.select("B3"); S.fx.textContent = ""; c.pop("↵", S.cell("B2"));
        }]);
        c.loop(function () { S.set("B2", ""); S.cell("B2").classList.remove("editing"); S.select("B2"); S.fx.textContent = ""; }, list, 1600);
        return;
      }
      var want = String(p.value || "100");
      S.select("B2");
      var goal = el("div", "ls-xl-goal", null, S.app);
      c.keycaps(want.split("").concat(["↵"]), goal);
      var input = el("input", "ls-xl-input", null, S.cell("B2"));
      input.type = "text";
      input.inputMode = "numeric";
      input.autocomplete = "off";
      input.setAttribute("aria-label", "B2");
      c.target = S.cell("B2");
      c.after(80, function () { try { input.focus(); } catch (e) {} });
      S.cell("B2").addEventListener("click", function () { input.focus(); });
      input.addEventListener("input", function () { S.fx.textContent = input.value; });
      /* ゆびの人のために、↵ の ボタンも おせるように */
      var go = el("button", "ls-keybtn ls-xl-enter", null, S.app);
      go.type = "button";
      c.keycaps(["Enter ↵"], go);
      function submit() {
        if (cur.ok) return;
        /* 全角の すうじ（１００）でも OK にする（はじめての人が よく なる） */
        var v = input.value.replace(/[０-９]/g, function (d) { return String.fromCharCode(d.charCodeAt(0) - 0xFEE0); }).trim();
        if (v === want) {
          input.remove();
          S.set("B2", +v);
          S.select("B3");
          S.fx.textContent = "";
          goal.classList.add("ok");
          c.done();
        } else {
          input.value = "";
          S.fx.textContent = "";
          c.miss(S.cell("B2"));
          input.focus();
        }
      }
      input.addEventListener("keydown", function (e) {
        if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); submit(); }
      });
      go.addEventListener("click", submit);
    },

    /* すうじは みぎ、もじは ひだり */
    align: function (c) {
      var S = c.sheet();
      S.set("A1", "ねこ"); S.set("B1", 100);
      S.set("A2", "いぬ"); S.set("B2", 25);
      var aL = el("div", "ls-arrow-l", "⬅", c.layer), aR = el("div", "ls-arrow-r", "➡", c.layer);
      c.loop(function () {
        aL.classList.remove("on"); aR.classList.remove("on");
        S.range("A1", "A2").concat(S.range("B1", "B2")).forEach(function (e) { e.classList.remove("ls-band"); });
      }, [
        [300, function () { var p1 = c.posOf(S.cell("A1")); c.place(aL, p1.x, p1.y + 14); aL.classList.add("on"); S.range("A1", "A2").forEach(function (e) { e.classList.add("ls-band"); }); }],
        [1200, function () { var p2 = c.posOf(S.cell("B1")); c.place(aR, p2.x, p2.y + 14); aR.classList.add("on"); S.range("B1", "B2").forEach(function (e) { e.classList.add("ls-band"); }); }]
      ], 1800);
    },

    /* けいさんしき（＝A1＋B1） */
    formula: function (c, p) {
      var S = c.sheet();
      function refsOn(on) { S.cell("A1").classList.toggle("ref-a", on); S.cell("B1").classList.toggle("ref-b", on); }
      function fxShow(text) {
        S.fx.innerHTML = "";
        text.split(/(A1|B1)/).forEach(function (part) {
          if (!part) return;
          el("span", part === "A1" ? "ref-a-t" : part === "B1" ? "ref-b-t" : null, part, S.fx);
        });
      }
      if (p.change) {
        c.loop(function () { S.set("A1", 3); S.set("B1", 5); S.set("C1", 8); S.select("C1"); fxShow("=A1+B1"); refsOn(false); }, [
          [700, function () { S.select("A1"); S.fx.textContent = "3"; }],
          [700, function () { S.set("A1", 10); S.fx.textContent = "10"; S.cell("A1").classList.add("ls-flash"); Sound.select(); }],
          [600, function () { S.cell("A1").classList.remove("ls-flash"); refsOn(true); }],
          [500, function () { S.set("C1", 15); S.select("C1"); fxShow("=A1+B1"); c.pop("✨", S.cell("C1")); Sound.heal(); }],
          [900, function () { refsOn(false); }]
        ], 1600);
        return;
      }
      var steps = ["=", "=A1", "=A1+", "=A1+B1"];
      var list = steps.map(function (t, i) {
        return [i ? 550 : 600, function () {
          fxShow(t); S.cell("C1").innerHTML = ""; el("span", "ls-xl-edit", t, S.cell("C1"));
          if (t.indexOf("A1") >= 0) S.cell("A1").classList.add("ref-a");
          if (t.indexOf("B1") >= 0) S.cell("B1").classList.add("ref-b");
          Sound.select();
        }];
      });
      list.push([800, function () { S.set("C1", 8); refsOn(false); c.pop("8", S.cell("C1")); Sound.heal(); }]);
      c.loop(function () { S.set("A1", 3); S.set("B1", 5); S.set("C1", ""); S.select("C1"); S.fx.textContent = ""; refsOn(false); }, list, 1700);
    },

    /* じぶんで しきを つくる */
    formulaBuild: function (c) {
      var S = c.sheet();
      S.set("A1", 3); S.set("B1", 5); S.select("C1");
      var pad = el("div", "ls-xl-pad", null, S.app);
      var btn = {};
      [["=", "＝"], ["+", "＋"], ["enter", "Enter ↵"]].forEach(function (b) {
        var x = el("button", "ls-keybtn", null, pad);
        x.type = "button";
        c.keycaps([b[1]], x);
        btn[b[0]] = x;
      });
      var seq = ["=", "A1", "+", "B1", "enter"];
      var pos = 0, typed = "";
      function elFor(k) { return k === "A1" || k === "B1" ? S.cell(k) : btn[k]; }
      function mark() {
        c.layer.querySelectorAll(".ls-target").forEach(function (e) { e.classList.remove("ls-target"); });
        if (pos < seq.length) elFor(seq[pos]).classList.add("ls-target");
      }
      c.target = function () { return elFor(seq[pos]); };
      mark();
      function press(k) {
        if (cur.ok) return;
        if (k !== seq[pos]) { c.miss(elFor(seq[pos])); return; }
        Sound.select();
        pos++;
        if (k === "enter") {
          S.set("C1", 8);
          S.cell("A1").classList.remove("ref-a"); S.cell("B1").classList.remove("ref-b");
          c.pop("8", S.cell("C1"));
          mark();
          c.done();
          return;
        }
        typed += k;
        if (k === "A1") S.cell("A1").classList.add("ref-a");
        if (k === "B1") S.cell("B1").classList.add("ref-b");
        S.fx.textContent = typed;
        S.cell("C1").innerHTML = "";
        el("span", "ls-xl-edit", typed, S.cell("C1"));
        mark();
      }
      btn["="].addEventListener("click", function () { press("="); });
      btn["+"].addEventListener("click", function () { press("+"); });
      btn.enter.addEventListener("click", function () { press("enter"); });
      S.cell("A1").addEventListener("click", function () { press("A1"); });
      S.cell("B1").addEventListener("click", function () { press("B1"); });
      ["C1", "A2", "B2", "C2"].forEach(function (r) { S.cell(r).addEventListener("click", function () { if (!cur.ok) c.miss(elFor(seq[pos])); }); });
      c.onKey(function (e) {
        if (e.ctrlKey || e.altKey || e.metaKey) return;
        if (e.key === "=" || e.key === "+") { e.preventDefault(); press(e.key); }
        else if (e.key === "Enter") { e.preventDefault(); press("enter"); }
      });
    },

    /* さんすうの きごう ➡ Excel の きごう */
    ops: function (c) {
      SCENES.pic(c, { rows: [
        ["＋", "➡", { keys: ["+"] }],
        ["−", "➡", { keys: ["-"] }],
        ["×", "➡", { keys: ["*"] }],
        ["÷", "➡", { keys: ["/"] }]
      ] });
    },

    /* クイズ：C1 の こたえは？（＝A1＊B1） */
    formulaQuiz: function (c) {
      var S = c.sheet();
      S.set("A1", 2); S.set("B1", 4); S.set("C1", "?");
      S.select("C1");
      S.fx.textContent = "=A1*B1";
      S.cell("A1").classList.add("ref-a"); S.cell("B1").classList.add("ref-b");
    },

    /* Σ（オートSUM）で ごうけい */
    sum: function (c) {
      var S = c.sheet();
      var sigma = el("button", "ls-xl-sigma", null, S.ribbon);
      sigma.type = "button";
      el("span", "ls-xl-sigma-pic", "Σ", sigma);
      el("span", "ls-xl-sigma-label", "SUM", sigma);
      S.set("B1", "てん");
      S.set("B2", 10); S.set("B3", 20); S.set("B4", 30);
      function reset() { S.set("B5", ""); S.select("B5"); S.fx.textContent = ""; S.range("B2", "B4").forEach(function (e) { e.classList.remove("ls-ants"); }); sigma.classList.remove("down"); }
      function pressSigma() {
        sigma.classList.add("down");
        S.range("B2", "B4").forEach(function (e) { e.classList.add("ls-ants"); });
        S.cell("B5").innerHTML = "";
        el("span", "ls-xl-edit", "=SUM(B2:B4)", S.cell("B5"));
        S.fx.textContent = "=SUM(B2:B4)";
      }
      function enter() {
        S.range("B2", "B4").forEach(function (e) { e.classList.remove("ls-ants"); });
        S.set("B5", 60);
        S.select("B6");
        c.pop("60", S.cell("B5"));
      }
      reset();
      if (!c.isDo) {
        var cu = c.cursor(85, 85);
        c.loop(function () { reset(); cu.jump(85, 85); }, [
          [0, function () { cu.to(sigma); }],
          [800, function () { Sound.select(); pressSigma(); }],
          [1200, function () { Sound.select(); c.pop("↵", S.cell("B5")); }],
          [300, function () { enter(); Sound.heal(); }]
        ], 1600);
        return;
      }
      var phase = 0;
      var go = el("button", "ls-keybtn ls-xl-enter", null, S.app);
      go.type = "button";
      c.keycaps(["Enter ↵"], go);
      sigma.classList.add("ls-target");
      c.target = function () { return phase === 0 ? sigma : go; };
      function press(k) {
        if (cur.ok) return;
        if (k === "sigma" && phase === 0) { phase = 1; Sound.select(); pressSigma(); sigma.classList.remove("ls-target"); go.classList.add("ls-target"); return; }
        if (k === "enter" && phase === 1) { enter(); go.classList.remove("ls-target"); c.done(); return; }
        c.miss(phase === 0 ? sigma : go);
      }
      sigma.addEventListener("click", function () { press("sigma"); });
      go.addEventListener("click", function () { press("enter"); });
      c.onKey(function (e) {
        if (e.key === "Enter" && !e.ctrlKey && !e.altKey) { e.preventDefault(); press("enter"); }
        /* ほんものの Excel と おなじ Alt＋Shift＋＝ でも Σ になる */
        if (e.altKey && e.shiftKey && (e.key === "=" || e.key === "+" || e.code === "Minus")) { e.preventDefault(); press("sigma"); }
      });
    },

    /* クイズ：ごうけいは？ */
    sumQuiz: function (c) {
      var S = c.sheet();
      S.set("B1", "てん");
      S.set("B2", 10); S.set("B3", 20); S.set("B4", 30);
      S.range("B2", "B4").forEach(function (e) { e.classList.add("ls-ants"); });
      S.set("B5", "?");
      S.select("B5");
      S.fx.textContent = "=SUM(B2:B4)";
    }
  };

  function shuffleCopy(a) {
    var b = a.slice();
    for (var i = b.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = b[i]; b[i] = b[j]; b[j] = t; }
    return b;
  }

  /* メモ帳の まどうぃんどう（💾 🖨️ ✂️ の ボタンつき） */
  function memoApp(c) {
    var win = el("div", "ls-win ls-memo", null, c.layer);
    var wt = el("div", "ls-win-title", null, win);
    el("span", null, "📝", wt);
    el("span", "ls-win-x", "✕", wt);
    var tools = el("div", "ls-memo-tools", null, win);
    var btns = {};
    ["💾", "🖨️", "✂️"].forEach(function (k) {
      var b = el("button", "ls-memo-btn", k, tools);
      b.type = "button";
      btns[k] = b;
    });
    var text = el("div", "ls-memo-text", "", win);
    return { win: win, text: text, btns: btns, close: wt.lastChild };
  }

  /* ほぞんの おはなし（saved=false：きえる／true：のこる） */
  function saveStory(c, saved) {
    var scr = c.monitor();
    var app = memoApp(c);
    var folder = c.folder("", 86, 40);
    var file = c.file("📝", 86, 40);
    var black = el("div", "ls-black", null, scr);
    var face = el("div", "ls-face", "", c.stage);
    var power = el("div", "ls-power", "⏻", c.stage);
    function reset() {
      app.win.classList.remove("hidden");
      app.text.textContent = "";
      file.classList.add("ls-gone");
      file.classList.remove("ls-appear");
      black.classList.remove("on");
      face.textContent = "";
      face.classList.remove("on");
      app.btns["💾"].classList.remove("down");
      power.classList.remove("down");
    }
    var list = [
      [400, function () { app.text.textContent = "ね"; }],
      [300, function () { app.text.textContent = "ねこ"; }],
      [300, function () { app.text.textContent = "ねこ🐱"; Sound.select(); }]
    ];
    if (saved) {
      list.push([700, function () { app.btns["💾"].classList.add("down"); Sound.select(); c.pop("💾", app.btns["💾"]); }]);
      list.push([400, function () { file.classList.remove("ls-gone"); file.classList.add("ls-appear"); folder.classList.add("ls-bounce"); }]);
      list.push([300, function () { folder.classList.remove("ls-bounce"); }]);
    }
    list.push([900, function () { power.classList.add("down"); Sound.select(); }]);
    list.push([300, function () { black.classList.add("on"); }]);
    list.push([1000, function () { black.classList.remove("on"); power.classList.remove("down"); app.text.textContent = ""; app.win.classList.add("hidden"); }]);
    if (saved) {
      list.push([600, function () { c.pop("👆👆", file); file.classList.add("sel"); }]);
      list.push([500, function () { file.classList.remove("sel"); app.win.classList.remove("hidden"); app.text.textContent = "ねこ🐱"; }]);
      list.push([300, function () { face.textContent = "😊"; face.classList.add("on"); Sound.heal(); }]);
    } else {
      list.push([600, function () { app.win.classList.remove("hidden"); app.text.textContent = ""; }]);
      list.push([500, function () { face.textContent = "😱"; face.classList.add("on"); Sound.soft(); }]);
    }
    c.loop(reset, list, 1900);
  }

  /* =========================================================
   * プレイヤー（1ステップずつ すすめる）
   * ======================================================= */
  function clearStep() {
    if (!cur) return;
    cur.timers.forEach(clearTimeout);
    cur.timers = [];
    cur.keys.forEach(function (h) { document.removeEventListener("keydown", h, true); });
    cur.keys = [];
    cur.token++;
  }
  function nudgeNext() {
    var nb = document.getElementById("lesson-next");
    if (nb && !nb.disabled) nb.classList.add("ls-pulse");
  }
  function stepDone() {
    if (!cur || cur.ok) return;
    cur.ok = true;
    Sound.correct();
    renderBand("ok");
    var stage = document.getElementById("lesson-stage");
    stage.classList.add("ls-done");
    var ok = el("div", "ls-ok", "⭕", stage);
    ok.setAttribute("aria-label", "できた");
    if (typeof Juice !== "undefined") Juice.sparkle(stage, { n: 14 });
    stage.querySelectorAll(".ls-ghost").forEach(function (g) { g.remove(); });
    var nb = document.getElementById("lesson-next");
    nb.disabled = false;
    nb.classList.add("ls-pulse");
    try { nb.focus({ preventScroll: true }); } catch (e) {}
  }

  function renderDots() {
    var box = document.getElementById("lesson-dots");
    box.innerHTML = "";
    cur.chap.steps.forEach(function (s, i) {
      var d = el("span", "ls-dot ls-dot-" + s.kind + (i < cur.idx ? " past" : i === cur.idx ? " now" : ""), null, box);
      d.title = String(i + 1);
    });
  }

  var KIND_ICON = { see: "👀", "do": "✋", quiz: "❓" };
  /* ぶたいの上の帯（2だん）：上の だん ＝ この しょうで できるように なること（chap.goal）、
   * 下の だん ＝ いま なにを する ときか。じゅんばんに 知らせる：
   *   あんない（ぶたいは くらく ぼかす）「まずは おてほんです。」→ はじめる を おす
   *   → おてほん「みて わかったら ▶ を クリック」→ ▶
   *   → あんない「つぎは じっせんです。やってみてください。」→ はじめる を おす → じっせん
   * phase: "gate"（あんない）／"run"（うごいている）／"ok"（できた）／"clear" */
  function stepIntro(step) {
    var steps = cur.chap.steps, before = steps.slice(0, cur.idx);
    var seen = function (k) { return before.some(function (s) { return s.kind === k; }); };
    if (step.intro) return step.intro;
    if (step.kind === "see") {
      if (step.scene === "pic") return "まとめです。たしかめましょう。";
      return seen("see") ? "つぎの おてほんです。" : "まずは おてほんです。";
    }
    if (step.kind === "do") return "つぎは じっせんです。やってみてください。";
    return seen("quiz") ? "もう1もん クイズです。" : "さいごに クイズです。こたえを えらんでください。";
  }
  var BAND_RUN = {
    see:  ["👀", "おてほん", "みて わかったら ▶ を クリック"],
    "do": ["✋", "きみの ばん！", "やってみよう"],
    quiz: ["❓", "クイズ", "こたえを えらんでね"],
    ok:   ["⭕", "できた！", "▶ で つぎへ"],
    clear: ["🎉", "クリア！", ""]
  };
  var GATE_ICON = { see: "👀", "do": "✋", quiz: "❓" };
  function renderBand(phase) {
    var bar = document.getElementById("lesson-mode");
    var step = cur ? cur.chap.steps[cur.idx] : null;
    var kind = phase === "gate" || phase === "run" ? step.kind : phase;
    bar.className = "lesson-mode ls-mode-" + kind;
    document.getElementById("lesson-info").className = "lesson-info ls-info-" + kind;
    bar.innerHTML = "";
    var m = phase === "gate" ? [GATE_ICON[kind], stepIntro(step), ""] : BAND_RUN[kind];
    el("span", "ls-mode-icon", m[0], bar);
    el("span", "ls-mode-main", m[1], bar);
    if (m[2]) el("span", "ls-mode-sub", m[2], bar);
  }
  /* あんないの カード（画面ぜんたいを くらく して、まんなかに出す）：
   *   めあて（この しょうで できるように なること）→ いま する こと（まずは おてほんです。など）
   *   → この ステップで おぼえること → 「はじめる」ボタン。カードの外を おしても はじまる */
  var GATE_BTN = { see: "▶ はじめる", "do": "✋ やってみる", quiz: "❓ こたえる" };
  function showGate(step) {
    var g = document.getElementById("lesson-gate");
    g.className = "lesson-gate ls-gate-" + step.kind;
    g.innerHTML = "";
    var card = el("div", "ls-gate-card", null, g);
    card.setAttribute("role", "dialog");
    el("div", "ls-gate-icon", GATE_ICON[step.kind], card);
    if (cur.chap.goal) el("div", "ls-gate-goal", cur.chap.goal, card);
    el("div", "ls-gate-intro", stepIntro(step), card);
    el("div", "ls-gate-topic", String(step.cap).replace(new RegExp("^" + KIND_ICON[step.kind] + "\\s*"), ""), card);
    var btn = el("button", "btn ls-gate-btn", GATE_BTN[step.kind], card);
    btn.type = "button";
    g.onclick = function () { openGate(); };
    try { btn.focus({ preventScroll: true }); } catch (e) {}
  }
  function hideGate() {
    var g = document.getElementById("lesson-gate");
    if (g) { g.classList.add("hidden"); g.innerHTML = ""; }
  }
  /* 「はじめる」：くらく していた ぶたいを もどし、まっていた うごきを はじめる */
  function openGate() {
    if (!cur || !cur.gated) return;
    var step = cur.chap.steps[cur.idx];
    cur.gated = false;
    hideGate();
    document.getElementById("lesson-choices").classList.remove("is-gated");
    renderBand("run");
    if (step.kind === "do") Sound.heal(); else Sound.select();
    var list = cur.pending;
    cur.pending = [];
    list.forEach(function (p) { cur.ctx.after(p[0], p[1]); });
    if (step.kind === "do" && document.activeElement && document.activeElement.blur) document.activeElement.blur();
    if (voiceOn()) sayStep(step);
  }
  function renderStep() {
    clearStep();
    var step = cur.chap.steps[cur.idx];
    cur.ok = step.kind === "see";
    var stage = document.getElementById("lesson-stage");
    stage.innerHTML = "";
    stage.className = "lesson-stage ls-kind-" + step.kind;
    cur.gated = true;
    cur.pending = [];
    renderDots();
    renderBand("gate");
    var cap = document.getElementById("lesson-cap");
    cap.className = "lesson-cap ls-cap-" + step.kind;
    cap.innerHTML = "";
    /* ひとことの 先頭に しるし（👀✋❓）と 同じ 絵文字が あれば 1つに する */
    el("span", "ls-cap-text", String(step.cap).replace(new RegExp("^" + KIND_ICON[step.kind] + "\\s*"), ""), cap);
    var choices = document.getElementById("lesson-choices");
    choices.innerHTML = "";
    choices.classList.add("hidden");
    var prev = document.getElementById("lesson-prev");
    var next = document.getElementById("lesson-next");
    prev.disabled = cur.idx === 0;
    next.disabled = !cur.ok;
    next.classList.remove("ls-pulse");
    next.textContent = cur.idx === cur.chap.steps.length - 1 ? "🏁" : "▶";
    /* ✋ やってみる では、まえの ボタンに のこった フォーカスで キーが 横取りされないように */
    if (step.kind === "do" && document.activeElement && document.activeElement.blur) document.activeElement.blur();

    var c = makeCtx(stage, step);
    cur.ctx = c;
    var scene = SCENES[step.scene] || SCENES.pic;
    scene(c, step);
    if (step.kind === "quiz") { renderChoices(c, step, choices); choices.classList.add("is-gated"); }
    showGate(step);
    if (step.kind === "do") {
      /* しばらく できなかったら、👆 が おてほんを 見せる（くりかえし） */
      var idle = function () { if (!cur.ok) { c.hint(); c.after(7000, idle); } };
      c.after(6000, idle);
    }
    if (voiceOn()) speak((cur.chap.goal || "") + " " + stepIntro(step));
  }

  function renderChoices(c, step, box) {
    box.classList.remove("hidden");
    step.choices.forEach(function (ch, i) {
      var b = el("button", "ls-choice", null, box);
      b.type = "button";
      if (ch.keys) c.keycaps(ch.keys, b, "big");
      else if (ch.text != null) el("span", "ls-choice-text" + (String(ch.text).length > 6 ? " long" : ""), ch.text, b);
      else el("span", "ls-choice-pic", ch.pic, b);
      if (ch.sub) el("span", "ls-choice-sub", ch.sub, b);
      b.onclick = function () {
        if (cur.ok) return;
        if (i === step.a) {
          b.classList.add("right");
          box.querySelectorAll(".ls-choice").forEach(function (x) { if (x !== b) x.classList.add("dim"); });
          stepDone();
        } else {
          b.classList.add("wrong");
          b.disabled = true;
          Sound.soft();
          var x = el("span", "ls-choice-x", "✖", b);
          x.setAttribute("aria-hidden", "true");
        }
      };
    });
  }

  function go(delta) {
    if (!cur) return;
    /* あんないの ときの ▶ は「はじめる」と おなじ */
    if (delta > 0 && cur.gated) { openGate(); return; }
    stopSpeak();
    if (delta > 0 && !cur.ok) return;
    var n = cur.idx + delta;
    if (n < 0) return;
    if (n >= cur.chap.steps.length) { finish(); return; }
    cur.idx = n;
    renderStep();
  }

  /* ---------- クリア ---------- */
  function finish() {
    clearStep();
    hideGate();
    var chap = cur.chap, sub = cur.sub;
    save.lessons = save.lessons || {};
    var rec = save.lessons[chap.id];
    var first = !(rec && rec.done);
    save.lessons[chap.id] = { done: 1, at: (rec && rec.at) || Date.now(), clears: ((rec && rec.clears) || 0) + 1 };
    var levelBefore = levelInfo(save.xp).level;
    if (first) {
      save.xp += LESSON_XP;
      if (typeof addJobXp === "function") addJobXp(LESSON_XP);
      save.medals = (save.medals || 0) + LESSON_MEDALS;
    }
    persist();
    if (typeof syncNow === "function") syncNow();

    var stage = document.getElementById("lesson-stage");
    stage.innerHTML = "";
    stage.className = "lesson-stage ls-kind-clear";
    cur.cleared = true;      // クリアの 画面（✕・Esc は 確認なしで やめられる）
    renderBand("clear");
    document.getElementById("lesson-dots").querySelectorAll(".ls-dot").forEach(function (d) { d.classList.add("past"); d.classList.remove("now"); });
    var box = el("div", "ls-clear", null, stage);
    el("div", "ls-clear-stamp", chap.icon, box);
    el("div", "ls-clear-title", "クリア！", box);
    var stars = el("div", "ls-clear-icons", null, box);
    chap.steps.forEach(function (s) { el("span", null, s.kind === "quiz" ? "⭐" : s.kind === "do" ? "✋" : "👀", stars); });
    if (first) el("div", "ls-clear-xp", "＋" + LESSON_XP + " EXP　🪙＋" + LESSON_MEDALS, box);
    var cap = document.getElementById("lesson-cap");
    cap.className = "lesson-cap ls-cap-clear";
    cap.innerHTML = "";
    el("span", "ls-cap-text", "🎉 " + chap.name, cap);
    Sound.clear();
    if (typeof Juice !== "undefined") Juice.confetti(40);
    var levelAfter = levelInfo(save.xp).level;
    if (levelAfter > levelBefore && typeof Juice !== "undefined") {
      setTimeout(function () { Sound.levelup(); Juice.banner("⬆️", "レベルアップ！", "Lv " + levelAfter + " に なった！", "levelup", "levelup"); }, 900);
    }
    if (voiceOn()) speak("クリア！ よく できました。");

    /* つぎの 行き先（ボタン） */
    var choices = document.getElementById("lesson-choices");
    choices.innerHTML = "";
    choices.classList.remove("hidden");
    var idx = sub.chapters.indexOf(chap);
    var nextChap = sub.chapters[idx + 1];
    function btn(label, fn, main) {
      var b = el("button", "btn ls-after" + (main ? " ls-after-main" : ""), label, choices);
      b.type = "button";
      b.onclick = function () { Sound.select(); fn(); };
      return b;
    }
    var mainBtn;
    if (nextChap) mainBtn = btn("▶ " + nextChap.icon + " " + nextChap.name, function () { start(sub.key, nextChap.id); }, true);
    else if (chap.next) mainBtn = btn(chap.next.label, function () { goNext(chap.next); }, true);
    btn("🔁 もういちど", function () { start(sub.key, chap.id); });
    btn("📜 " + sub.label, function () { openList(sub.key); });
    document.getElementById("lesson-prev").disabled = true;
    document.getElementById("lesson-next").disabled = true;
    document.getElementById("lesson-next").classList.remove("ls-pulse");
    if (mainBtn) try { mainBtn.focus({ preventScroll: true }); } catch (e) {}
    cur = null;
  }
  /* さいごの しょうの あと：ほかの へや か、ほんばんの 対策項目へ */
  function goNext(next) {
    if (next.lesson) { openList(next.lesson); return; }
    if (next.course) {
      save.course = next.course;
      persist();
      if (typeof syncNow === "function") syncNow();
      if (next.subject) openQuestList(next.subject); else openMenu();
    }
  }

  /* ---------- しょうを はじめる ---------- */
  function start(subKey, chapId) {
    var sub = subjectDef(subKey);
    var chap = sub && sub.chapters.filter(function (c) { return c.id === chapId; })[0];
    if (!chap) return;
    if (cur) clearStep();
    cur = { sub: sub, chap: chap, idx: 0, ok: false, timers: [], keys: [], token: 1 };
    lastSub = sub.key;
    document.getElementById("lesson-title").textContent = chap.icon + " " + chap.name;
    renderVoiceBtn();
    show("screen-lesson");
    renderStep();
  }
  /* ✕・Esc：しょうの とちゅう（2つめの ステップ以降で、まだ クリアして いない）なら、やめる 前に たしかめる。
   * さいしょの ステップと クリアの 画面は、そのまま やめる */
  function askQuit() {
    if (cur && cur.idx > 0 && !cur.cleared && typeof askConfirm === "function") {
      askConfirm("この しょうを とちゅうで やめますか？（つぎは さいしょから に なります）", "やめる", "つづける", quit);
      return;
    }
    quit();
  }
  function quit() {
    var key = cur ? cur.sub.key : lastSub;
    hideGate();
    clearStep();
    stopSpeak();
    cur = null;
    if (key) openList(key); else openMenu();
  }

  /* ---------- しょうの 一覧（クエスト一覧の画面を つかう） ---------- */
  function openList(subKey) {
    var sub = subjectDef(subKey);
    if (!sub) { openMenu(); return; }
    if (cur) { clearStep(); cur = null; }
    stopSpeak();
    $("#quests-title").textContent = sub.icon + " " + sub.label;
    $("#quests-title").dataset.subject = "";
    var box = $("#quest-list");
    box.innerHTML = "";
    var nextFound = false;
    sub.chapters.forEach(function (chap, i) {
      var open = unlocked(sub, i), done = isDone(chap);
      var isNext = open && !done && !nextFound;
      if (isNext) nextFound = true;
      var div = el("div", "quest-card window lesson-card" + (open ? "" : " locked") + (done ? " is-done" : "") + (isNext ? " is-next" : ""), null, box);
      el("div", "course-icon lesson-card-icon", open ? chap.icon : "🔒", div);
      var info = el("div", "quest-info", null, div);
      el("div", "quest-name", (i + 1) + ". " + chap.name, info);
      el("div", "quest-desc lesson-card-desc", open ? chap.desc : "⬆ " + sub.chapters[i - 1].icon + " ✅", info);
      var st = el("div", "quest-stars lesson-card-state", done ? "✅ クリア" : isNext ? "▶ つぎは ここ！" : "", info);
      if (!st.textContent) st.remove();
      /* ステップの かず（👀✋❓ の ならび）で、どんな しょうか 絵で わかるように */
      if (open) {
        var kinds = el("div", "lesson-card-kinds", null, info);
        chap.steps.forEach(function (s) { el("span", "ls-dot ls-dot-" + s.kind + (done ? " past" : ""), null, kinds); });
      }
      if (open) {
        div.tabIndex = 0;
        div.setAttribute("role", "button");
        div.onclick = function () { Sound.select(); start(sub.key, chap.id); };
      }
    });
    if (typeof enableCardKeys === "function") enableCardKeys();
    show("screen-quests");
    var focus = box.querySelector(".is-next") || box.querySelector(".lesson-card:not(.locked)");
    if (focus) try { focus.focus({ preventScroll: true }); } catch (e) {}
  }

  /* メニューの へやボタン（courses.js の menu の "lesson:<へやの key>"） */
  function menuButton(key) {
    var btn = $("#menu-lesson-" + key);
    var sub = subjectDef(key);
    if (!sub) return null;
    if (!btn) {
      btn = el("button", "btn menu-btn menu-subject menu-lesson");
      btn.id = "menu-lesson-" + key;
      el("span", "menu-icon", sub.icon, btn);
      el("span", "menu-lesson-label", sub.label, btn);
      el("span", "menu-record menu-lesson-prog", "", btn);
      btn.onclick = function () { Sound.select(); openList(key); };
    }
    var n = doneCount(sub), all = sub.chapters.length;
    btn.querySelector(".menu-lesson-prog").textContent = n >= all ? "✅" : n + " / " + all;
    return btn;
  }

  function init() {
    document.getElementById("lesson-prev").onclick = function () { Sound.select(); go(-1); };
    document.getElementById("lesson-next").onclick = function () { Sound.select(); go(1); };
    document.getElementById("lesson-quit").onclick = function () { Sound.select(); askQuit(); };
    document.getElementById("lesson-voice").onclick = function () {
      save.lessonVoice = !save.lessonVoice;
      persist();
      renderVoiceBtn();
      if (save.lessonVoice && cur) { if (cur.gated) speak((cur.chap.goal || "") + " " + stepIntro(cur.chap.steps[cur.idx])); else sayStep(cur.chap.steps[cur.idx]); }
      else stopSpeak();
    };
    /* ひとことを おすと、もういちど よむ */
    document.getElementById("lesson-cap").onclick = function () { if (cur) sayStep(cur.chap.steps[cur.idx]); };
    /* ← → で もどる・すすむ（Enter・スペースは「やってみる」で つかうので つかわない） */
    document.addEventListener("keydown", function (e) {
      if (!cur || !$("#screen-lesson").classList.contains("active")) return;
      var tag = (e.target && e.target.tagName) || "";
      if (tag === "INPUT") return;
      /* たしかめる 画面（やめますか？）が 出て いる 間と、それを いま Esc で とじた ときは、なにも しない */
      var cm = document.getElementById("confirm-modal");
      if ((cm && !cm.classList.contains("hidden")) || e.defaultPrevented) return;
      if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
      else if (e.key === "Escape") { e.preventDefault(); askQuit(); }
    });
    renderVoiceBtn();
  }

  return {
    subjects: subjects, subjectDef: subjectDef, isDone: isDone, doneCount: doneCount,
    openList: openList, start: start, menuButton: menuButton, init: init,
    hasContent: function (course) {
      return (course.lessons || []).some(function (s) { return s.chapters.length > 0; });
    },
    totalCount: function (course) {
      var n = 0, d = 0;
      (course.lessons || []).forEach(function (s) { n += s.chapters.length; d += doneCount(s); });
      return { done: d, all: n };
    }
  };
})();
