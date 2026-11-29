/* =========================================================
 * STUDY QUEST バトル背景エンジン（js/backgrounds.js）
 * 「だれも いない 世界」：人が いなくなった あとの 町を、コードで ドット絵描画する（画像ファイル不要）。
 *
 * ・空／雲／遠くの ビル／手前の 廃ビル・鉄塔・木／地面／手前の 草 を 重ね、草・雲・もや・ほたる を 動かす。
 * ・時間帯で 3つの ふんいきに 変わる：あさもや（5〜14時）／たそがれ（15〜18時）／あおい夜（19〜4時）。
 *   たしかめたい ときは URL に ?tod=dawn / dusk / night を つける。
 * ・クエストごとに 景色（廃ビルの 高さ・木・鉄塔・自販機・街灯…）が 変わる（下の VAR）。
 * ・「世界の あかり」：クエストの ★ が ふえるほど 色が もどり、自販機 → 街灯 → 遠くの 窓 の 順に ともる（setLight）。
 * ・モンスター（js/monsters_hd.js）も ここで 動かす（呼吸・まばたき・こうげきの 動きと エフェクト）。
 *   背景と モンスターの ドットの 大きさを そろえる ため、モンスターの 表示の 高さから 1ドットの 大きさを 決める。
 * ・「ひかえめ」設定（Juice.isLow）の ときは 動かさず、1枚だけ 描く。こうげきの 絵も、いちばん 見える 1コマだけを 短く 出す。
 * ========================================================= */

