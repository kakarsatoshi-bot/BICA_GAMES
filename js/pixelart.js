/* =========================================================
 * STUDY QUEST 高解像度ドット絵エンジン（js/pixelart.js）
 * 「形を置くと、立体の かげを 自動で つける」ための 小さな道具。
 * モンスター（js/monsters_hd.js）と 戦闘の背景（js/backgrounds.js）が使う。
 *
 *   var b = new PixelArt.Buf(48, 48);
 *   b.group(PixelArt.ramp("#52c46a"), 9, function (m) { m.E(24, 30, 16, 11); });  // だ円を置く → 5階調で ぬる
 *   b.outline();                                                                    // 輪郭線
 *   b.blit(ctx, 0, 0);
 * ========================================================= */

var PixelArt = (function () {

  /* 4×4 の ディザ（色の境目を 点々で なじませる） */
  var B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function bay(x, y) { return (B4[(y & 3) * 4 + (x & 3)] + 0.5) / 16; }

  function rgb(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
  function C(c) { return typeof c === "string" ? rgb(c) : c; }
  function mix(a, b, t) {
    a = C(a); b = C(b);
    return [(a[0] + (b[0] - a[0]) * t) | 0, (a[1] + (b[1] - a[1]) * t) | 0, (a[2] + (b[2] - a[2]) * t) | 0];
  }
  function css(c) { c = C(c); return "rgb(" + c[0] + "," + c[1] + "," + c[2] + ")"; }

  /* 1色から 5階調を作る。かげは 青むらさきへ、ひかりは うすい黄色へ 寄せる */
  function ramp(base, sh, li) {
    sh = sh || "#1b1238"; li = li || "#fff3c4";
    return [mix(base, sh, 0.66), mix(base, sh, 0.36), C(base), mix(base, li, 0.36), mix(base, li, 0.7)];
  }

  function hsh(n) {
    n = Math.imul(n | 0, 2654435761) >>> 0; n ^= n >>> 15;
    n = Math.imul(n, 2246822519) >>> 0;
    return (n ^ (n >>> 13)) >>> 0;
  }
  /* たねを決めると いつも同じ並びになる 乱数（背景が 毎回 同じ形に なるように） */
  function rng(s) {
    return function () {
      s = (s + 0x6D2B79F5) | 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function mk(w, h) { var c = document.createElement("canvas"); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); return c; }

  var L = [-0.55, -0.66, 0.51];   // 光は 左上から
  var DARK = "#17102a";

  /* ---------- ピクセルバッファ ---------- */
  function Buf(w, h) {
    this.w = w; this.h = h;
    this.px = new Array(w * h);
    this.cv = mk(w, h);
    this.cx = this.cv.getContext("2d");
    this.clear();
  }
  Buf.prototype.clear = function () { for (var i = 0; i < this.px.length; i++) this.px[i] = null; };
  Buf.prototype.set = function (x, y, c) {
    x = Math.floor(x); y = Math.floor(y);
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.px[y * this.w + x] = C(c);
  };
  Buf.prototype.rect = function (x, y, w, h, c) {
    for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) this.set(x + i, y + j, c);
  };
  Buf.prototype.ell = function (cx, cy, rx, ry, c) {
    for (var y = Math.floor(cy - ry); y <= cy + ry; y++)
      for (var x = Math.floor(cx - rx); x <= cx + rx; x++)
        if (Math.pow((x + 0.5 - cx) / rx, 2) + Math.pow((y + 0.5 - cy) / ry, 2) <= 1) this.set(x, y, c);
  };
  Buf.prototype.line = function (x0, y0, x1, y1, c) {
    var n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0 || 1;
    for (var i = 0; i <= n; i++) this.set(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), c);
  };
  /* 文字マップ（"1" の ところを ぬる） */
  Buf.prototype.map = function (x, y, rows, c) {
    for (var j = 0; j < rows.length; j++) for (var i = 0; i < rows[j].length; i++) if (rows[j].charAt(i) === "1") this.set(x + i, y + j, c);
  };

  /* 形を置いて、ふちからの 距離で 丸みを つけて 5階調で ぬる。
   * fn には 形を置く 道具 m が わたる：m.E（だ円）m.R（四角）m.P（多角形）m.S（太い線）m.F（自由な条件） */
  Buf.prototype.group = function (rmp, R, fn, dith) {
    if (dith === undefined) dith = 0.7;
    var w = this.w, h = this.h, m = new Uint8Array(w * h), x, y, i;
    function F(f, x0, y0, x1, y1) {
      if (x0 === undefined) { x0 = 0; y0 = 0; x1 = w - 1; y1 = h - 1; }
      var ys = Math.max(0, Math.floor(y0)), ye = Math.min(h - 1, Math.ceil(y1));
      var xs = Math.max(0, Math.floor(x0)), xe = Math.min(w - 1, Math.ceil(x1));
      for (var yy = ys; yy <= ye; yy++) for (var xx = xs; xx <= xe; xx++) if (f(xx + 0.5, yy + 0.5)) m[yy * w + xx] = 1;
    }
    fn({
      F: F,
      E: function (cx, cy, rx, ry) {
        F(function (px, py) { return Math.pow((px - cx) / rx, 2) + Math.pow((py - cy) / ry, 2) <= 1; }, cx - rx, cy - ry, cx + rx, cy + ry);
      },
      R: function (x0, y0, ww, hh) {
        F(function (px, py) { return px >= x0 && px < x0 + ww && py >= y0 && py < y0 + hh; }, x0, y0, x0 + ww, y0 + hh);
      },
      P: function (pts) {
        F(function (px, py) {
          var s = false;
          for (var a = 0, b = pts.length - 1; a < pts.length; b = a++) {
            var ax = pts[a][0], ay = pts[a][1], bx = pts[b][0], by = pts[b][1];
            if ((ay > py) !== (by > py) && px < (bx - ax) * (py - ay) / (by - ay) + ax) s = !s;
          }
          return s;
        });
      },
      S: function (x0, y0, x1, y1, th) {
        var dx = x1 - x0, dy = y1 - y0, d2 = dx * dx + dy * dy || 1;
        F(function (px, py) {
          var t = Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / d2));
          return Math.sqrt(Math.pow(px - x0 - dx * t, 2) + Math.pow(py - y0 - dy * t, 2)) <= th / 2;
        }, Math.min(x0, x1) - th, Math.min(y0, y1) - th, Math.max(x0, x1) + th, Math.max(y0, y1) + th);
      }
    });
    var d = new Float32Array(w * h);
    for (i = 0; i < w * h; i++) d[i] = m[i] ? 99 : 0;
    function g(xx, yy) { return xx < 0 || yy < 0 || xx >= w || yy >= h ? 0 : d[yy * w + xx]; }
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      i = y * w + x;
      if (d[i]) d[i] = Math.min(d[i], g(x - 1, y) + 1, g(x, y - 1) + 1, g(x - 1, y - 1) + 1.4, g(x + 1, y - 1) + 1.4);
    }
    for (y = h - 1; y >= 0; y--) for (x = w - 1; x >= 0; x--) {
      i = y * w + x;
      if (d[i]) d[i] = Math.min(d[i], g(x + 1, y) + 1, g(x, y + 1) + 1, g(x + 1, y + 1) + 1.4, g(x - 1, y + 1) + 1.4);
    }
    function H(xx, yy) { var u = Math.min(g(xx, yy), R) / R; return Math.sqrt(1 - (1 - u) * (1 - u)) * R * 0.62; }
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      if (!m[y * w + x]) continue;
      var dx = (H(x + 1, y) - H(x - 1, y)) / 2, dy = (H(x, y + 1) - H(x, y - 1)) / 2;
      var l = Math.sqrt(dx * dx + dy * dy + 1);
      var v = (-dx * L[0] - dy * L[1] + L[2]) / l;
      var k = Math.floor((v - L[2]) * 4.4 + 2.5 + (bay(x, y) - 0.5) * dith);
      this.px[y * w + x] = rmp[Math.max(0, Math.min(4, k))];
    }
  };

  /* 外がわに 1ドットの 輪郭線 */
  Buf.prototype.outline = function (c) {
    c = C(c || DARK);
    var w = this.w, h = this.h, p = this.px, o = [], x, y;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      if (p[y * w + x]) continue;
      if ((x > 0 && p[y * w + x - 1]) || (x < w - 1 && p[y * w + x + 1]) || (y > 0 && p[(y - 1) * w + x]) || (y < h - 1 && p[(y + 1) * w + x])) o.push(y * w + x);
    }
    for (var i = 0; i < o.length; i++) p[o[i]] = c;
  };

  /* 自分の小さなキャンバスに うつす（そのあと drawImage で 好きな大きさに 描ける） */
  Buf.prototype.render = function (o) {
    o = o || {};
    var im = this.cx.createImageData(this.w, this.h), dt = im.data;
    for (var i = 0; i < this.px.length; i++) {
      var c = this.px[i];
      if (!c) continue;
      if (o.dissolve && bay(i % this.w, (i / this.w) | 0) < o.dissolve) continue;
      var j = i * 4;
      if (o.flash) { dt[j] = dt[j + 1] = dt[j + 2] = 255; } else { dt[j] = c[0]; dt[j + 1] = c[1]; dt[j + 2] = c[2]; }
      dt[j + 3] = 255;
    }
    this.cx.putImageData(im, 0, 0);
    return this.cv;
  };
  Buf.prototype.blit = function (ctx, x, y, o) {
    o = o || {};
    this.render(o);
    ctx.globalAlpha = o.alpha || 1;
    ctx.drawImage(this.cv, Math.round(x), Math.round(y));
    ctx.globalAlpha = 1;
  };

  /* にじむ光（4段の 輪） */
  function glow(ctx, cx, cy, r, c, a) {
    ctx.fillStyle = css(c); cx |= 0; cy |= 0; r = Math.round(r);
    for (var y = -r; y <= r; y++) for (var x = -r; x <= r; x++) {
      var d = Math.sqrt(x * x + y * y) / r;
      if (d >= 1) continue;
      var q = Math.ceil((1 - d) * 4) / 4;
      ctx.globalAlpha = Math.min(1, a * q * q);
      ctx.fillRect(cx + x, cy + y, 1, 1);
    }
    ctx.globalAlpha = 1;
  }

  /* だ円の 輪（衝撃波・音波） */
  function ring(ctx, cx, cy, rx, ry, col, th) {
    ctx.fillStyle = col;
    var n = Math.ceil(rx * 7);
    for (var i = 0; i < n; i++) {
      var a = i / n * 6.283;
      ctx.fillRect(Math.round(cx + Math.cos(a) * rx), Math.round(cy + Math.sin(a) * ry), th, th);
    }
  }

  return { Buf: Buf, bay: bay, C: C, mix: mix, css: css, ramp: ramp, hsh: hsh, rng: rng, mk: mk, glow: glow, ring: ring, DARK: DARK };
})();
