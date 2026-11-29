/* =========================================================
 * STUDY QUEST 問題の図（js/visuals.js）
 * 問題に vis があるとき、選択肢の上に「まえ → あと」の図を出す（Word の紙面・Excel の表）。
 * まず見た目で つかんで、あとから ことば（もとの問題文 qText）で ふりかえる、ための しくみ。
 *
 *  vis: { kind: "word" | "excel", before: <図>, after: <図>, page, pageBefore }
 *    before が無いときは after だけ（「この表示」）。
 *
 * ── Word の図：ブロックの配列 ──────────────────────────────
 *  段落   { t: "文字" } か { runs: [run, ...] }
 *         align: left|center|right|justify|distribute、first / left / right（字下げ・インデント。文字数。first がマイナスは ぶら下げ）、
 *         list: bullet|number、size: s|m|l|xl、spacing（行間の倍数）、spaceAfter（段落後の間隔。行数）、
 *         border、shade、change（変更のしるし：左の余白に たて線）、b / i / u / sel / color / hl（段落ぜんぶの文字に）
 *  run    { t, b, i, u: true|"double", ucolor, strike, color, hl, size, sel,
 *           sub, sup（下付き・上付き）, ruby: "よみ", boten（傍点）, enclose: "circle"|"square"（囲い文字）,
 *           dist: N（N 文字分の はばに 均等割り付け）, cursor（文字カーソル）, link（青い下線のリンク）,
 *           comment: "コメント"（右の余白に 吹き出し）, effect: "shadow"|"glow"|"outline"（文字の効果） }
 *         文字の中の "\t" はタブ、全角スペースは そのまま。page.marks のとき ¶ □ → を見せる
 *  表     { table: { rows: [[cell, ...], ...], style: "plain"|"banded", head: true（1行目を見出しに） } }
 *         cell は "文字" か { t, cs, rs（結合）, sel, fill, color, b, align }
 *  画像   { img: { label: "🏫", w: 6, h: 4（文字数）, wrap: "inline"|"square", crop: true（切り取りの わく） }, t: "回りこむ文字" }
 *  図形   { shapes: [{ type: "rect"|"circle", x, y, w, h（文字数）, color, sel, label }], h: 高さ }
 *  そのほか { caption: "図 1 …", align }、{ pagebreak: true }（改ページの しるし）、{ newpage: true }（ここから次の紙）、
 *          { dialog: {...} }、{ panel: {...} }、{ note: "図の下の説明" }
 *  ページ（vis.page / vis.pageBefore）{ orient: "portrait"|"landscape"（紙の形が たて長・横長になる）, cols: 2, colLine: true（段の境界線。既定は なし）, margin: "narrow", footer: "- 1 -"（各ページの下）,
 *          watermark: "社外秘", lineNumbers: true, marks: true（編集記号）, app: "Excel"（右上の名前。既定 "Word"、"" で出さない）,
 *          size: "A3"|"A4"|"B5"（用紙の大きさ）, footerFormat: "roman"（i, ii, iii…）, footerStart: 1, header: "上の余白の文字" }
 *          ページごとに変えるときは { newpage: true, orient, size } と書く
 *  段落の list: "bullet" のとき bullet: "◆" で記号を変えられる。list: "number" のとき start: 5 で開始番号を変えられる
 *
 * ── Excel の図 ───────────────────────────────────────────
 *  { cells: [[...], ...]（A1 から）, fx: "数式バー", name: "名前ボックス（省略で active）", active: "B5", sel: "B2:B4"（"A1,C3" で飛び飛び）,
 *    fmt: { "B2:B4": { b, i, u, fill, color, align, border, wrap（折り返して行が高くなる）, spill（右のセルへ はみ出す）,
 *                      clip（右に値があって 切れて見える）, bar: 0〜1（データバー）, copy（コピーの点線）, dropdown（セルの ▼）, note: true|"メモの文"（右上の赤い三角。文を書くと ふきだしも出す） } },
 *    ※ セル番地（active・sel・fmt など）は「上から何行目か」で数える。rowNums で行番号を飛ばしても、番地は 1,2,3… のまま。
 *      数式バーの左に 本当の番地を出したいときは name に書く。
 *    colw: [文字数, ...], rowNums: [1, 2, 4, 6]（行番号。飛びがあると フィルター中の青い番号）, filter: true（1行目に ▼）,
 *    merge: ["A1:D1"], freeze: 1（この行の下に 固定の線）, circles: ["B3"]（無効データの 赤い だ円）,
 *    tabs: ["Sheet1", "Sheet2"], tab: 0（えらんでいる見出し）, tabColors: { "0": "red" },
 *    chart: { type: "bar"|"line"|"combo", labels: [...], series: [{ name, data: [...], type: "bar"|"line", axis2: true, dash: true }],
 *             dataLabels: true, title: "…", only: true（グラフシート：表を出さない）, axis2Unit: "%"（第2軸の単位）, max / max2（目もりの最大）, legend: "top"|"right"|"bottom"（凡例の位置） },
 *    spark: { "F2": [3, 5, 2, 6] }（セルの中の小さな折れ線）,
 *    dialog: { title, text, icon: "×"|"!"|"?", buttons: ["再試行", "キャンセル"], list: [...] },
 *    panel: { title, items: ["東京", "大阪"], on: ["東京"] }（スライサー・作業ウィンドウ など、表の右に出す）,
 *    arrows: [{ from: "B2:B4", to: "B5" }]（青い点から矢印：参照元のトレース など）, ranges: [{ ref: "B2:B4", color: "blue" }]（範囲の わく）,
 *    note: "図の下の説明" }
 *
 * ── 画面の図（kind: "ui"）：「このボタンは どこ？」の問題で使う ───────────
 *  { app: "word"|"excel", title: "タイトルバーの文字（省略で アプリ名）",
 *    groups: [{ name: "グループ名", launcher: true（右下の ⇲）, items: [{ icon: "記号", label: "ボタン名", big: true, drop: true（▾）, hl: true（目立たせる） }] }],
 *    menu: { title, items: ["項目", "-"（区切り）, "~灰色の項目"], hl: [番号] }（右クリックメニュー など）,
 *    dialog: {...}, cells: [[...]]（下に小さな表）, note }
 *  ※ タブの名前は答えになるので、ふつうは描かない。
 * ========================================================= */