var StageBg = (function () {
  var P = PixelArt, mix = P.mix, css = P.css, ramp = P.ramp, bay = P.bay, hsh = P.hsh, mk = P.mk;
  var MS = MonsterHD.SIZE;

  /* ---------- 時間帯ごとの 色 ---------- */
  var TOD = {
    dawn: { sky: ["#6aa0c4", "#bdd9d2", "#fcefd0"], sun: [0.24, 0.62], sunC: "#fffef2", stars: 0, starC: "#ffffff", cloud: ["#ffffff", "#c5d9e0"],
      far: "#9bbfc6", haze: "#f5edd6", mid: "#5d8e92", leaf: "#58a066", grass: ["#7cbc6c", "#3c7c5a"], road: "#98a4a8", roadL: "#bdc7c6", fg: "#27564e",
      shaft: "#fffbe0", shaftA: 0.5, fog: "#ffffff", fogA: 0.4, part: "petal", partC: "#ffd3de", glow: 0.4 },
    dusk: { sky: ["#20285a", "#7b4a84", "#f4a672"], sun: [0.3, 0.8], sunC: "#ffe6b0", stars: 26, starC: "#ffe9d0", cloud: ["#f8ba90", "#b4648a"],
      far: "#6b5088", haze: "#eb9c7c", mid: "#322f5a", leaf: "#3c7a5e", grass: ["#40805e", "#1c3f44"], road: "#6a5f7c", roadL: "#8d7d94", fg: "#131030",
      shaft: "#ffd9a0", shaftA: 0.45, fog: "#f2b292", fogA: 0.3, part: "dust", partC: "#ffe9b8", glow: 0.85 },
    night: { sky: ["#050819", "#0f2048", "#255480"], sun: [0.76, 0.28], sunC: "#eef4ff", stars: 80, starC: "#cfe4ff", cloud: ["#31537f", "#182c52"],
      far: "#18325c", haze: "#2c5e86", mid: "#0c1936", leaf: "#17524c", grass: ["#1c4e4c", "#081e2c"], road: "#26365a", roadL: "#3b4f78", fg: "#030716",
      shaft: "#9fd0ff", shaftA: 0.2, fog: "#4f80a8", fogA: 0.22, part: "firefly", partC: "#c4ff9e", glow: 1 },
    /* まおうの城（最終決戦）は 時間に かかわらず 赤い 空 */
    doom: { sky: ["#12030c", "#3d0a18", "#8a1a22"], sun: [0.74, 0.3], sunC: "#ff5a4a", stars: 14, starC: "#ff9a8a", cloud: ["#5a1420", "#2a0810"],
      far: "#2a0a16", haze: "#6a1420", mid: "#14060e", leaf: "#3a1a2a", grass: ["#2a1420", "#12060e"], road: "#2a1a26", roadL: "#3d2a36", fg: "#080208",
      shaft: "#ff6a4a", shaftA: 0.22, fog: "#8a2a2a", fogA: 0.3, part: "ember", partC: "#ffb03b", glow: 1 }
  };

  /* いまの 時間帯。あさもや 5〜14時／たそがれ 15〜18時／あおい夜 19〜4時 */
  function timeOfDay(d) {
    var m = /[?&]tod=(dawn|dusk|night)/.exec(location.search);
    if (m) return m[1];
    var h = (d || new Date()).getHours();
    return h >= 5 && h < 15 ? "dawn" : h >= 15 && h < 19 ? "dusk" : "night";
  }

  /* ---------- 景色の ちがい（テーマ名は むかしの 背景と 同じ） ----------
   * ruinL / ruinR：左右の 廃ビルの 高さ（0〜1。0 は なし）、trees：木の 数、
   * pylon：鉄塔と 電線、vend：自販機、lamp：街灯、over：高架の 下、water：水べ、doom：赤い 空 */
  var VAR = {
    forest:  { seed: 11, trees: 4, ruinL: 0.5, ruinR: 0 },
    cave:    { seed: 12, over: 1, ruinL: 0, ruinR: 0, lamp: 1 },
    castle:  { seed: 13, ruinL: 0.95, ruinR: 0.9, lamp: 1 },
    wild:    { seed: 14, pylon: 1, ruinL: 0, ruinR: 0.35, trees: 1 },
    tower:   { seed: 15, pylon: 1, ruinL: 0.9, ruinR: 0, lamp: 1 },
    library: { seed: 16, ruinL: 0.7, ruinR: 0.6, vend: 1, trees: 1 },
    grass:   { seed: 17, trees: 2, ruinL: 0, ruinR: 0.3, vend: 1 },
    valley:  { seed: 18, ruinL: 0.95, ruinR: 0.95, trees: 1 },
    lake:    { seed: 19, water: 1, trees: 2, ruinL: 0, ruinR: 0.4, lamp: 1 },
    fort:    { seed: 20, ruinL: 0.8, ruinR: 0.8, lamp: 1 },
    temple:  { seed: 21, ruinL: 0.6, ruinR: 0.6, lamp: 1, vend: 1 },
    vault:   { seed: 22, ruinL: 0.75, ruinR: 0.4, vend: 1, lamp: 1 },
    shrine:  { seed: 23, trees: 3, ruinL: 0, ruinR: 0, lamp: 1 },
    final:   { seed: 24, ruinL: 1, ruinR: 1, doom: 1 },
    title:   { seed: 31, trees: 3, ruinL: 0.8, ruinR: 0.55, pylon: 1, vend: 1, lamp: 1 }   // タイトル画面の うしろ
  };

  /* クエストID → 背景テーマの対応表（新しいクエストを足したらここにも追記） */
  var QUEST_BG = {
    XL1: "forest", XL2: "cave", XL3: "castle", XL4: "wild", XL5: "tower", XL6: "library",
    WD1: "grass", WD2: "valley", WD3: "lake", WD4: "fort", WD5: "temple", WD6: "vault",
    FEA1: "forest", FEA2: "cave", FEA3: "castle", FEA5: "tower", FEA6: "valley", FEA7: "fort", FEA8: "vault",
    FEB1: "library"
  };

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function glowCanvas(r, col) {
    var cv = mk(r * 2 + 1, r * 2 + 1);
    P.glow(cv.getContext("2d"), r, r, r, col, 1);
    return cv;
  }

  /* ---------- 景色を 組み立てる（動かない 部分を 先に 描いておく） ----------
   * W×H：背景の ドット数、HZ：地平線の 高さ、mx：モンスターの 中心（そこは 低く あけておく） */
  function build(theme, tod, W, H, HZ, mx) {
    var cfg = VAR[theme] || VAR.grass, th = TOD[cfg.doom ? "doom" : tod] || TOD.dusk;
    var R = P.rng(cfg.seed * 97 + 5), s = { th: th, cfg: cfg, W: W, H: H, HZ: HZ, mx: mx };
    var c, x, y, i, j, col;

    /* 空 */
    s.sky = mk(W, H); c = s.sky.getContext("2d");
    var im = c.createImageData(W, H);
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      var t = Math.min(1, y / (HZ + 2));
      t = clamp(Math.floor(t * 12 + bay(x, y) * 0.95) / 12, 0, 1);
      col = t < 0.55 ? mix(th.sky[0], th.sky[1], t / 0.55) : mix(th.sky[1], th.sky[2], (t - 0.55) / 0.45);
      j = (y * W + x) * 4; im.data[j] = col[0]; im.data[j + 1] = col[1]; im.data[j + 2] = col[2]; im.data[j + 3] = 255;
    }
    c.putImageData(im, 0, 0);
    var sr = Math.max(3, Math.round(HZ * 0.1)), sx = Math.round(W * th.sun[0]), sy = Math.round(HZ * th.sun[1]);
    if (Math.abs(sx - mx) < sr + 14) sx = mx - sr - 18 >= sr + 2 ? Math.round(mx - sr - 18) : Math.round(mx + sr + 18);
    P.glow(c, sx, sy, sr * 3, th.sunC, 0.4); P.glow(c, sx, sy, sr * 1.7, th.sunC, 0.6);
    c.fillStyle = th.sunC;
    for (y = -sr; y <= sr; y++) for (x = -sr; x <= sr; x++) if (x * x + y * y <= sr * sr - 1) c.fillRect(sx + x, sy + y, 1, 1);
    if (tod === "night" || cfg.doom) {
      c.fillStyle = css(mix(th.sunC, th.sky[1], 0.45));
      c.fillRect(sx - 2, sy - 1, 2, 1); c.fillRect(sx + 1, sy + 1, 1, 1); c.fillRect(sx - 1, sy + 2, 2, 1);
    }
    s.stars = [];
    var ns = Math.round(th.stars * W * HZ / 28000 * 1.4);
    for (i = 0; i < ns; i++) s.stars.push([(R() * W) | 0, (R() * R() * (HZ - 10)) | 0, R() * 6, R() < 0.15]);

    /* 雲 */
    s.clouds = [];
    var cr = ramp(th.cloud[1], mix(th.cloud[1], th.sky[0], 0.5), P.C(th.cloud[0]));
    for (i = 0; i < 2 + ((W / 110) | 0); i++) {
      var cw = (18 + R() * 22) | 0, cb = new P.Buf(cw, 9);
      (function (cw) {
        cb.group(cr, 4, function (m) { m.E(cw / 2, 6.5, cw / 2 - 1, 2.4); for (var k = 0; k < 3; k++) m.E(5 + R() * (cw - 10), 5 - R() * 1.5, 3 + R() * 4, 2 + R() * 2); }, 0.8);
      })(cw);
      var ccv = mk(cw, 9); cb.blit(ccv.getContext("2d"), 0, 0);
      s.clouds.push({ cv: ccv, x: R() * (W + 60), y: (3 + R() * HZ * 0.42) | 0, v: 0.7 + R() * 1.1 });
    }

    /* 遠景：くずれた ビルの 列 */
    s.far = mk(W + 16, H); c = s.far.getContext("2d"); s.wins = [];
    var farC = mix(th.far, th.sky[2], 0.18), winC = mix(farC, th.sky[0], 0.35);
    for (x = -3; x < W + 16;) {
      var bw = (6 + R() * 10) | 0, bh = (HZ * (0.15 + R() * 0.45)) | 0, top = HZ + 2 - bh;
      if (R() < 0.22) { x += bw >> 1; continue; }
      var nt = 0;
      for (i = 0; i < bw; i++) {
        if (R() < 0.35) nt = R() < 0.5 ? 0 : (R() * 4) | 0;
        for (y = top + nt; y < HZ + 3; y++) {
          var hz = (y - (HZ - 16)) / 20;
          c.fillStyle = css(hz > 0 && bay(x + i, y) < hz * 0.8 ? mix(farC, th.haze, 0.6) : farC);
          c.fillRect(x + i, y, 1, 1);
        }
      }
      for (var wy = top + 5; wy < HZ - 2; wy += 3) for (var wx = 1; wx < bw - 1; wx += 2) if (R() < 0.6) {
        c.fillStyle = css(winC); c.fillRect(x + wx, wy, 1, 1);
        if (R() < 0.1) s.wins.push([x + wx, wy]);
      }
      if (R() < 0.3) { c.fillStyle = css(farC); c.fillRect(x + (bw >> 1), top - 4, 1, 4); }
      x += bw + ((R() * 3) | 0);
    }

    /* 中景 */
    var O = 16;
    s.mid = mk(W + 32, H); c = s.mid.getContext("2d");
    var midC = P.C(th.mid), midL = mix(th.mid, th.sky[2], 0.22);
    var leafR = ramp(th.leaf, mix(th.leaf, th.sky[0], 0.7), mix(th.leaf, th.sky[2], 0.55));
    var side = clamp(Math.round(W * 0.16), 10, 44);
    var lw = cfg.ruinL ? side : 0, rw = cfg.ruinR ? side : 0;
    var zL = [lw + 3, mx - 27], zR = [mx + 27, W - rw - 3], wl = zL[1] - zL[0], wr = zR[1] - zR[0];

    function ruin(x0, w, hh, seed) {
      var r2 = P.rng(seed), n2 = 0, tp = HZ + 3 - hh, a, k;
      for (a = 0; a < w; a++) {
        if (r2() < 0.3) n2 = (r2() * 6) | 0;
        c.fillStyle = css(a < 2 ? midL : midC); c.fillRect(O + x0 + a, tp + n2, 1, hh - n2 + 3);
        if (r2() < 0.12) { c.fillStyle = css(midC); c.fillRect(O + x0 + a, tp + n2 - 2 - ((r2() * 3) | 0), 1, 4); }
      }
      for (var yy = tp + 9; yy < HZ - 6; yy += 8) for (var xx = 3; xx < w - 4; xx += 7) {
        if (r2() < 0.2) continue;
        c.clearRect(O + x0 + xx, yy, 3, 4); c.fillStyle = css(midL); c.fillRect(O + x0 + xx - 1, yy + 4, 5, 1);
      }
      for (a = 0; a < w; a += 1 + ((r2() * 3) | 0)) {
        var len = (2 + r2() * r2() * hh * 0.45) | 0;
        for (k = 0; k < len; k++) { c.fillStyle = css(leafR[1 + (hsh(a * 31 + k) % 3)]); c.fillRect(O + x0 + a + (k % 5 === 4 ? 1 : 0), tp + 6 + k, 1, 1); }
      }
    }
    if (lw) ruin(-12, lw + 12, Math.round(HZ * cfg.ruinL), cfg.seed * 3 + 1);
    if (rw) ruin(W - rw, rw + 12, Math.round(HZ * cfg.ruinR), cfg.seed * 3 + 2);

    /* 高架の 下（上に 大きな かげ、両がわに 柱） */
    if (cfg.over) {
      var oh = Math.round(HZ * 0.24);
      c.fillStyle = css(midC); c.fillRect(0, 0, W + 32, oh);
      c.fillStyle = css(midL); c.fillRect(0, oh, W + 32, 1);
      c.fillStyle = css(midC);
      for (x = 4; x < W + 32; x += 14) c.fillRect(x, oh, 2, 2);
      c.fillRect(O - 4, 0, 9, HZ + 4); c.fillRect(O + W - 5, 0, 9, HZ + 4);
      c.fillStyle = css(midL); c.fillRect(O + 5, oh, 1, HZ + 4 - oh); c.fillRect(O + W - 6, oh, 1, HZ + 4 - oh);
      for (x = 0; x < W + 32; x += 1 + ((R() * 4) | 0)) {
        var vl = (R() * R() * HZ * 0.4) | 0;
        for (i = 0; i < vl; i++) { c.fillStyle = css(leafR[1 + (hsh(x * 31 + i) % 3)]); c.fillRect(x, oh + i, 1, 1); }
      }
    }

    /* 鉄塔と たるんだ 電線 */
    if (cfg.pylon && Math.max(wl, wr) > 8) {
      var tx = O + Math.round(wl >= wr ? (zL[0] + zL[1]) / 2 : (zR[0] + zR[1]) / 2), ph = Math.round(HZ * 0.84), ty = HZ + 2 - ph;
      c.fillStyle = css(midC);
      for (y = 0; y < ph; y++) {
        var hw = 1.2 + y * 0.13;
        c.fillRect(Math.round(tx - hw), ty + y, 1, 1); c.fillRect(Math.round(tx + hw), ty + y, 1, 1);
        if (y % 6 === 0) c.fillRect(Math.round(tx - hw), ty + y, Math.round(hw * 2) + 1, 1);
        else c.fillRect(Math.round(tx - hw + hw * 2 * ((y % 6) / 5)), ty + y, 1, 1);
      }
      c.fillRect(tx - 6, ty + 3, 13, 1); c.fillRect(tx - 4, ty + 9, 9, 1);
      for (x = 0; x < W + 32; x++) {
        var dk = (x - tx) / (W + 32), sag = Math.sin(clamp(Math.abs(dk) * 2.2, 0, 1) * Math.PI);
        if (Math.abs(x - tx) > 6) c.fillRect(x, Math.round(ty + 3 + sag * 7 + Math.abs(dk) * 6), 1, 1);
        if (Math.abs(x - tx) > 4) c.fillRect(x, Math.round(ty + 9 + sag * 6 + Math.abs(dk) * 4), 1, 1);
      }
    }

    /* 木と しげみ */
    function tree(tx2, by, sc, seed) {
      var r2 = P.rng(seed), w = Math.round(30 * sc), h = Math.round(24 * sc), b = new P.Buf(w, h);
      b.group(leafR, 4, function (m) { for (var k = 0; k < 8; k++) m.E(w / 2 + (r2() - 0.5) * w * 0.55, h * 0.48 + (r2() - 0.5) * h * 0.45, (4 + r2() * 4) * sc, (3 + r2() * 3) * sc); }, 1.2);
      c.fillStyle = css(midC); c.fillRect(O + tx2 - 1, by - Math.round(12 * sc), 2, Math.round(12 * sc) + 3);
      c.fillRect(O + tx2 - 2, by - Math.round(4 * sc), 1, 1);
      b.blit(c, O + tx2 - (w >> 1), by - h - Math.round(5 * sc));
    }
    for (i = 0; i < (cfg.trees || 0); i++) {
      var z = (i % 2 === 0 ? (wl >= 8 ? zL : zR) : (wr >= 8 ? zR : zL));
      if (z[1] - z[0] < 6) continue;
      tree(Math.round(z[0] + R() * (z[1] - z[0])), HZ + 2, 0.55 + R() * 0.4, cfg.seed * 7 + i);
    }
    for (i = 0; i < 2 + ((W / 45) | 0); i++) {
      var bx = (R() * (W + 32)) | 0, bw2 = (9 + R() * 9) | 0;
      if (Math.abs(bx - O - mx) < 22) continue;
      var bb = new P.Buf(bw2, 7);
      (function (bw2) { bb.group(leafR, 3, function (m) { m.E(bw2 / 2, 5.5, bw2 / 2 - 1, 2.2); m.E(bw2 * 0.35, 4, 3, 2.6); m.E(bw2 * 0.65, 4.4, 3, 2.2); }, 1.2); })(bw2);
      bb.blit(c, bx, HZ - 3);
    }

    /* 地面 */
    s.ground = mk(W, H); c = s.ground.getContext("2d");
    var g0 = P.C(th.grass[0]), g1 = P.C(th.grass[1]);
    var ry0 = HZ + 5, ry1 = Math.min(H - 4, ry0 + Math.max(11, Math.round((H - HZ) * 0.5))), rmid = Math.round((ry0 + ry1) / 2) + 1;
    var water = mix(th.sky[1], th.sky[0], 0.3);
    s.ry0 = ry0; s.ry1 = ry1;
    for (y = HZ; y < H; y++) for (x = 0; x < W; x++) {
      var gt = (y - HZ) / (H - HZ), q = Math.min(1, Math.floor(gt * 5 + bay(x, y)) / 5);
      col = mix(g0, g1, q);
      var e1 = hsh(x >> 2) % 2, e2 = hsh((x >> 2) + 99) % 2, inR = y >= ry0 + e1 && y <= ry1 - e2;
      if (inR && hsh(x * 3 + y * 131) % 9 !== 0) {
        col = P.C(th.road);
        if (y === ry0 + e1) col = P.C(th.roadL);
        else if (hsh((x >> 1) * 7 + y * 53) % 17 === 0) col = mix(th.road, g1, 0.6);
        else if (bay(x, y) < (y - rmid - 2) / 8) col = mix(th.road, g1, 0.45);
        if (y === rmid && x % 20 < 8 && hsh(x >> 2) % 5) col = mix(th.roadL, "#ffffff", 0.35);
      }
      if (cfg.water && y > HZ && y < ry0) col = y === HZ + 1 ? mix(water, th.sky[2], 0.5) : water;
      if (y === HZ) col = mix(g1, g0, 0.3);
      c.fillStyle = css(col); c.fillRect(x, y, 1, 1);
    }
    /* 水たまり */
    var zp = wr >= wl ? zR : zL;
    if (zp[1] - zp[0] >= 22) {
      var pcx = Math.round((zp[0] + zp[1]) / 2), prx = clamp(Math.round((zp[1] - zp[0]) / 3), 6, 13);
      s.puddle = [pcx, ry1 - 3, prx];
      c.fillStyle = css(water);
      for (y = -2; y <= 2; y++) for (x = -prx; x <= prx; x++) if (Math.pow(x / prx, 2) + Math.pow(y / 2, 2) <= 1) c.fillRect(pcx + x, ry1 - 3 + y, 1, 1);
    }
    /* 自販機 */
    var vendLeft = wl >= 16;
    if (cfg.vend && (wl >= 16 || wr >= 16)) {
      var vx = vendLeft ? Math.round(zL[1] - 15) : Math.round(zR[0] + 2), vy = ry0 + 2 - 22, vb = new P.Buf(14, 22);
      vb.group(ramp(mix(th.mid, "#9fb0c4", 0.42), mix(th.mid, "#000000", 0.3)), 2.5, function (m) { m.R(1, 1, 12, 20); });
      vb.rect(3, 3, 8, 7, mix(th.mid, "#000000", 0.45)); vb.rect(3, 12, 8, 1, mix(th.mid, "#000000", 0.3)); vb.rect(4, 15, 6, 3, mix(th.mid, "#000000", 0.45));
      vb.group(ramp(th.leaf), 2, function (m) { m.F(function (px, py) { return py >= 1 && py < 2 + hsh(px | 0) % 4 && px >= 1 && px < 13; }); }, 1.2);
      vb.outline(mix(th.mid, "#000000", 0.5));
      vb.blit(c, vx, vy);
      s.vend = { x: vx, y: vy };
    }
    /* 街灯 */
    var lampZone = cfg.vend && vendLeft ? zR : (wl >= 5 && (!cfg.vend || !vendLeft) && wl >= wr ? zL : zR);
    if (cfg.lamp && lampZone[1] - lampZone[0] >= 5) {
      var isR = lampZone === zR, lx = Math.round(isR ? lampZone[0] + Math.min(10, (lampZone[1] - lampZone[0]) / 2) + 3 : lampZone[1] - Math.min(10, (lampZone[1] - lampZone[0]) / 2) - 3);
      var lh = Math.round(HZ * 0.74), dir = isR ? -1 : 1;
      c.fillStyle = css(mix(th.mid, "#000000", 0.2));
      for (y = 0; y < lh; y++) c.fillRect(lx - (y > lh * 0.6 ? dir : 0), ry0 + 2 - y, 1, 1);
      var ltop = ry0 + 2 - lh, ax = lx - dir;
      c.fillRect(Math.min(ax, ax + dir * 6), ltop, 7, 1); c.fillRect(Math.min(ax + dir * 4, ax + dir * 7), ltop + 1, 4, 2);
      s.lamp = { x: ax + dir * 5, y: ltop + 3 };
    }
    /* 草・花 */
    s.tufts = [];
    for (i = 0; i < W * 0.45; i++) {
      var low = R() < 0.55, ty2 = low ? ry1 + 1 + ((R() * (H - ry1 - 1)) | 0) : HZ + ((R() * R() * 4) | 0);
      s.tufts.push({ x: (R() * W) | 0, y: Math.min(H - 1, ty2), h: (2 + R() * (low ? 4 : 2)) | 0, c: css(mix(g0, th.sky[2], R() * 0.4)),
        f: R() < 0.3 ? R() : 2, fc: ["#fff4c0", "#ffb0c8", "#bfe8ff", "#ffffff"][(R() * 4) | 0] });
    }
    for (x = 0; x < W; x += 2 + ((R() * 3) | 0)) s.tufts.push({ x: x, y: HZ, h: (2 + R() * 2) | 0, c: css(mix(g1, g0, 0.5)), f: 2 });
    /* 手前の かげ */
    s.fg = mk(W + 24, H); c = s.fg.getContext("2d"); c.fillStyle = th.fg;
    for (i = 0; i < 10 + W / 16; i++) {
      var fs = i % 2, fbx = fs ? W + 24 - R() * R() * W * 0.34 : R() * R() * W * 0.34, fh = 4 + R() * 12, lean = (R() - 0.5) * 8;
      for (j = 0; j < fh; j++) { var fu = j / fh, fw = Math.max(1, (1 - fu) * 2.4); c.fillRect(Math.round(fbx + lean * fu * fu - fw / 2), H - j, Math.ceil(fw), 1); }
    }
    /* 光の すじ・もや */
    s.shaft = mk(W, H); c = s.shaft.getContext("2d"); c.fillStyle = th.shaft;
    for (y = 0; y < HZ + 14; y++) for (x = 0; x < W; x++) {
      var su = ((x + y * 0.75) % 46 + 46) % 46, sb = [9, 0, 14, 0][(((x + y * 0.75) / 46) | 0) & 3] || 6;
      if (su < sb) {
        var sa = (1 - y / (HZ + 16)) * (1 - Math.abs(su / sb - 0.5) * 1.2), sq = Math.round(sa * 3) / 3;
        if (sq > 0) { c.globalAlpha = sq * 0.42; c.fillRect(x, y, 1, 1); }
      }
    }
    c.globalAlpha = 1;
    s.fogc = mk(W * 2, 10); c = s.fogc.getContext("2d"); c.fillStyle = th.fog;
    for (y = 0; y < 10; y++) for (x = 0; x < W * 2; x++) {
      var fd = (1 - Math.abs(y - 5) / 5) * (0.45 + 0.4 * Math.sin(x * Math.PI * 4 / W) + 0.25 * Math.sin(x * Math.PI * 14 / W + 2));
      if (bay(x, y) < fd) c.fillRect(x, y, 1, 1);
    }
    s.vendGlow = glowCanvas(14, "#cfefff"); s.lampGlow = glowCanvas(17, "#ffd98a");
    s.parts = [];
    for (i = 0; i < Math.max(8, W * H / 650); i++) s.parts.push({ x: R() * W, y: 6 + R() * (H - 8), p: R() * 7, v: 0.4 + R() });
    return s;
  }

  /* ---------- 1コマ 描く ---------- */
  function paintScene(c, s, t, p, showShadow, feet) {
    var th = s.th, W = s.W, H = s.H, HZ = s.HZ, cam = Math.sin(t * 0.13), i, q, x, y, a;
    c.globalAlpha = 1;
    c.drawImage(s.sky, 0, 0);
    for (i = 0; i < s.stars.length; i++) {
      q = s.stars[i]; a = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.9 + q[2]));
      if (a < 0.5 && !q[3]) continue;
      c.globalAlpha = a; c.fillStyle = th.starC; c.fillRect(q[0], q[1], 1, 1);
      if (q[3] && a > 0.8) { c.fillRect(q[0] - 1, q[1], 3, 1); c.fillRect(q[0], q[1] - 1, 1, 3); }
    }
    c.globalAlpha = 1;
    for (i = 0; i < s.clouds.length; i++) { q = s.clouds[i]; c.drawImage(q.cv, Math.round(((q.x + t * q.v) % (W + 70)) - 50), q.y); }
    var fx0 = Math.round(-8 + cam * 2);
    c.drawImage(s.far, fx0, 0);
    if (p >= 0.99) { c.fillStyle = "#ffdf8a"; for (i = 0; i < s.wins.length; i++) if (hsh(s.wins[i][0] * 7 + s.wins[i][1] + ((t * 0.3) | 0)) % 13) c.fillRect(s.wins[i][0] + fx0, s.wins[i][1], 1, 1); }
    c.globalAlpha = Math.min(1, th.fogA * (1.9 - p * 1.1)); c.drawImage(s.fogc, -((t * 2) % W) | 0, HZ - 14); c.globalAlpha = 1;
    c.drawImage(s.mid, Math.round(-16 + cam * 4), 0);
    c.globalAlpha = th.shaftA * (0.35 + 0.65 * p) * (0.8 + 0.2 * Math.sin(t * 0.5)); c.drawImage(s.shaft, 0, 0); c.globalAlpha = 1;
    c.globalAlpha = Math.min(1, th.fogA * (1.5 - p * 0.9)); c.drawImage(s.fogc, -((t * 4 + W * 0.6) % W) | 0, HZ - 6); c.globalAlpha = 1;
    c.drawImage(s.ground, 0, 0);
    var shine = css(mix(th.sky[2], "#ffffff", 0.3));
    if (s.cfg.water) { c.fillStyle = shine; for (i = 0; i < W / 9; i++) { c.globalAlpha = 0.35 + 0.35 * Math.sin(t * 2 + i); c.fillRect(((i * 9 + t * 2 + hsh(i) % 5) % W) | 0, HZ + 2 + (i % 3), 2 + (i & 1), 1); } c.globalAlpha = 1; }
    if (s.puddle) { c.fillStyle = shine; for (i = 0; i < 3; i++) { c.globalAlpha = 0.5 + 0.4 * Math.sin(t * 2 + i); c.fillRect((s.puddle[0] - s.puddle[2] + 3 + ((i * 6 + t * 2) % Math.max(1, s.puddle[2] * 2 - 7))) | 0, s.puddle[1] - 1 + (i % 3), 2, 1); } c.globalAlpha = 1; }
    for (i = 0; i < s.tufts.length; i++) {
      q = s.tufts[i];
      var sw = Math.round(Math.sin(t * 1.7 + q.x * 0.13) * (q.h / 3));
      c.fillStyle = q.c; c.fillRect(q.x, q.y - (q.h >> 1), 1, (q.h >> 1) + 1); c.fillRect(q.x + sw, q.y - q.h, 1, q.h >> 1 || 1);
      if (q.f < p) { c.fillStyle = q.fc; c.fillRect(q.x + sw, q.y - q.h - 1, 1, 1); }
    }
    /* 世界の あかり：自販機 → 街灯 → 遠くの 窓 */
    if (s.vend && p >= 0.6) {
      var fl = hsh((t * 10) | 0) % 23 === 0 ? 0.4 : 1, vx = s.vend.x, vy = s.vend.y;
      c.globalAlpha = fl; c.fillStyle = "#e8fbff"; c.fillRect(vx + 3, vy + 3, 8, 7);
      ["#ff6b6b", "#ffd24a", "#6bd0ff"].forEach(function (cc, k) { c.fillStyle = cc; c.fillRect(vx + 4 + k * 2, vy + 4, 1, 2); c.fillRect(vx + 4 + ((k + 1) % 3) * 2, vy + 7, 1, 2); });
      c.fillStyle = "#ffe9a0"; c.fillRect(vx + 4, vy + 15, 6, 2);
      c.globalAlpha = 0.34 * th.glow * fl; c.drawImage(s.vendGlow, vx + 7 - 14, vy + 7 - 14); c.globalAlpha = 1;
    }
    if (s.lamp && p >= 0.8) {
      c.fillStyle = "#fff3c8"; c.fillRect(s.lamp.x - 1, s.lamp.y - 1, 3, 1);
      c.globalAlpha = 0.42 * th.glow; c.drawImage(s.lampGlow, s.lamp.x - 17, s.lamp.y - 17);
      c.fillStyle = "#ffd98a"; c.globalAlpha = 0.28 * th.glow;
      for (y = -3; y <= 3; y++) for (x = -13; x <= 13; x++) if (Math.pow(x / 13, 2) + Math.pow(y / 3, 2) <= 1 && bay(x, y) < 0.8 - Math.sqrt(Math.pow(x / 13, 2) + Math.pow(y / 3, 2)) * 0.6) c.fillRect(s.lamp.x + x, s.ry0 + 6 + y, 1, 1);
      c.globalAlpha = 1;
    }
    if (showShadow) {
      c.fillStyle = "#000000"; c.globalAlpha = 0.34;
      for (y = -2; y <= 2; y++) for (x = -15; x <= 15; x++) if (Math.pow(x / 15, 2) + Math.pow(y / 2.5, 2) <= 1 && bay(x, y) < 0.8) c.fillRect(Math.round(s.mx) + x, Math.round(feet) + y, 1, 1);
      c.globalAlpha = 1;
    }
    c.drawImage(s.fg, Math.round(-12 - cam * 5), 0);
    var n = Math.floor(s.parts.length * (0.15 + 0.85 * p));
    for (i = 0; i < n; i++) {
      q = s.parts[i];
      if (th.part === "firefly") {
        a = Math.sin(t * 1.6 * q.v + q.p); if (a < 0) continue;
        x = ((q.x + Math.sin(t * 0.5 * q.v + q.p) * 10 + W) % W) | 0; y = (q.y + Math.sin(t * 0.8 * q.v + q.p * 2) * 5) | 0;
        c.globalAlpha = a; c.fillStyle = th.partC; c.fillRect(x, y, 1, 1);
        if (a > 0.6) { c.globalAlpha = a * 0.35; c.fillRect(x - 1, y, 3, 1); c.fillRect(x, y - 1, 1, 3); }
      } else if (th.part === "petal") {
        c.globalAlpha = 0.9; c.fillStyle = i % 3 ? th.partC : "#ffffff";
        c.fillRect(((q.x + t * 6 * q.v + Math.sin(t + q.p) * 4) % W) | 0, ((q.y + t * 3.5 * q.v) % H) | 0, ((t * 2 + q.p) | 0) % 2 + 1, 1);
      } else if (th.part === "ember") {
        c.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + q.p)); c.fillStyle = i % 2 ? th.partC : "#ff5d3b";
        c.fillRect(((q.x + Math.sin(t + q.p) * 5 + W) % W) | 0, ((q.y - t * 9 * q.v + H * 400) % H) | 0, 1, 1);
      } else {
        c.globalAlpha = 0.3 + 0.6 * Math.abs(Math.sin(t * 0.7 + q.p)); c.fillStyle = th.partC;
        c.fillRect(((q.x + t * 1.8 * q.v) % W) | 0, ((q.y - t * 1.1 * q.v + Math.sin(t + q.p) * 2 + H * 400) % H) | 0, 1, 1);
      }
    }
    c.globalAlpha = 1;
  }

  /* ---------- 画面との つなぎ ---------- */
  var bgCv = null, theme = "grass", light = 0.82;
  var scene = null, sceneKey = "", work = null, fxWork = null, fxCv = null, fxDirty = false;
  var enemy = null;          // { cv, shape, pal, buf }
  var fxList = [];           // こちらの こうげきの エフェクト { kind, t0, o }
  var atkT = -9, lastK = 1.75, lastTick = 0, running = false, dirty = true, geo = null;

  function isLow() { return typeof Juice !== "undefined" && Juice.isLow && Juice.isLow(); }
  function now() { return (window.performance && performance.now ? performance.now() : Date.now()) / 1000; }
  function battleShown() { var el = document.getElementById("screen-battle"); return !!el && el.classList.contains("active") && !document.hidden; }

  /* ステージの 大きさと モンスターの 位置から、背景の ドット数・地平線を 決める */
  function measure() {
    var stage = bgCv && bgCv.parentNode;
    if (!stage || !stage.clientWidth) return null;
    var ec = enemy && enemy.cv, eh = ec && !ec.classList.contains("hidden") ? ec.offsetHeight : 0;
    var k = eh ? eh / MS : lastK;
    lastK = k;
    var dpr = window.devicePixelRatio || 1, F = clamp(Math.ceil(k * dpr), 1, 5);
    var W = Math.ceil(stage.clientWidth / k), H = Math.ceil(stage.clientHeight / k);
    var feet = eh ? (ec.offsetTop + eh) / k - 4 : H * 0.74;
    var mx = eh ? (ec.offsetLeft + ec.offsetWidth / 2) / k : W * 0.55;
    var HZ = Math.round(clamp(feet - 13, H * 0.38, H - 16));
    return { k: k, F: F, W: W, H: H, HZ: HZ, feet: clamp(feet, HZ + 6, H - 3), mx: mx, shown: !!eh };
  }

  function sizeCanvas(cv, g) {
    if (cv.width !== g.W * g.F || cv.height !== g.H * g.F) { cv.width = g.W * g.F; cv.height = g.H * g.F; }
    cv.style.imageRendering = "auto";
  }

  function ensureFx() {
    if (fxCv && fxCv.parentNode) return fxCv;
    fxCv = document.getElementById("stage-fx");
    return fxCv;
  }

  function render(t) {
    var g = measure();
    if (!g) return;
    geo = g;
    var tod = timeOfDay();
    var key = [theme, tod, g.W, g.H, g.HZ, Math.round(g.mx / 3)].join("|");
    if (key !== sceneKey) {
      scene = build(theme, tod, g.W, g.H, g.HZ, g.mx);
      sceneKey = key;
      work = mk(g.W, g.H); fxWork = mk(g.W, g.H);
    }
    var ec = enemy && enemy.cv;
    var shadow = g.shown && ec && !/\b(gone|die)\b/.test(ec.className);
    paintScene(work.getContext("2d"), scene, t, light, shadow, g.feet + 1);
    sizeCanvas(bgCv, g);
    var c = bgCv.getContext("2d");
    c.imageSmoothingEnabled = false;
    c.drawImage(work, 0, 0, bgCv.width, bgCv.height);
    bgCv.style.filter = "saturate(" + (0.45 + 0.55 * light).toFixed(2) + ") brightness(" + (0.84 + 0.16 * light).toFixed(2) + ")";

    /* モンスター */
    var low = isLow(), real = now();
    /* ひかえめ：命中の 1コマ（0.36秒め）だけを LOW_HOLD 秒 出す */
    var at = low ? (real < lowUntil && real - atkT < LOW_HOLD + 0.1 ? 0.36 : -1) : t - atkT, atk = at >= 0 && at < MonsterHD.FX_END;
    if (enemy) {
      var pose = atk ? { w: at < 0.2 ? at / 0.2 : 0, l: at >= 0.2 && at < 0.5 ? 1 : 0 } : null;
      MonsterHD.paint(enemy.buf, enemy.shape, enemy.pal, t, pose);
      var src = enemy.buf.render(), E = MS * g.F;
      if (ec.width !== E || ec.height !== E) { ec.width = E; ec.height = E; }
      ec.style.imageRendering = "auto";
      var ex = ec.getContext("2d");
      ex.imageSmoothingEnabled = false;
      ex.clearRect(0, 0, E, E);
      ex.drawImage(src, 0, 0, E, E);
    }
    /* こうげきの エフェクト */
    var fc = ensureFx();
    if (fc && (atk || fxDirty || fxList.length)) {
      sizeCanvas(fc, g);
      var fw = fxWork.getContext("2d"), f2 = fc.getContext("2d");
      fw.clearRect(0, 0, g.W, g.H);
      if (atk && enemy) {
        var pal = (typeof PIXEL_PALETTES !== "undefined" && PIXEL_PALETTES[enemy.pal]) || { 1: "#4fc24f", 3: "#a6e85e" };
        MonsterHD.fx(fw, enemy.shape, at, { cx: Math.round(g.mx), cy: Math.round(g.feet - 20), feet: Math.round(g.feet), W: g.W, H: g.H, col: pal[1], acc: pal[3] });
      }
      var geoFx = { cx: Math.round(g.mx), cy: Math.round(g.feet - 20), feet: Math.round(g.feet), W: g.W, H: g.H };
      fxList = fxList.filter(function (e) { return real - e.t0 < (low ? LOW_HOLD : MonsterHD.PLAYER_FX_DUR[e.kind] || 0.6); });
      fxList.forEach(function (e) {
        geoFx.color = e.o.color; geoFx.crit = e.o.crit;
        MonsterHD.playerFx(fw, e.kind, low ? LOW_FRAME[e.kind] || 0.2 : real - e.t0, geoFx);
      });
      f2.imageSmoothingEnabled = false;
      f2.clearRect(0, 0, fc.width, fc.height);
      f2.drawImage(fxWork, 0, 0, fc.width, fc.height);
      fxDirty = atk || fxList.length > 0;
    }
  }

  /* 12コマ/秒（ドット絵らしい コマ送り）。戦闘画面が 出ていない あいだは 何もしない */
  function tick() {
    if (!running) return;
    requestAnimationFrame(tick);
    if (!bgCv || !battleShown()) return;
    var t = now();
    if (isLow()) {
      /* ひかえめ：動かさない。大きさ・時間帯・モンスターが 変わったときだけ 描きなおす */
      if (t - lastTick < 0.5 && !dirty) return;
      var g = measure(), key = g ? [g.W, g.H, g.HZ, timeOfDay()].join("|") : "";
      if (!dirty && key === tick.lowKey) { lastTick = t; return; }
      tick.lowKey = key; dirty = false; lastTick = t;
      render(1.2);
      return;
    }
    if (t - lastTick < 0.08) return;
    lastTick = t;
    render(t);
  }
  function start() {
    dirty = true;
    if (running) return;
    running = true;
    requestAnimationFrame(tick);
  }

  /* 背景を 出す（theme は forQuest の 返す名前） */
  function draw(canvas, themeName) {
    bgCv = canvas;
    theme = VAR[themeName] ? themeName : "grass";
    sceneKey = "";
    start();
    if (battleShown()) render(isLow() ? 1.2 : now());
  }

  /* 世界の あかり（0〜1）。0.6 で 自販機、0.8 で 街灯、1 で 遠くの 窓が ともる */
  function setLight(p) { light = clamp(p, 0, 1); dirty = true; }

  /* モンスターを 出す（このあと 呼吸・まばたきで 動きつづける） */
  function setEnemy(canvas, shape, paletteKey) {
    if (!enemy || enemy.cv !== canvas) enemy = { cv: canvas, buf: new P.Buf(MS, MS) };
    enemy.shape = shape; enemy.pal = paletteKey;
    atkT = -9; fxList = [];
    /* はじめに 1枚 描いて、キャンバスの たて横の 比を 決めておく（レイアウトが ここで 決まる） */
    MonsterHD.paint(enemy.buf, shape, paletteKey, 1.2);
    if (canvas.width !== canvas.height || canvas.width < MS) { canvas.width = MS; canvas.height = MS; }
    var ex = canvas.getContext("2d");
    ex.imageSmoothingEnabled = false;
    ex.clearRect(0, 0, canvas.width, canvas.height);
    ex.drawImage(enemy.buf.render(), 0, 0, canvas.width, canvas.height);
    start();
  }

  /* モンスターの こうげき（まちがえたとき）。動かせない ときは false を 返す（よぶ側が むかしの 演出に する） */
  /* 「ひかえめ」設定：動かさない かわりに、いちばん 見える 1コマだけを 短く 出して 消す */
  var lowUntil = 0, LOW_HOLD = 0.4;
  var LOW_FRAME = { slash: 0.09, bolt: 0.12, fire: 0.25, ice: 0.3, meteor: 0.3, special: 0.9 };
  function holdStill() {
    lowUntil = now() + LOW_HOLD;
    dirty = true;
    setTimeout(function () { dirty = true; }, LOW_HOLD * 1000 + 40);
  }
  function attack() {
    if (!enemy || !bgCv || !geo || !geo.shown) return false;
    atkT = now();
    fxDirty = true;
    if (isLow()) holdStill();
    return true;
  }

  /* ---------- 画面の うしろ：画面いっぱいの「だれも いない 世界」 ----------
   * 1ドットを 大きめ（画面の 高さの 約 1/160）に して、戦闘より ひろい 景色を 見せる。あかりは ぜんぶ ともっている。
   * タイトルでは はっきり、ほかの 画面では 暗く しずめて 出す（CSS が body の data-scene を 見る）。
   * 問題を 解く 画面（戦闘・はじめての ぼうけん）では 気が ちらない ように 動かさない。 */
  var bd = null;
  function tickBackdrop() {
    requestAnimationFrame(tickBackdrop);
    if (!bd || document.hidden) return;
    var scr = document.querySelector(".screen.active"), id = scr ? scr.id : "";
    var sceneName = id === "screen-title" ? "title" : "dim";
    if (document.body.getAttribute("data-scene") !== sceneName) document.body.setAttribute("data-scene", sceneName);
    var t = now(), low = isLow(), still = low || id === "screen-battle" || id === "screen-lesson";
    if (t - bd.last < (still ? 2 : id === "screen-title" ? 0.08 : 0.125)) return;
    bd.last = t;
    var k = Math.max(2, Math.round(window.innerHeight / 160));
    var W = Math.ceil(window.innerWidth / k), H = Math.ceil(window.innerHeight / k), tod = timeOfDay(), key = [W, H, tod].join("|");
    if (key !== bd.key) {
      bd.key = key;
      bd.scene = build("title", tod, W, H, Math.round(H * 0.7), W / 2);
      bd.cv.width = W; bd.cv.height = H;
      bd.cv.setAttribute("data-tod", tod);
    }
    else if (still && bd.stillKey === key) return;   // 動かさない 画面では 描きなおさない
    bd.stillKey = still ? key : "";
    paintScene(bd.cv.getContext("2d"), bd.scene, low ? 1.2 : t, 1, false, 0);
  }
  function backdrop(canvas) {
    if (!canvas) return;
    var first = !bd;
    bd = { cv: canvas, last: 0, key: "" };
    if (first) requestAnimationFrame(tickBackdrop);
  }

  /* こちらの こうげきの エフェクト（正解したとき）。動かせない ときは false（よぶ側が むかしの 演出に する） */
  function playerAttack(kind, o) {
    if (!enemy || !bgCv || !geo || !geo.shown) return false;
    fxList.push({ kind: kind, t0: now(), o: o || {} });
    fxDirty = true;
    if (isLow()) holdStill();
    return true;
  }

  return {
    draw: draw, setLight: setLight, setEnemy: setEnemy, attack: attack, playerAttack: playerAttack, backdrop: backdrop, timeOfDay: timeOfDay,
    forQuest: function (questId) { return QUEST_BG[questId] || "grass"; }
  };
})();
