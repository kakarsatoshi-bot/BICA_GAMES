/* =========================================================
 * STUDY QUEST モンスター（高解像度）（js/monsters_hd.js）
 * 48×48・5階調＋輪郭線。すべてオリジナルデザイン。
 * 形は sprites.js の MONSTER_SHAPES と 同じ名前（slime, bat, ghost, snake, crab, spider, golem, wizard, dragon, demon）。
 * 色は PIXEL_PALETTES（1=本体色、3=アクセント）から作るので、色ちがい・パレット切り替えは そのまま使える。
 *
 *   MonsterHD.paint(buf, shape, paletteKey, t, pose)  … buf（48×48）に 描く。t は 秒（呼吸・まばたき）
 *       pose = { w: ため 0〜1, l: こうげき中 0/1 }
 *   MonsterHD.draw(canvas, shape, paletteKey, px)      … 動かない 1枚を、px ピクセルの 正方形で 出す
 *   MonsterHD.fx(ctx, shape, at, o)                    … こうげきの エフェクト（戦闘の背景が 呼ぶ）
 * ========================================================= */

var MonsterHD = (function () {
  var P = PixelArt, ramp = P.ramp, mix = P.mix, hsh = P.hsh, bay = P.bay, DARK = P.DARK;
  var SIZE = 48, WHITE = "#fbfbff", A0 = { w: 0, l: 0 };

  /* すでに ぬってある所にだけ 色を置く（もようを はみ出させない） */
  function over(b, x, y, c) {
    x = Math.floor(x); y = Math.floor(y);
    if (x >= 0 && y >= 0 && x < b.w && y < b.h && b.px[y * b.w + x]) b.px[y * b.w + x] = P.C(c);
  }

  var SHAPES = {

    /* ぷるぷるした 表計算の 精霊 */
    slime: function (b, t, col, acc, bl, a) {
      var s = Math.sin(t * 2.6) * 1.3 + a.w * 3 - a.l * 3.4, r = ramp(col);
      b.group(r, 9, function (m) {
        m.E(24, 33 - s * 0.3, 16 + s, 10.5 - s);
        m.E(24, 26 + s * 0.3, 11 + s * 0.5, 10 - s * 0.6);
        m.P([[19.5, 19], [24, 9 + s * 1.5], [28.5, 19]]);
        m.E(24, 40.5, 17 + s, 3.6);
      });
      var ey = 27 + Math.round(s * 0.4), i;
      for (i = 0; i < 2; i++) {
        var ex = i ? 28 : 17;
        if (bl) b.rect(ex, ey + 2, 3, 1, DARK); else { b.rect(ex, ey, 3, 5, DARK); b.set(ex, ey, WHITE); }
      }
      b.rect(14, ey + 5, 2, 1, "#ff9db0"); b.rect(32, ey + 5, 2, 1, "#ff9db0");
      if (a.w || a.l) b.rect(22, ey + 5, 5, 2, DARK);
      else [[22, 0], [23, 1], [24, 1], [25, 1], [26, 0]].forEach(function (q) { b.set(q[0], ey + 5 + q[1], DARK); });
      b.rect(14, 20, 3, 2, WHITE); b.rect(13, 22, 1, 2, WHITE); b.set(18, 18, WHITE);
      b.outline();
    },

    /* はばたく 夜行性モンスター */
    bat: function (b, t, col, acc, bl, a) {
      var f = a.w ? -1 : a.l ? 1 : Math.sin(t * 9), y0 = Math.round(Math.sin(t * 3) * 2 - a.w * 3 + a.l * 5) + 2;
      var r = ramp(col), wr = ramp(mix(col, "#1b1238", 0.42));
      [-1, 1].forEach(function (s) {
        function X(x) { return 24 + s * x; }
        b.group(wr, 2.6, function (m) {
          m.P([[X(4), 21 + y0], [X(21), 11 + y0 + f * 7], [X(22.5), 19 + y0 + f * 7], [X(17), 23 + y0 + f * 5],
               [X(15.5), 30 + y0 + f * 4], [X(11), 26 + y0 + f * 2], [X(8.5), 32 + y0 + f], [X(4), 29 + y0]]);
        });
        b.line(X(6), 23 + y0, X(20), 13 + y0 + f * 7, wr[3]);
        b.line(X(6), 25 + y0, X(15), 28 + y0 + f * 4, wr[3]);
      });
      b.group(r, 5, function (m) {
        m.E(24, 27 + y0, 6.5, 8); m.E(24, 19 + y0, 6.2, 5.6);
        m.P([[18, 18 + y0], [17.5, 9 + y0], [23, 15 + y0]]); m.P([[30, 18 + y0], [30.5, 9 + y0], [25, 15 + y0]]);
      });
      b.group(ramp(mix(col, "#ffffff", 0.38)), 3, function (m) { m.E(24, 29 + y0, 3.4, 4.6); });
      [20, 26].forEach(function (ex) {
        if (bl) b.rect(ex, 19 + y0, 2, 1, DARK);
        else { b.rect(ex, 18 + y0, 2, 2, "#ffe066"); b.set(ex + (ex < 24 ? 1 : 0), 19 + y0, DARK); }
      });
      b.rect(22, 22 + y0, 4, 1, DARK); b.set(22, 23 + y0, WHITE); b.set(25, 23 + y0, WHITE);
      b.outline();
    },

    /* ふわふわ ただよう おばけ（足もとが すけている） */
    ghost: function (b, t, col, acc, bl, a) {
      var hot = a.w || a.l, y0 = Math.round(Math.sin(t * 2) * 2.5) + 1, arm = hot ? -3 : Math.sin(t * 3) * 1.5;
      var r = ramp(mix(col, "#ffffff", 0.3), "#3a3f86", "#ffffff"), ink = P.C("#2a2f66");
      b.group(r, 10, function (m) {
        m.E(24, 18 + y0, 13, 12);
        m.F(function (x, y) { return x >= 11 && x < 37 && y >= 18 + y0 && y < 38 + y0 + Math.sin(x * 0.8 + t * 4) * 2.2; });
        m.E(9.5, 27 + y0 + arm, 4, 3); m.E(38.5, 27 + y0 + (hot ? arm : -arm), 4, 3);
      });
      [19, 29].forEach(function (ex) {
        if (bl) b.rect(ex - 2, 18 + y0, 4, 1, ink);
        else { b.ell(ex, 18 + y0, 2.2, 3.2, ink); b.set(ex - 1, 16 + y0, hot ? "#ff5a6a" : "#9ff0ff"); }
      });
      b.ell(24, 26 + y0, hot ? 2.6 : 1.8, hot ? 3.2 : 2.3, ink);
      b.rect(15, 22 + y0, 2, 1, "#ffb3c8"); b.rect(31, 22 + y0, 2, 1, "#ffb3c8");
      b.outline(ink);
      for (var y = 32 + y0; y < SIZE; y++) for (var x = 0; x < SIZE; x++) if (bay(x, y) < (y - 31 - y0) / 9) b.px[y * SIZE + x] = null;
    },

    /* とぐろを 巻いた ヘビ */
    snake: function (b, t, col, acc, bl, a) {
      var sw = Math.sin(t * 2) * 1.5, hx = Math.round(20 + sw - a.l * 5 + a.w * 3), hy = Math.round(13 + a.l * 7 - a.w * 2);
      var r = ramp(col), rb = ramp(mix(col, acc, 0.6)), i;
      b.group(r, 2.5, function (m) { m.S(36, 39, 43, 34, 3.6); m.S(43, 34, 44.5, 29, 2.4); });
      b.group(r, 5, function (m) { m.E(24, 39, 15, 5.6); });
      for (i = 0; i < 8; i++) { over(b, 11 + i * 4, 42, rb[3]); over(b, 12 + i * 4, 42, rb[3]); over(b, 12 + i * 4, 43, rb[2]); }
      b.group(r, 5, function (m) { m.E(25, 33, 11.5, 5); });
      for (i = 0; i < 6; i++) { over(b, 15 + i * 4, 35, rb[3]); over(b, 16 + i * 4, 35, rb[3]); over(b, 16 + i * 4, 36, rb[2]); }
      b.group(r, 4, function (m) { m.S(30, 31, hx + 4, hy + 5, 8); });
      for (i = 0; i < 4; i++) { var k = i / 4; over(b, 30 + (hx + 4 - 30) * k - 3, 30 + (hy + 5 - 31) * k, rb[3]); over(b, 30 + (hx + 4 - 30) * k - 2, 30 + (hy + 5 - 31) * k, rb[3]); }
      b.group(r, 4.5, function (m) { m.E(hx, hy, 7, 5.6); m.E(hx - 5, hy + 1.6, 4.6, 3.6); });
      [[26, 30], [20, 32], [32, 34], [18, 38], [30, 39]].forEach(function (q) { over(b, q[0], q[1], acc); over(b, q[0] + 1, q[1], acc); over(b, q[0], q[1] + 1, acc); });
      if (bl) b.rect(hx - 3, hy - 1, 3, 1, DARK);
      else { b.rect(hx - 3, hy - 2, 3, 3, "#ffe066"); b.rect(hx - 2, hy - 2, 1, 3, DARK); }
      b.line(hx - 5, hy - 4, hx, hy - 3, r[0]);
      b.set(hx - 9, hy + 1, r[0]);
      if (a.l) { b.rect(hx - 9, hy + 4, 7, 3, "#7a1030"); b.set(hx - 8, hy + 4, WHITE); b.set(hx - 8, hy + 5, WHITE); b.set(hx - 4, hy + 4, WHITE); b.set(hx - 4, hy + 5, WHITE); }
      else if ((t * 1.3) % 1 < 0.35 || a.w) { b.rect(hx - 12, hy + 2, 3, 1, "#ff4a6a"); b.set(hx - 13, hy + 1, "#ff4a6a"); b.set(hx - 13, hy + 3, "#ff4a6a"); }
      b.outline();
    },

    /* ハサミを かまえる カニ */
    crab: function (b, t, col, acc, bl, a) {
      var bob = Math.sin(t * 2.2) > 0 ? 1 : 0, cl = a.w ? -1.8 : a.l ? 1.4 : Math.sin(t * 3.2), dy = -9 - a.w * 5 + a.l * 4;
      var r = ramp(col), rd = ramp(mix(col, "#1b1238", 0.3));
      b.group(rd, 2, function (m) {
        [-1, 1].forEach(function (s) {
          m.S(24 + s * 10, 36, 24 + s * 17, 41, 2.4); m.S(24 + s * 17, 41, 24 + s * 19, 45, 2);
          m.S(24 + s * 8, 38, 24 + s * 13, 44, 2.4); m.S(24 + s * 5, 39, 24 + s * 8, 45, 2.2);
        });
      });
      b.group(rd, 2.5, function (m) { [-1, 1].forEach(function (s) { m.S(24 + s * 11, 32, 24 + s * 17, 38 + dy, 3.6); }); });
      b.group(r, 5.5, function (m) { m.E(24, 34 + bob, 13, 8); });
      [[17, 30], [24, 28], [31, 30], [21, 33], [28, 33]].forEach(function (q) { over(b, q[0], q[1] + bob, acc); over(b, q[0] + 1, q[1] + bob, acc); });
      [-1, 1].forEach(function (s) {
        function X(x) { return 24 + s * x; }
        b.group(r, 3, function (m) {
          m.E(X(18), 37 + dy, 5, 4.4);
          m.P([[X(22), 35 + dy], [X(20), 28 - cl * 1.5 + dy], [X(15), 33 + dy]]);
          m.P([[X(21), 37 + dy], [X(23.5), 31 + cl + dy], [X(18), 34 + dy]]);
        });
        var ex = s < 0 ? 18 : 27;
        b.rect(ex + 1, 25 + bob, 1, 4, r[1]);
        b.rect(ex, 22 + bob, 3, 3, WHITE);
        if (bl) b.rect(ex, 23 + bob, 3, 1, r[1]); else b.set(ex + 1, 23 + bob, DARK);
      });
      b.rect(22, 37 + bob, 5, 1, r[0]);
      b.outline();
    },

    /* 8本足の クモ */
    spider: function (b, t, col, acc, bl, a) {
      var r = ramp(col), rd = ramp(mix(col, "#1b1238", 0.35)), up = a.w * 6 + a.l * 3, br = Math.sin(t * 2) > 0 ? 1 : 0;
      var KN = [[13, 22], [18, 26], [19, 33], [14, 38]], FT = [[19, 35], [22, 41], [21, 45], [15, 45]], HIP = [[6, 31], [7, 33], [7, 35], [6, 37]];
      b.group(rd, 1.8, function (m) {
        [-1, 1].forEach(function (s) {
          for (var i = 0; i < 4; i++) {
            var kx = 24 + s * KN[i][0], ky = KN[i][1] + Math.sin(t * 4 + i * 1.3 + (s > 0 ? 1 : 0)) * 0.8 - (i === 0 ? up : 0);
            var fx = 24 + s * FT[i][0], fy = FT[i][1] - (i === 0 ? up * 1.6 : 0);
            m.S(24 + s * HIP[i][0], HIP[i][1], kx, ky, 2.3); m.S(kx, ky, fx, fy, 2);
          }
        });
      });
      b.group(r, 6, function (m) { m.E(24, 21 - br, 11, 10); });
      b.map(22, 16 - br, ["11111", "01110", "00100", "01110", "11111"], acc);
      b.group(r, 4, function (m) { m.E(24, 34, 8, 6.6); });
      [20, 25].forEach(function (ex) {
        if (bl) b.rect(ex, 33, 3, 1, DARK); else { b.rect(ex, 32, 3, 3, WHITE); b.set(ex + 1, 33, DARK); }
      });
      [[18, 31], [29, 31], [21, 30], [26, 30]].forEach(function (q) { b.set(q[0], q[1], "#ff5a6a"); });
      b.set(22, 38, WHITE); b.set(25, 38, WHITE); b.set(22, 39, WHITE); b.set(25, 39, WHITE); b.rect(23, 38, 2, 1, r[0]);
      b.outline();
    },

    /* こけむした 岩の 巨人（むねに Σ の しるし、頭に 花） */
    golem: function (b, t, col, acc, bl, a) {
      var hot = a.w || a.l, br = Math.sin(t * 1.8) > 0 ? 1 : 0, p = hot ? 1 : 0.5 + 0.5 * Math.sin(t * 3), ar = Math.round(a.w * 8) - a.l * 2;
      var r = ramp(col), rd = ramp(mix(col, "#1b1238", 0.25)), moss = ramp("#5fa04e");
      b.group(rd, 3, function (m) { m.R(14, 35, 8, 10); });
      b.group(rd, 3, function (m) { m.R(26, 35, 8, 10); });
      b.group(r, 3.5, function (m) { m.R(4, 19 + br, 8, 13); m.E(8, 35 + br, 5.4, 5); });
      b.group(r, 3.5, function (m) { m.R(36, 19 + br - ar, 8, 13); m.E(40, 35 + br - ar, 5.4, 5); });
      b.group(r, 4, function (m) { m.R(11, 18 + br, 26, 18); });
      b.group(r, 3.5, function (m) { m.R(16, 7 + br, 16, 12); });
      b.group(moss, 2, function (m) {
        m.F(function (x, y) {
          var k = hsh(x | 0) % 4;
          return (x >= 15 && x < 33 && y >= 6 + br && y < 9 + br + k) ||
                 ((x >= 3 && x < 13) && y >= 18 + br && y < 20 + br + k) ||
                 (x >= 11 && x < 37 && y >= 17 + br && y < 19 + br + k % 3);
        });
      }, 1.2);
      b.rect(19, 12 + br, 10, 3, "#0d1020");
      var gw = bl ? 0 : 6 + Math.round(p * 2);
      b.rect(24 - gw / 2, 13 + br, gw, 1, hot ? "#ffffff" : mix(acc, "#aaffff", 0.6));
      b.map(22, 24 + br, ["11111", "01000", "00100", "01000", "11111"], hot ? "#ffffff" : mix("#2fb8c8", "#aaffff", p));
      b.line(30, 22 + br, 33, 27 + br, r[0]); b.line(33, 27 + br, 32, 31 + br, r[0]); b.line(14, 24 + br, 16, 28 + br, r[0]);
      b.line(24, 6 + br, 24, 3 + br, "#4f9a4a"); b.set(23, 4 + br, "#7fd06a"); b.set(25, 3 + br, "#7fd06a");
      b.rect(23, 1 + br, 3, 2, WHITE); b.set(24, 1 + br, "#ffd24a");
      b.outline();
    },

    /* とんがり帽子の 魔導士 */
    wizard: function (b, t, col, acc, bl, a) {
      var hot = a.w || a.l, bob = Math.round(Math.sin(t * 2) * 1.5) + 1, p = hot ? 1 : 0.5 + 0.5 * Math.sin(t * 3), raise = Math.round(a.w * 7 + a.l * 7);
      var r = ramp(col), rd = ramp(mix(col, "#1b1238", 0.32)), sy = Math.max(5, 14 + bob - raise);
      b.rect(39, sy + 3, 1, 41 - sy, "#b9864a"); b.rect(40, sy + 3, 1, 41 - sy, "#7a5228");
      b.group(r, 6, function (m) { m.P([[13, 45], [18, 25 + bob], [30, 25 + bob], [35, 45]]); });
      for (var x = 14; x < 35; x++) over(b, x, 43, acc);
      b.group(r, 3.5, function (m) { m.E(14, 31 + bob, 4, 5.5); m.E(35, 30 + bob - raise * 0.5, 4.5, 5); });
      b.rect(37, 31 + bob - raise * 0.5, 3, 2, "#f2c9a0");
      b.ell(24, 21 + bob, 6.4, 5.2, "#1b1238");
      [21, 26].forEach(function (ex) {
        if (bl) b.rect(ex, 21 + bob, 2, 1, acc); else b.rect(ex, 20 + bob, 2, 2, hot ? "#ffffff" : acc);
      });
      b.group(ramp("#e6e6f2", "#3a3f86", "#ffffff"), 3, function (m) { m.P([[19.5, 24 + bob], [28.5, 24 + bob], [24, 34 + bob]]); });
      b.group(r, 4, function (m) { m.P([[15, 18 + bob], [21, 9 + bob], [26, 2 + bob], [27.5, 9 + bob], [33, 18 + bob]]); });
      for (x = 17; x < 32; x++) { over(b, x, 15 + bob, acc); over(b, x, 16 + bob, mix(acc, "#1b1238", 0.3)); }
      b.group(rd, 2.6, function (m) { m.E(24, 18.5 + bob, 13, 2.6); });
      b.ell(40, sy, 3.3, 3.3, mix(acc, "#ffffff", p * 0.7)); b.set(39, sy - 1, WHITE); b.set(38, sy - 1, WHITE);
      b.outline();
    },

    /* つばさを 広げた ドラゴン */
    dragon: function (b, t, col, acc, bl, a) {
      var f = Math.sin(t * 4) * 2 - a.w * 3, hx = Math.round(15 - a.l * 3 + a.w * 3), hy = Math.round(17 + a.l * 3 - a.w * 3), jaw = a.l ? 3 : 0;
      var r = ramp(col), rd = ramp(mix(col, "#1b1238", 0.4)), rb = ramp(mix(col, "#fff3c4", 0.6)), bone = ramp("#f0e6c8");
      b.group(rd, 2.6, function (m) {
        m.P([[27, 25], [40, 5 + f], [46, 9 + f], [43, 14 + f], [46, 20 + f], [41, 22 + f], [42, 29], [34, 30]]);
        m.P([[20, 25], [25, 8 + f], [30, 12 + f], [30, 25]]);
      });
      b.line(29, 25, 40, 7 + f, rd[3]); b.line(31, 26, 44, 19 + f, rd[3]);
      b.group(r, 3, function (m) { m.S(36, 38, 43, 41, 6); m.S(43, 41, 45.5, 35, 3.6); });
      b.rect(45, 31, 2, 2, acc); b.set(46, 30, acc);
      b.group(rd, 3, function (m) { m.E(18, 42, 4.6, 3.2); m.E(32, 42, 5, 3.2); });
      b.group(r, 7, function (m) { m.E(27, 32, 12, 10.6); });
      b.group(rb, 4, function (m) { m.E(22.5, 35, 6.4, 7.4); });
      for (var y = 30; y < 42; y += 3) for (var x = 16; x < 30; x++) if (b.px[y * SIZE + x] && b.px[y * SIZE + x] !== r[0]) { /* はらの しま */ if (Math.pow((x - 22.5) / 6, 2) + Math.pow((y - 35) / 7, 2) < 1) b.set(x, y, rb[1]); }
      [[30, 21], [34, 23], [37, 27]].forEach(function (q) { b.rect(q[0], q[1], 2, 2, acc); b.set(q[0] + 1, q[1] - 1, acc); });
      b.group(r, 4.5, function (m) { m.S(22, 27, hx + 4, hy + 4, 9); });
      if (jaw) { b.group(r, 2.4, function (m) { m.E(hx - 5, hy + 6 + jaw, 4.6, 2.3); }); b.rect(hx - 9, hy + 4, 8, 3, "#7a1030"); }
      b.group(r, 4.5, function (m) { m.E(hx + 1, hy, 7.5, 6); m.E(hx - 6, hy + 2, 5, 3.8); });
      b.group(bone, 2, function (m) { m.P([[hx + 3, hy - 5], [hx + 8, hy - 12], [hx + 7, hy - 4]]); m.P([[hx - 1, hy - 5], [hx + 2, hy - 11], [hx + 2, hy - 5]]); });
      if (bl) b.rect(hx - 3, hy - 1, 3, 1, DARK); else { b.rect(hx - 3, hy - 2, 3, 3, "#ffe066"); b.rect(hx - 2, hy - 2, 1, 3, DARK); }
      b.line(hx - 5, hy - 4, hx, hy - 3, r[0]);
      b.set(hx - 10, hy + 1, r[0]);
      b.set(hx - 9, hy + 5, WHITE); b.set(hx - 6, hy + 5, WHITE); b.set(hx - 3, hy + 5, WHITE);
      b.set(15, 44, WHITE); b.set(17, 44, WHITE); b.set(30, 44, WHITE); b.set(32, 44, WHITE);
      b.outline();
    },

    /* ツノと マントの 魔王 */
    demon: function (b, t, col, acc, bl, a) {
      var hot = a.w || a.l, bob = Math.round(Math.sin(t * 1.6) * 1.2) + 1, p = hot ? 1 : 0.5 + 0.5 * Math.sin(t * 3), up = a.w * 6 + a.l * 2;
      var r = ramp(col), cape = ramp(mix(col, "#120a24", 0.62)), bone = ramp("#e8dcc0");
      b.group(cape, 5, function (m) {
        m.P([[5, 45], [10, 21 + bob], [24, 17 + bob], [38, 21 + bob], [43, 45], [38, 42], [34, 45], [29, 42], [24, 45], [19, 42], [14, 45], [10, 42]]);
      });
      b.group(bone, 2, function (m) { m.P([[11, 23 + bob], [7, 15 + bob], [16, 21 + bob]]); m.P([[37, 23 + bob], [41, 15 + bob], [32, 21 + bob]]); });
      b.group(r, 5, function (m) { m.P([[17, 45], [18, 25 + bob], [30, 25 + bob], [31, 45]]); });
      [-1, 1].forEach(function (s) {
        b.group(r, 3, function (m) { m.S(24 + s * 7, 27 + bob, 24 + s * 14, 35 + bob - up * 1.6, 5); m.E(24 + s * 15, 36 + bob - up * 1.6, 3.6, 3.2); });
        b.set(24 + s * 17, 38 + bob - up * 1.6, WHITE); b.set(24 + s * 15, 39 + bob - up * 1.6, WHITE);
      });
      b.group(r, 5, function (m) { m.E(24, 17 + bob, 7.6, 7); });
      [-1, 1].forEach(function (s) {
        function X(x) { return 24 + s * (x - 24); }
        b.group(bone, 2.2, function (m) { m.P([[X(18), 13 + bob], [X(11), 10 + bob], [X(9), 2 + bob], [X(14), 7 + bob], [X(20), 10 + bob]]); });
        var ec = hot ? "#ffffff" : acc;
        if (bl) { b.set(X(20), 17 + bob, ec); b.set(X(21), 17 + bob, ec); }
        else { b.set(X(19), 15 + bob, ec); b.set(X(20), 16 + bob, ec); b.set(X(21), 17 + bob, ec); b.set(X(20), 17 + bob, ec); b.set(X(21), 16 + bob, WHITE); b.set(X(19), 16 + bob, ec); }
      });
      b.rect(20, 21 + bob, 9, 2, "#2a0a1a");
      for (var i = 0; i < 5; i++) { b.set(20 + i * 2, 21 + bob, WHITE); if (i < 4) b.set(21 + i * 2, 22 + bob, WHITE); }
      b.ell(24.5, 31 + bob, 2.6, 2.6, "#c9a23a"); b.ell(24.5, 31 + bob, 1.6, 1.6, mix(acc, "#ffffff", p * 0.7));
      b.outline();
    }
  };

  /* ---------- 描く ---------- */
  function blinkAt(t) { return (t % 3.7) < 0.14; }

  function paint(buf, shape, paletteKey, t, pose) {
    var pal = (typeof PIXEL_PALETTES !== "undefined" && PIXEL_PALETTES[paletteKey]) || { 1: "#4fc24f", 3: "#a6e85e" };
    var a = pose || A0;
    buf.clear();
    (SHAPES[shape] || SHAPES.slime)(buf, t, pal[1], pal[3], blinkAt(t) && !a.w && !a.l, a);
  }

  var still = null;
  /* 動かない 1枚。px ピクセルの 正方形で 表示する（画面の こまかさに 合わせて くっきり 描く） */
  function draw(canvas, shape, paletteKey, px) {
    if (!still) still = new P.Buf(SIZE, SIZE);
    paint(still, shape, paletteKey, 1.2);
    var cv = still.render();
    var dpr = window.devicePixelRatio || 1;
    var F = Math.max(1, Math.ceil(px * dpr / SIZE));
    canvas.width = canvas.height = SIZE * F;
    canvas.style.width = canvas.style.height = px + "px";
    canvas.style.imageRendering = "auto";
    var ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(cv, 0, 0, canvas.width, canvas.height);
  }

  /* ---------- こうげきの エフェクト ----------
   * at：こうげきを はじめてからの 秒。0〜0.2 ため、0.2〜 こうげき、0.32 で 命中。
   * o：{ cx, cy（モンスターの 中心）, feet（足もとの 高さ）, W, H, col, acc } すべて 背景の ドット単位 */
  var STYLE = { slime: "slam", bat: "rings", ghost: "blank", snake: "bite", crab: "pinch", spider: "web",
                golem: "quake", wizard: "beam", dragon: "fire", demon: "delete" };
  var FX_END = 0.85;

  function cone(ctx, o, at, cols, core) {
    var y0 = o.cy - 4, fl = (at * 24 | 0) % 2;
    for (var y = y0; y < o.H; y++) {
      var hw = 2 + (y - y0) * 0.6 + (cols.length > 2 ? Math.sin(y * 0.9 + at * 40) * 1.5 : 0);
      ctx.fillStyle = cols[(y + fl) % 2]; ctx.fillRect(Math.round(o.cx - hw), y, Math.round(hw * 2), 1);
      ctx.fillStyle = core; ctx.fillRect(Math.round(o.cx - hw * 0.32), y, Math.max(1, Math.round(hw * 0.64)), 1);
    }
  }
  function slashX(ctx, o, u, col) {
    ctx.fillStyle = col;
    var n = Math.round(Math.min(o.W, o.H) * 0.8);
    for (var s = -1; s <= 1; s += 2) for (var i = 0; i < n * u; i++) {
      var w = Math.max(1, 3 - Math.abs(i - n / 2) / (n / 5) | 0);
      ctx.fillRect(Math.round(o.cx + s * (i - n / 2)), Math.round(o.cy - n / 2 + i), w, w);
    }
  }

  function fx(ctx, shape, at, o) {
    var st = STYLE[shape] || "slam", i, u, r, x, y;
    if (st === "slam" && at > 0.24 && at < 0.55) {
      for (i = 0; i < 7; i++) {
        ctx.fillStyle = i % 2 ? P.css(mix(o.col, "#ffffff", 0.5)) : P.css(P.C(o.col));
        ctx.fillRect(Math.round(o.cx - 30 + i * 10 + hsh(i) % 5), Math.round(o.feet - (at - 0.24) * 80 * (1 + i % 3 * 0.5)), 2, 2);
      }
    }
    if (st === "rings" && at > 0.18) for (i = 0; i < 3; i++) {
      r = (at - 0.18 - i * 0.08) * 150;
      if (r > 4 && r < 110) P.ring(ctx, o.cx, o.cy + 6, r, r * 0.6, i % 2 ? "#c9b4ff" : "#f4ecff", r < 50 ? 2 : 1);
    }
    if (st === "blank" && at > 0.22 && at < 0.56) {
      u = (at - 0.22) / 0.34;
      var w = 14 + u * o.W * 1.1, h = 8 + u * o.H * 1.1;
      ctx.fillStyle = "#ffffff"; ctx.globalAlpha = 1 - u * 0.6;
      ctx.fillRect(Math.round(o.cx - w / 2), Math.round(o.cy - h / 2), Math.round(w), Math.round(h));
      ctx.globalAlpha = 1;
    }
    if (st === "bite" && at > 0.18 && at < 0.6) {
      u = Math.min(1, (at - 0.18) / 0.14);
      var gap = (1 - u) * 26 + 1;
      for (i = -2; i <= 2; i++) for (y = 0; y < 14; y++) {
        var hw = (14 - y) * 0.42;
        ctx.fillStyle = y < 3 ? "#ffd0da" : "#ffffff";
        ctx.fillRect(Math.round(o.cx + i * 12 - hw), Math.round(o.cy - gap - 14 + y), Math.round(hw * 2) + 1, 1);
        ctx.fillRect(Math.round(o.cx + i * 12 + 6 - hw), Math.round(o.cy + gap + 14 - y), Math.round(hw * 2) + 1, 1);
      }
    }
    if (st === "pinch" && at > 0.22 && at < 0.56) slashX(ctx, o, Math.min(1, (at - 0.22) / 0.1), "#ffffff");
    if (st === "web" && at > 0.18 && at < 0.62) {
      u = Math.min(1, (at - 0.18) / 0.16);
      ctx.fillStyle = "#f4f6ff"; ctx.globalAlpha = at > 0.5 ? 1 - (at - 0.5) / 0.12 : 1;
      var R = Math.max(o.W, o.H) * 0.7 * u;
      for (i = 0; i < 10; i++) { var an = i / 10 * 6.283 + 0.2; for (r = 3; r < R; r++) ctx.fillRect(Math.round(o.cx + Math.cos(an) * r), Math.round(o.cy + Math.sin(an) * r * 0.8), 1, 1); }
      for (i = 1; i <= 3; i++) if (R > i * 12) P.ring(ctx, o.cx, o.cy, i * 12, i * 12 * 0.8, "#f4f6ff", 1);
      ctx.globalAlpha = 1;
    }
    if (st === "quake" && at > 0.22) for (i = 0; i < 2; i++) {
      r = (at - 0.22 - i * 0.1) * 200;
      if (r > 5 && r < 140) P.ring(ctx, o.cx, o.feet, r, r * 0.15, i ? "#ffe9b0" : "#ffffff", 2);
    }
    if (st === "beam" && at > 0.2 && at < 0.56) cone(ctx, o, at, [P.css(P.C(o.acc)), P.css(mix(o.acc, "#ffffff", 0.5))], "#ffffff");
    if (st === "fire" && at > 0.2 && at < 0.58) {
      cone(ctx, { cx: o.cx - 8, cy: o.cy - 2, H: o.H }, at, ["#ff7a2a", "#ffb03b", "#ff5d3b"], "#fff0a0");
      for (i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? "#ffd23b" : "#ff7a2a"; ctx.fillRect(Math.round(o.cx - 8 + (hsh(i + (at * 20 | 0)) % 40) - 20), Math.round(o.cy + hsh(i * 7 + (at * 20 | 0)) % (o.H - o.cy | 0 || 1)), 1, 1); }
    }
    if (st === "delete" && at > 0.2 && at < 0.6) {
      ctx.fillStyle = "#12041a"; ctx.globalAlpha = 0.55; ctx.fillRect(0, 0, o.W, o.H); ctx.globalAlpha = 1;
      slashX(ctx, o, Math.min(1, (at - 0.2) / 0.12), "#ff3a4a");
    }
    /* 命中：ふちが 赤く 光る */
    if (at >= 0.32 && at < FX_END) {
      var al = 1 - (at - 0.32) / (FX_END - 0.32);
      ctx.fillStyle = "#ff2a3a";
      for (y = 0; y < o.H; y++) for (x = 0; x < o.W; x++) {
        var e = Math.min(x, y, o.W - 1 - x, o.H - 1 - y);
        if (e < 9 && bay(x, y) < (1 - e / 9) * al) ctx.fillRect(x, y, 1, 1);
      }
    }
  }

  /* ---------- こちらの こうげきの エフェクト（正解したとき） ----------
   * kind: slash（剣）/ bolt（いなずま）/ fire（ごうか）/ ice（ふぶき）/ meteor（りゅうせい）/ special（ひっさつわざ）
   * at：はじめてからの 秒。o：{ cx, cy, feet, W, H, color（剣の色）, crit } すべて 背景の ドット単位 */
  var PLAYER_FX_DUR = { slash: 0.5, bolt: 0.55, fire: 0.65, ice: 0.6, meteor: 0.75, special: 1.45 };

  /* 三日月の 斬撃：a0 から a1 へ 走り、そのあと 点々で 消える */
  function crescent(ctx, cx, cy, R, a0, a1, at, col, core) {
    var u = Math.min(1, at / 0.1), fade = at > 0.14 ? (at - 0.14) / 0.2 : 0;
    if (fade >= 1) return;
    var n = Math.ceil(R * Math.abs(a1 - a0) * 1.6);
    for (var i = 0; i <= n * u; i++) {
      var k = i / n, a = a0 + (a1 - a0) * k, th = Math.sin(k * Math.PI) * 4 + 1;
      for (var r = 0; r < th; r++) {
        var x = Math.round(cx + Math.cos(a) * (R - r)), y = Math.round(cy + Math.sin(a) * (R - r));
        if (fade && bay(x, y) < fade) continue;
        ctx.fillStyle = r < 1 || r > th - 2 ? col : core;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
  /* 命中の 星形の ひかり */
  function starburst(ctx, cx, cy, u, big, cols) {
    if (u < 0 || u > 1) return;
    var len = (big ? 12 : 7) + u * (big ? 14 : 8), inner = u * (big ? 9 : 5);
    for (var i = 0; i < 8; i++) {
      var a = i * Math.PI / 4 + 0.2, l = i % 2 ? len * 0.6 : len;
      for (var r = inner; r < l; r++) {
        var x = Math.round(cx + Math.cos(a) * r), y = Math.round(cy + Math.sin(a) * r);
        if (bay(x, y) < u * 0.9) continue;
        ctx.fillStyle = r < l * 0.5 ? cols[0] : cols[1];
        ctx.fillRect(x, y, i % 2 ? 1 : 2, i % 2 ? 1 : 2);
      }
    }
    if (u < 0.45) { ctx.fillStyle = "#ffffff"; ctx.fillRect(cx - 2, cy - 2, 5, 5); }
  }
  function diamond(ctx, cx, cy, r, col, core) {
    for (var y = -r; y <= r; y++) {
      var w = r - Math.abs(y);
      ctx.fillStyle = col; ctx.fillRect(Math.round(cx - w * 0.5), Math.round(cy + y), Math.max(1, Math.round(w)), 1);
      if (w > 1.5) { ctx.fillStyle = core; ctx.fillRect(Math.round(cx - w * 0.5) + 1, Math.round(cy + y), 1, 1); }
    }
  }
  function streak(ctx, x0, y0, x1, y1, u, cols, th) {
    var n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)));
    for (var i = Math.max(0, Math.floor(n * (u - 0.55))); i <= n * Math.min(1, u); i++) {
      var k = i / n, tail = (n * Math.min(1, u) - i) / (n * 0.55);
      if (bay(i, i * 3) < tail * 0.9) continue;
      ctx.fillStyle = tail < 0.25 ? "#ffffff" : cols[tail < 0.6 ? 0 : 1];
      var w = Math.max(1, Math.round(th * (1 - tail * 0.7)));
      ctx.fillRect(Math.round(x0 + (x1 - x0) * k), Math.round(y0 + (y1 - y0) * k), w, w);
    }
  }

  function playerFx(ctx, kind, at, o) {
    var cx = o.cx, cy = o.cy, i, x, y, u;
    var c0 = o.color || "#ffd23b";
    if (kind === "slash") {
      crescent(ctx, cx + 4, cy + 2, 22, -2.5, 0.5, at, c0, "#ffffff");
      if (o.crit) crescent(ctx, cx - 4, cy + 2, 22, Math.PI + 2.5, Math.PI - 0.5, at - 0.08, "#ffffff", "#fff3c4");
    } else if (kind === "bolt") {
      if (at < 0.34) {
        var seed = (at * 22) | 0, px = cx + (hsh(seed) % 9) - 4, py = 0, segs = 7;
        for (i = 1; i <= segs; i++) {
          var nx = i === segs ? cx : cx + (hsh(seed * 7 + i) % 17) - 8, ny = Math.round(cy * i / segs);
          var n = Math.max(1, ny - py);
          for (var j = 0; j <= n; j++) {
            x = Math.round(px + (nx - px) * j / n); y = py + j;
            ctx.fillStyle = "#fff27a"; ctx.fillRect(x - 1, y, 3, 1);
            ctx.fillStyle = "#ffffff"; ctx.fillRect(x, y, 1, 1);
          }
          if (i === 3 || i === 5) for (j = 0; j < 7; j++) { ctx.fillStyle = "#6ee7ff"; ctx.fillRect(nx + (i === 3 ? j : -j), ny + j, 1, 1); }
          px = nx; py = ny;
        }
        ctx.fillStyle = "#ffffff"; ctx.globalAlpha = 0.5; ctx.fillRect(cx - 7, cy - 3, 15, 7); ctx.globalAlpha = 1;
      }
    } else if (kind === "fire") {
      var env = at < 0.12 ? at / 0.12 : at > 0.42 ? Math.max(0, 1 - (at - 0.42) / 0.2) : 1;
      for (x = -15; x <= 15; x++) {
        var hgt = (1 - Math.abs(x) / 15) * (30 + Math.sin(x * 1.3 + at * 34) * 6 + Math.sin(x * 0.6 - at * 20) * 4) * env;
        for (y = 0; y < hgt; y++) {
          var f = y / hgt, core = Math.abs(x) / 15 + f;
          if (f > 0.7 && bay(cx + x, y + ((at * 30) | 0)) < (f - 0.7) * 3) continue;
          ctx.fillStyle = core < 0.45 ? "#fff6c0" : core < 0.8 ? "#ffd23b" : core < 1.15 ? "#ff9d3b" : "#ff5d3b";
          ctx.fillRect(cx + x, Math.round(o.feet - y), 1, 1);
        }
      }
    } else if (kind === "ice") {
      if (at < 0.16) {
        u = at / 0.16;
        for (i = 0; i < 6; i++) { var a = i * Math.PI / 3 - 0.5; diamond(ctx, cx + Math.cos(a) * 40 * (1 - u), cy + Math.sin(a) * 30 * (1 - u), 4, "#6ee7ff", "#ffffff"); }
      } else if (at < 0.5) {
        u = (at - 0.16) / 0.34;
        for (i = 0; i < 7; i++) {
          var a2 = -Math.PI + i * Math.PI / 6, len = (i % 2 ? 16 : 24) * Math.min(1, u * 3);
          for (var r = 0; r < len; r++) {
            x = Math.round(cx + Math.cos(a2) * r); y = Math.round(o.feet + Math.sin(a2) * r);
            if (u > 0.6 && bay(x, y) < (u - 0.6) * 2.5) continue;
            var w = Math.max(1, Math.round((1 - r / len) * 4));
            ctx.fillStyle = r > len - 3 ? "#ffffff" : i % 2 ? "#b8f3ff" : "#6ee7ff";
            ctx.fillRect(x - (w >> 1), y, w, 1);
          }
        }
        P.ring(ctx, cx, cy + 4, 8 + u * 26, (8 + u * 26) * 0.5, "#b8f3ff", u < 0.5 ? 2 : 1);
      }
    } else if (kind === "meteor") {
      for (i = 0; i < 4; i++) {
        var t0 = i * 0.085, ox = (i - 1.5) * 9, oy = (i % 2) * 5 - 2;
        u = (at - t0) / 0.2;
        if (u > 0 && u < 1.55) streak(ctx, cx + ox + 52, cy + oy - 58, cx + ox, cy + oy, u, [i % 2 ? "#ff5d7a" : "#c79bff", "#7a4ad0"], 3);
        if (u >= 1 && u < 2.2) P.ring(ctx, cx + ox, cy + oy, 3 + (u - 1) * 9, 2 + (u - 1) * 6, i % 2 ? "#ffd23b" : "#ffffff", 1);
      }
    } else if (kind === "special") {
      var S = [[-1, -1, 1, 1, "#ffd23b"], [1, -1, -1, 1, "#6ee7ff"], [-1.2, 0, 1.2, 0, "#ff5d7a"], [0, -1.2, 0, 1.2, "#6ef08c"]], L = Math.max(o.W, o.H) * 0.5;
      for (i = 0; i < 4; i++) {
        u = (at - 0.52 - i * 0.07) / 0.16;
        if (u > 0 && at < 1.0) {
          var q = S[i], n2 = Math.ceil(L * 2.4), fade = at > 0.84 ? (at - 0.84) / 0.16 : 0;
          for (var k2 = 0; k2 <= n2 * Math.min(1, u); k2++) {
            var kk = k2 / n2, th = Math.sin(kk * Math.PI) * 4 + 1;
            x = Math.round(cx + (q[0] + (q[2] - q[0]) * kk) * L); y = Math.round(cy + (q[1] + (q[3] - q[1]) * kk) * L * 0.75);
            if (fade && bay(x, y) < fade) continue;
            ctx.fillStyle = q[4]; ctx.fillRect(x - (th >> 1), y - (th >> 1), th, th);
            ctx.fillStyle = "#ffffff"; ctx.fillRect(x, y, 1, 1);
          }
        }
      }
      if (at >= 0.86) {
        u = (at - 0.86) / 0.55;
        starburst(ctx, cx, cy, u, true, ["#ffffff", "#ffd23b"]);
        for (i = 0; i < 3; i++) { var rr = (u - i * 0.12) * Math.max(o.W, o.H) * 0.75; if (rr > 2 && u < 1) P.ring(ctx, cx, cy, rr, rr * 0.7, i === 1 ? "#ffd23b" : "#ffffff", u < 0.5 ? 2 : 1); }
      }
      return;
    }
    /* 命中の ひかり（0.15秒から） */
    starburst(ctx, cx, cy, (at - 0.15) / 0.3, !!o.crit, o.crit ? ["#ffffff", "#ffd23b"] : ["#ffffff", c0]);
    if (o.crit && at > 0.15 && at < 0.5) P.ring(ctx, cx, cy, (at - 0.15) * 110, (at - 0.15) * 80, "#ffffff", 2);
  }

  return { SIZE: SIZE, SHAPES: SHAPES, paint: paint, draw: draw, fx: fx, FX_END: FX_END, playerFx: playerFx, PLAYER_FX_DUR: PLAYER_FX_DUR };
})();