var Vis = (function () {
  function el(tag, cls, text, parent) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  var COLORS = { red: "#d62828", blue: "#1f5fbf", green: "#2a8a34", yellow: "#fff3a0", gray: "#d9d9d9", orange: "#f08c3a",
    lightblue: "#dbe8f7", lightred: "#f4a3a3", lightgreen: "#c6efce", darkblue: "#1f4e79", purple: "#7a3fb0" };
  function col(c) { return COLORS[c] || c; }

  /* ---------- 共通：ダイアログ・パネル・説明 ---------- */
  function dialog(d, parent) {
    var w = el("div", "vd", null, parent);
    var t = el("div", "vd-title", null, w);
    el("span", null, d.title || "", t);
    el("span", "vd-x", "✕", t);
    var b = el("div", "vd-body", null, w);
    if (d.icon) el("span", "vd-icon vd-icon-" + (d.icon === "×" ? "err" : d.icon === "!" ? "warn" : "q"), d.icon, b);
    var tx = el("div", "vd-text", null, b);
    if (d.text) el("div", null, d.text, tx);
    if (d.list) {
      var ul = el("div", "vd-list", null, tx);
      d.list.forEach(function (it, i) { el("div", "vd-li" + (i === (d.listSel || 0) ? " vd-li-sel" : ""), it, ul); });
    }
    if (d.buttons) {
      var bs = el("div", "vd-btns", null, w);
      d.buttons.forEach(function (x) { el("span", "vd-btn", x, bs); });
    }
    return w;
  }
  function sidePanel(p, parent) {
    var w = el("div", "vpn", null, parent);
    if (p.title) el("div", "vpn-title", p.title, w);
    (p.items || []).forEach(function (it) {
      el("div", "vpn-item" + ((p.on || []).indexOf(it) >= 0 ? " vpn-on" : ""), it, w);
    });
    return w;
  }

  /* ---------- Word ---------- */
  function textWithMarks(s, marks, parent) {
    /* タブ・全角スペースを 編集記号で見せる（marks のときだけ） */
    var parts = String(s).split(/(\t|　)/);
    parts.forEach(function (p) {
      if (!p) return;
      if (p === "\t") el("span", "vr-tab", marks ? "→" : "", parent);
      else if (p === "　" && marks) el("span", "vr-zsp", "□", parent);
      else parent.appendChild(document.createTextNode(p));
    });
  }
  function runEl(r, parent, ctx) {
    var s = el("span", "vr", null, parent);
    if (r.ruby) {
      var rb = el("ruby", null, null, s);
      textWithMarks(r.t, ctx.marks, rb);
      el("rt", null, r.ruby, rb);
    } else if (r.enclose) {
      s.classList.add("vr-enc", "vr-enc-" + r.enclose);
      s.textContent = r.t;
    } else if (r.sub || r.sup) {
      el(r.sub ? "sub" : "sup", null, r.t, s);
    } else {
      textWithMarks(r.t, ctx.marks, s);
    }
    if (r.dist) { s.classList.add("vr-dist"); s.style.width = r.dist + "em"; }
    if (r.boten) s.classList.add("vr-boten");
    if (r.b) s.style.fontWeight = "bold";
    if (r.i) s.style.fontStyle = "italic";
    var deco = [];
    if (r.u) deco.push("underline");
    if (r.strike) deco.push("line-through");
    if (deco.length) s.style.textDecorationLine = deco.join(" ");
    if (r.u === "double") s.style.textDecorationStyle = "double";
    if (r.ucolor) s.style.textDecorationColor = col(r.ucolor);
    if (r.color) s.style.color = col(r.color);
    if (r.hl) s.style.background = col(r.hl);
    if (r.size) s.classList.add("vs-" + r.size);
    if (r.sel) s.classList.add("vr-sel");
    if (r.link) s.classList.add("vr-link");
    if (r.effect) s.classList.add("vr-fx-" + r.effect);   /* 文字の効果：shadow（影）・glow（光彩）・outline（輪郭） */
    if (r.cursor) el("span", "vr-cursor", null, parent);
    if (r.comment) {
      s.classList.add("vr-commented");
      ctx.comments.push(r.comment);
    }
    return s;
  }
  function para(p, pg, ctx) {
    var d = el("div", "vp", null, pg);
    if (p.align) d.classList.add("va-" + p.align);
    if (p.first) d.style.textIndent = p.first + "em";
    var padL = (p.left || 0) + (p.first < 0 ? -p.first : 0);
    if (padL) d.style.paddingLeft = padL + "em";
    if (p.right) d.style.paddingRight = p.right + "em";
    if (p.spacing) d.style.lineHeight = (1.5 * p.spacing).toFixed(2);
    if (p.spaceAfter) d.style.marginBottom = (1.5 * p.spaceAfter) + "em";
    if (p.border) d.classList.add("vp-border");
    if (p.shade) d.style.background = col(p.shade);
    if (p.size) d.classList.add("vs-" + p.size);
    if (p.change) d.classList.add("vp-change");
    if (ctx.lineNumbers) { ctx.line++; d.setAttribute("data-ln", ctx.line); d.classList.add("vp-ln"); }
    if (p.list) {
      ctx.n = p.list === "number" ? (p.start ? p.start : ctx.n + 1) : 0;
      el("span", "vp-mark", p.list === "number" ? ctx.n + "." : (p.bullet || "●"), d);
    } else ctx.n = 0;
    var runs = p.runs || [{ t: p.t || "", b: p.b, i: p.i, u: p.u, strike: p.strike, sel: p.sel, color: p.color, hl: p.hl }];
    runs.forEach(function (r) { runEl(r, d, ctx); });
    if (ctx.marks) el("span", "vr-pil", "¶", d);
  }
  function wTable(t, pg) {
    var tb = el("table", "vt" + (t.style === "banded" ? " vt-banded" : ""), null, pg);
    (t.rows || []).forEach(function (row, ri) {
      var tr = el("tr", null, null, tb);
      row.forEach(function (c) {
        if (c === null) return;   /* 結合で 消えたセル */
        var o = typeof c === "object" ? c : { t: c };
        var td = el(ri === 0 && t.head ? "th" : "td", null, o.t || "", tr);
        if (o.cs) td.colSpan = o.cs;
        if (o.rs) td.rowSpan = o.rs;
        if (o.sel) td.classList.add("vt-sel");
        if (o.fill) td.style.background = col(o.fill);
        if (o.color) td.style.color = col(o.color);
        if (o.b) td.style.fontWeight = "bold";
        if (o.align) td.style.textAlign = o.align;
      });
    });
  }
  function wImg(b, pg) {
    var im = b.img, box = el("div", "vimg-wrap" + (im.wrap === "square" ? " vimg-square" : ""), null, pg);
    var pic = el("div", "vimg" + (im.crop ? " vimg-crop" : ""), null, box);
    pic.style.width = (im.w || 5) + "em";
    pic.style.height = (im.h || 3.5) + "em";
    el("span", "vimg-label", im.label || "🖼", pic);
    if (b.t) el("div", "vimg-text", b.t, box);
  }
  function wShapes(b, pg) {
    var area = el("div", "vsh-area", null, pg);
    area.style.height = (b.h || 5) + "em";
    b.shapes.forEach(function (s) {
      var e = el("div", "vsh vsh-" + (s.type || "rect") + (s.sel ? " vsh-sel" : ""), s.label || "", area);
      e.style.left = (s.x || 0) + "em"; e.style.top = (s.y || 0) + "em";
      e.style.width = (s.w || 3) + "em"; e.style.height = (s.h || 3) + "em";
      e.style.background = col(s.color || "#7ab0f0");
    });
  }
  function roman(n) {
    var m = [[10, "x"], [9, "ix"], [5, "v"], [4, "iv"], [1, "i"]], out = "";
    m.forEach(function (x) { while (n >= x[0]) { out += x[1]; n -= x[0]; } });
    return out;
  }
  function wordPages(blocks, page) {
    page = page || {};
    var holder = el("div", "vp-pages");
    var pg, pages = [];
    var ctx = { n: 0, marks: !!page.marks, lineNumbers: !!page.lineNumbers, line: 0, comments: [] };
    function newPage(over) {
      over = over || {};
      pg = el("div", "vp-page", null, holder);
      var orient = over.orient || page.orient, size = over.size || page.size;
      if (size) pg.classList.add("vp-size-" + size);   /* 用紙サイズ：A3・A4・B5 など（大きさの ちがいを見せる） */
      pg.setAttribute("data-app", page.app !== undefined ? page.app : "Word");   /* 右上の名前。印刷プレビューなどは app: "Excel"、出さないなら "" */
      if (page.cols) { pg.style.columnCount = page.cols; pg.classList.add("vp-cols"); if (page.colLine) pg.classList.add("vp-colline"); }
      if (orient) pg.classList.add(orient === "landscape" ? "vp-land" : "vp-port");
      if (page.margin === "narrow") pg.classList.add("vp-narrow");
      if (page.margin === "wide") pg.classList.add("vp-wide");
      if (page.lineNumbers) pg.classList.add("vp-lnpage");
      if (page.watermark) el("div", "vp-wm", page.watermark, pg);
      pages.push(pg);
    }
    newPage();
    (blocks || []).forEach(function (b) {
      if (b.newpage) { newPage(b); return; }   /* { newpage: true, orient: "landscape", size: "A3" } でページごとに変えられる */
      if (b.table) wTable(b.table, pg);
      else if (b.img) wImg(b, pg);
      else if (b.shapes) wShapes(b, pg);
      else if (b.caption) { var cp = el("div", "vp-caption", b.caption, pg); if (b.align) cp.style.textAlign = b.align; }
      else if (b.pagebreak) el("div", "vp-pbreak", "………… 改ページ …………", pg);
      else if (b.dialog) dialog(b.dialog, holder);
      else if (b.panel) sidePanel(b.panel, holder);
      else if (b.note) el("div", "vis-note", b.note, holder);
      else para(b, pg, ctx);
    });
    pages.forEach(function (p, i) {
      var num = page.footerStart ? page.footerStart + i : i + 1;
      if (page.footer) el("div", "vp-footer", String(page.footer).replace("#", page.footerFormat === "roman" ? roman(num) : num), p);
      if (page.header) el("div", "vp-header", String(page.header).replace("#", num), p).parentNode.insertBefore(p.lastChild, p.firstChild);
    });
    if (ctx.comments.length) {
      pages[0].classList.add("vp-hascomment");
      var cm = el("div", "vp-comments", null, pages[0]);
      ctx.comments.forEach(function (c) { el("div", "vp-comment", c, cm); });
    }
    return holder;
  }

  /* ---------- Excel ---------- */
  function colName(i) { return String.fromCharCode(65 + i); }
  function parseRef(ref) {
    var m = /^([A-Z])(\d+)$/.exec(ref);
    return m ? { c: m[1].charCodeAt(0) - 65, r: +m[2] } : null;
  }
  function inRange(range, c, r) {
    return String(range).split(",").some(function (rg) {
      var parts = rg.trim().split(":"), a = parseRef(parts[0]), b = parseRef(parts[1] || parts[0]);
      if (!a || !b) return false;
      return c >= Math.min(a.c, b.c) && c <= Math.max(a.c, b.c) && r >= Math.min(a.r, b.r) && r <= Math.max(a.r, b.r);
    });
  }
  function sparkSvg(data) {
    var w = 60, h = 16, mx = Math.max.apply(null, data), mn = Math.min.apply(null, data), k = mx === mn ? 1 : (h - 2) / (mx - mn);
    var pts = data.map(function (v, i) { return (i * (w / (data.length - 1))).toFixed(1) + "," + (h - 1 - (v - mn) * k).toFixed(1); }).join(" ");
    return '<svg class="vx-spark" viewBox="0 0 ' + w + " " + h + '" width="' + w + '" height="' + h + '"><polyline fill="none" stroke="#2b6cb0" stroke-width="1.5" points="' + pts + '"/></svg>';
  }
  function chartSvg(ch) {
    var hasLegend = ch.series.length > 1 || ch.legend;
    var legPos = typeof ch.legend === "string" ? ch.legend : "top";   /* 凡例の位置：top（既定）・right・bottom */
    var W = 320, H = 170, L = 34, R = (ch.series.some(function (s) { return s.axis2; }) ? 38 : 10) + (hasLegend && legPos === "right" ? 60 : 0),
      T = (ch.title ? 22 : 10) + (hasLegend && legPos === "top" ? 12 : 0), B = 18 + (hasLegend && legPos === "bottom" ? 12 : 0);
    var pw = W - L - R, ph = H - T - B, n = ch.labels.length;
    var main = ch.series.filter(function (s) { return !s.axis2; }), sec = ch.series.filter(function (s) { return s.axis2; });
    function maxOf(list) { var m = 0; list.forEach(function (s) { s.data.forEach(function (v) { if (v > m) m = v; }); }); return m || 1; }
    function nice(v) {   /* 目もりの最大を きりのよい数に（4等分で きれいに 割れる数） */
      var p = Math.pow(10, Math.floor(Math.log(v) / Math.LN10)), steps = [1, 2, 2.5, 4, 5, 8, 10];
      for (var i = 0; i < steps.length; i++) if (steps[i] * p >= v) return steps[i] * p;
      return 10 * p;
    }
    var m1 = ch.max || nice(maxOf(main) * 1.05), m2 = ch.max2 || nice(maxOf(sec) * 1.05);
    var palette = ["#4472c4", "#ed7d31", "#a5a5a5", "#ffc000", "#5b9bd5"];
    var out = ['<svg class="vx-chart" viewBox="0 0 ' + W + " " + H + '" width="100%">'];
    out.push('<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="#fff"/>');
    if (ch.title) out.push('<text x="' + W / 2 + '" y="15" text-anchor="middle" font-size="12" fill="#333">' + ch.title + "</text>");
    for (var g = 0; g <= 4; g++) {
      var gy = T + ph - ph * g / 4;
      out.push('<line x1="' + L + '" x2="' + (L + pw) + '" y1="' + gy + '" y2="' + gy + '" stroke="#e3e3e3"/>');
      out.push('<text x="' + (L - 4) + '" y="' + (gy + 3) + '" text-anchor="end" font-size="9" fill="#666">' + Math.round(m1 * g / 4) + "</text>");
      if (sec.length) out.push('<text x="' + (L + pw + 4) + '" y="' + (gy + 3) + '" font-size="9" fill="#666">' + Math.round(m2 * g / 4) + (ch.axis2Unit || "") + "</text>");
    }
    var bars = ch.series.filter(function (s) { return (s.type || ch.type) === "bar"; });
    var slot = pw / n, bw = Math.min(26, slot * 0.7 / Math.max(1, bars.length));
    ch.labels.forEach(function (lb, i) {
      out.push('<text x="' + (L + slot * (i + 0.5)) + '" y="' + (T + ph + 13) + '" text-anchor="middle" font-size="9" fill="#444">' + lb + "</text>");
    });
    ch.series.forEach(function (s, si) {
      var color = s.color || palette[si % palette.length], mx = s.axis2 ? m2 : m1;
      var type = s.type || (ch.type === "combo" ? (si === 0 ? "bar" : "line") : ch.type);
      if (type === "bar") {
        var bi = bars.indexOf(s);
        s.data.forEach(function (v, i) {
          var h = ph * v / mx, x = L + slot * (i + 0.5) - bw * bars.length / 2 + bw * bi;
          out.push('<rect x="' + x.toFixed(1) + '" y="' + (T + ph - h).toFixed(1) + '" width="' + (bw - 2).toFixed(1) + '" height="' + h.toFixed(1) + '" fill="' + color + '"/>');
          if (ch.dataLabels) out.push('<text x="' + (x + bw / 2 - 1).toFixed(1) + '" y="' + (T + ph - h - 3).toFixed(1) + '" text-anchor="middle" font-size="9" fill="#333">' + v + "</text>");
        });
      } else {
        var pts = [];
        s.data.forEach(function (v, i) { if (v !== null && v !== undefined) pts.push((L + slot * (i + 0.5)).toFixed(1) + "," + (T + ph - ph * v / mx).toFixed(1)); });
        out.push('<polyline fill="none" stroke="' + color + '" stroke-width="2"' + (s.dash ? ' stroke-dasharray="4 3"' : "") + ' points="' + pts.join(" ") + '"/>');
        if (ch.dataLabels) s.data.forEach(function (v, i) { if (v !== null) out.push('<text x="' + (L + slot * (i + 0.5)).toFixed(1) + '" y="' + (T + ph - ph * v / mx - 5).toFixed(1) + '" text-anchor="middle" font-size="9" fill="#333">' + v + "</text>"); });
      }
    });
    if (hasLegend) {
      var lx = L, ly = legPos === "bottom" ? H - 10 : (ch.title ? 22 : 4);
      if (legPos === "right") { lx = W - 66; ly = T + 10; }
      ch.series.forEach(function (s, si) {
        var color = s.color || palette[si % palette.length];
        out.push('<rect x="' + lx + '" y="' + (ly + 1) + '" width="8" height="6" fill="' + color + '"/><text x="' + (lx + 11) + '" y="' + (ly + 7) + '" font-size="9" fill="#444">' + (s.name || "") + "</text>");
        if (legPos === "right") ly += 14; else lx += 16 + (s.name || "").length * 9;
      });
    }
    out.push("</svg>");
    return out.join("");
  }
  function excelSheet(sh) {
    var wrap = el("div", "vx");
    var cells = sh.cells || [];
    if (!sh.chart || !sh.chart.only) {
      var bar = el("div", "vx-bar", null, wrap);
      el("span", "vx-name", sh.name !== undefined ? sh.name : (sh.active || (sh.sel ? String(sh.sel).split(/[:,]/)[0] : "A1")), bar);
      el("span", "vx-fx", "fx", bar);
      /* 長い式は カンマのあとで 折り返す（数や ことばの とちゅうで 切れないように） */
      el("span", "vx-formula", String(sh.fx || "").replace(/,/g, ",\u200b"), bar);
      var ncol = cells.reduce(function (m, r) { return Math.max(m, r.length); }, 0);
      var gridBox = el("div", "vx-gridbox", null, wrap);
      var t = el("table", "vx-grid" + (sh.colw ? " vx-fixed" : ""), null, gridBox);
      var hr = el("tr", null, null, t);
      el("th", "vx-corner", "", hr);
      for (var c = 0; c < ncol; c++) {
        var th = el("th", null, colName(c), hr);
        if (sh.colw && sh.colw[c]) th.style.width = sh.colw[c] + "em";
      }
      /* 結合：左上のセルに colspan/rowspan、ほかは 出さない */
      var skip = {}, span = {};
      (sh.merge || []).forEach(function (rg) {
        var p = rg.split(":"), a = parseRef(p[0]), b = parseRef(p[1]);
        for (var r = a.r; r <= b.r; r++) for (var cc = a.c; cc <= b.c; cc++) skip[colName(cc) + r] = true;
        delete skip[p[0]];
        span[p[0]] = { cs: b.c - a.c + 1, rs: b.r - a.r + 1 };
      });
      var rowNums = sh.rowNums || cells.map(function (_, i) { return i + 1; });
      var gapped = rowNums.some(function (n, i) { return i && n !== rowNums[i - 1] + 1; });
      cells.forEach(function (row, ri) {
        var tr = el("tr", null, null, t);
        var rh = el("th", null, String(rowNums[ri]), tr);
        if (gapped && sh.filter && ri > 0) rh.classList.add("vx-rn-filtered");
        if (sh.freeze && rowNums[ri] === sh.freeze) tr.classList.add("vx-freeze");
        if (gapped && !sh.filter && ri && rowNums[ri] !== rowNums[ri - 1] + 1) tr.classList.add("vx-jump");
        for (var c = 0; c < ncol; c++) {
          var ref = colName(c) + (ri + 1);
          if (skip[ref]) continue;
          var v = row[c];
          var td = el("td", null, null, tr);
          var inner = el("div", "vx-c", v === undefined || v === null ? "" : String(v), td);
          if (span[ref]) { td.colSpan = span[ref].cs; td.rowSpan = span[ref].rs; td.classList.add("vx-merged"); }
          if (typeof v === "number") td.classList.add("vx-num");
          if (sh.filter && ri === 0 && v !== undefined && v !== "") el("span", "vx-filter", "▼", td);
          if (sh.spark && sh.spark[ref]) inner.innerHTML = sparkSvg(sh.spark[ref]);
          Object.keys(sh.fmt || {}).forEach(function (rg) {
            if (!inRange(rg, c, ri + 1)) return;
            var f = sh.fmt[rg];
            if (f.b) td.style.fontWeight = "bold";
            if (f.i) td.style.fontStyle = "italic";
            if (f.u) td.style.textDecoration = "underline";
            if (f.fill) td.style.backgroundColor = col(f.fill);
            if (f.color) td.style.color = col(f.color);
            if (f.align) td.style.textAlign = f.align;
            if (f.border) td.classList.add("vx-border");
            if (f.wrap) td.classList.add("vx-wrap");
            if (f.spill) td.classList.add("vx-spill");
            if (f.clip) td.classList.add("vx-clip");
            if (f.copy) td.classList.add("vx-copy");
            if (f.dropdown) el("span", "vx-filter vx-dd", "▼", td);
            if (f.note) { el("span", "vx-note-mark", null, td); if (typeof f.note === "string") el("span", "vx-note-pop", f.note, td); }
            if (f.bar !== undefined) td.style.backgroundImage = "linear-gradient(90deg, #6fa8dc " + Math.round(f.bar * 100) + "%, transparent " + Math.round(f.bar * 100) + "%)";
          });
          if (sh.sel && inRange(sh.sel, c, ri + 1)) td.classList.add("vx-sel");
          if (sh.active === ref) td.classList.add("vx-active");
          if (sh.circles && sh.circles.indexOf(ref) >= 0) td.classList.add("vx-circle");
        }
      });
      if (sh.colw) {
        /* 列の はばを 指定どおりに（細くも できる）。行番号の列 2em ＋ 各列 */
        var total = 2 + sh.colw.reduce(function (a, b) { return a + (b || 4); }, 0);
        t.style.width = total + "em";
        t.querySelector(".vx-corner").style.width = "2em";
      }
      if (sh.arrows || sh.ranges) { gridBox.classList.add("vx-has-arrows"); gridBox._arrows = { arrows: sh.arrows || [], ranges: sh.ranges || [] }; }
    }
    if (sh.chart) el("div", "vx-chartbox", null, wrap).innerHTML = chartSvg(sh.chart);
    if (sh.tabs) {
      var tabs = el("div", "vx-tabs", null, wrap);
      sh.tabs.forEach(function (name, i) {
        var tb = el("span", "vx-tab" + (i === (sh.tab || 0) ? " vx-tab-on" : ""), name, tabs);
        if (sh.tabColors && sh.tabColors[i]) {
          if (i === (sh.tab || 0)) tb.style.borderBottom = "4px solid " + col(sh.tabColors[i]);
          else { tb.style.background = col(sh.tabColors[i]); tb.style.color = "#fff"; }
        }
      });
    }
    var outer = el("div", "vx-outer");
    outer.appendChild(wrap);
    if (sh.panel) sidePanel(sh.panel, outer).classList.add("vpn-side");
    if (sh.dialog) dialog(sh.dialog, outer);
    if (sh.note) el("div", "vis-note", sh.note, outer);
    return outer;
  }

  /* セルどうしを結ぶ矢印・範囲の わく（参照元のトレース など）。表の大きさが決まってから描く */
  function cellRect(grid, ref, base) {
    var a = parseRef(ref);
    if (!a) return null;
    var tr = grid.querySelectorAll("tr")[a.r];
    if (!tr) return null;
    var tds = tr.querySelectorAll("td"), td = tds[a.c];
    if (!td) return null;
    var r = td.getBoundingClientRect();
    return { x: r.left - base.left, y: r.top - base.top, w: r.width, h: r.height };
  }
  function rangeRect(grid, rg, base) {
    var p = rg.split(":"), a = cellRect(grid, p[0], base), b = cellRect(grid, p[1] || p[0], base);
    if (!a || !b) return null;
    var x1 = Math.min(a.x, b.x), y1 = Math.min(a.y, b.y), x2 = Math.max(a.x + a.w, b.x + b.w), y2 = Math.max(a.y + a.h, b.y + b.h);
    return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
  }
  function drawArrows(root) {
    Array.prototype.forEach.call(root.querySelectorAll(".vx-has-arrows"), function (box) {
      var old = box.querySelector(".vx-arrows");
      if (old) old.remove();
      var grid = box.querySelector(".vx-grid"), base = box.getBoundingClientRect(), d = box._arrows;
      if (!base.width) return;
      var svg = ['<svg class="vx-arrows" width="' + base.width + '" height="' + base.height + '" viewBox="0 0 ' + base.width + " " + base.height + '">',
        '<defs><marker id="vxah" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#1f5fbf"/></marker></defs>'];
      d.ranges.forEach(function (g) {
        var r = rangeRect(grid, g.ref || g, base);
        if (r) svg.push('<rect x="' + (r.x + 1) + '" y="' + (r.y + 1) + '" width="' + (r.w - 2) + '" height="' + (r.h - 2) + '" fill="none" stroke="' + col(g.color || "blue") + '" stroke-width="2"/>');
      });
      d.arrows.forEach(function (ar) {
        var f = rangeRect(grid, ar.from, base), t = rangeRect(grid, ar.to, base);
        if (!f || !t) return;
        var x1 = f.x + f.w / 2, y1 = f.y + f.h / 2, x2 = t.x + t.w / 2, y2 = t.y + t.h / 2;
        var dx = x2 - x1, dy = y2 - y1, len = Math.sqrt(dx * dx + dy * dy) || 1;
        x2 -= dx / len * Math.min(t.w, t.h) * 0.35; y2 -= dy / len * Math.min(t.w, t.h) * 0.35;
        svg.push('<circle cx="' + x1 + '" cy="' + y1 + '" r="3" fill="#1f5fbf"/>');
        svg.push('<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="#1f5fbf" stroke-width="2" marker-end="url(#vxah)"/>');
      });
      svg.push("</svg>");
      box.insertAdjacentHTML("beforeend", svg.join(""));
    });
  }
  /* ---------- 画面（リボンの一部・メニュー・ダイアログ） ---------- */
  function uiScreen(d) {
    var wrap = el("div", "vu vu-" + (d.app || "word"));
    var bar = el("div", "vu-title", null, wrap);
    el("span", "vu-app", d.app === "excel" ? "X" : "W", bar);
    el("span", null, d.title || (d.app === "excel" ? "Excel" : "Word"), bar);
    if (d.groups) {
      var rib = el("div", "vu-ribbon", null, wrap);
      d.groups.forEach(function (g) {
        var gr = el("div", "vu-group", null, rib);
        var row = el("div", "vu-items", null, gr);
        (g.items || []).forEach(function (it) {
          var b = el("div", "vu-item" + (it.big ? " vu-big" : "") + (it.hl ? " vu-hl" : ""), null, row);
          el("span", "vu-icon", it.icon || "□", b);
          if (it.label) el("span", "vu-label", it.label + (it.drop ? " ▾" : ""), b);
        });
        el("div", "vu-gname", (g.name || "") + (g.launcher ? " ⇲" : ""), gr);
      });
    }
    if (d.menu) {
      var mn = el("div", "vu-menu", null, wrap);
      if (d.menu.title) el("div", "vu-menu-title", d.menu.title, mn);
      d.menu.items.forEach(function (it, i) {
        if (it === "-") { el("div", "vu-menu-sep", null, mn); return; }
        el("div", "vu-menu-item" + ((d.menu.hl || []).indexOf(i) >= 0 ? " vu-hl" : "") + (it.charAt(0) === "~" ? " vu-dim" : ""), it.replace(/^~/, ""), mn);
      });
    }
    if (d.dialog) dialog(d.dialog, wrap);
    if (d.cells) wrap.appendChild(excelSheet({ cells: d.cells, fmt: d.fmt, sel: d.sel, active: d.active, fx: d.fx, tabs: d.tabs, tab: d.tab }));
    if (d.note) el("div", "vis-note", d.note, wrap);
    return wrap;
  }
  function panel(kind, data, label, page) {
    var p = el("div", "vis-panel");
    if (label) el("div", "vis-label", label, p);
    p.appendChild(kind === "excel" ? excelSheet(data) : kind === "ui" ? uiScreen(data) : wordPages(data, page));
    return p;
  }
  function render(box, vis) {
    box.innerHTML = "";
    if (!vis) { box.classList.add("hidden"); return; }
    box.classList.remove("hidden");
    var wrap = el("div", "vis vis-" + vis.kind, null, box);
    if (vis.before) {
      wrap.appendChild(panel(vis.kind, vis.before, "まえ", vis.pageBefore || vis.page));
      el("div", "vis-arrow", "▶", wrap).setAttribute("aria-hidden", "true");
    }
    wrap.appendChild(panel(vis.kind, vis.after, vis.before ? "あと" : "", vis.page));
    if (vis.note) el("div", "vis-note vis-note-all", vis.note, box);
    drawArrows(box);
    /* 表示された直後は 大きさが まだ決まっていないことがあるので、もう一度 描く */
    if (window.requestAnimationFrame) requestAnimationFrame(function () { drawArrows(box); });
  }
  return { render: render };
})();
