/* =========================================================
 * MOS QUEST サウンドエンジン（WebAudio チップチューン）
 * 音源ファイル不要・すべてコードで生成するレトロ効果音とBGM。
 * 曲はすべてこのゲームのためのオリジナル（既存の曲の引用はしない）。
 *
 * 音のモード（右下のボタンで切りかえ）:
 *   "all" … 効果音＋BGM ／ "se" … 効果音だけ ／ "off" … 無音
 *
 * 効果音（v3.12〜）：BGM と 同じ 音色（パルス波・ベル・重ねた 音）と こだまで 鳴らす。
 * BGM（v3.11〜）：menu（時間帯で 編曲が 変わる）/ battle / boss / maze / gacha / gachaRoll。くわしくは 下の「BGM」の 節。
 * ========================================================= */

var Sound = (function () {
  var ctx = null;
  var MUTE_KEY = "mosquest_mute";   // "1" = 効果音も止める（むかしからのキー）
  var BGM_KEY = "mosquest_bgm";     // "0" = BGMを止める
  var muted = store(MUTE_KEY) === "1";
  /* BGMを最初から流すか。既定は false（＝音楽は、右下のボタンを押した人だけに流れる）。
   * 教室では1台ずつ別々のタイミングで曲がくり返すので、全員に最初から流すと さわがしくなる。
   * 家で使う・全員がヘッドホン、という場合は true にしてよい。 */
  var BGM_DEFAULT_ON = false;
  var savedBgm = store(BGM_KEY);
  var bgmOn = savedBgm === null ? BGM_DEFAULT_ON : savedBgm !== "0";
  /* ブラウザは、画面を1回さわるまで音を鳴らせない。それまではBGMを予約だけしておく */
  var unlocked = false;

  var seGain = null, bgmGain = null, noiseBuf = null;

  function store(k, v) {
    try {
      if (v === undefined) return localStorage.getItem(k);
      localStorage.setItem(k, v);
    } catch (e) { /* 保存できない環境では既定のまま動く */ }
    return null;
  }

  function ensureCtx() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { ctx = new AC(); } catch (e) { ctx = null; return null; }   // 音が使えない端末でもゲームは止めない
      seGain = ctx.createGain(); seGain.gain.value = 1; seGain.connect(ctx.destination);
      bgmGain = ctx.createGain(); bgmGain.gain.value = 0.55; bgmGain.connect(ctx.destination);
      var len = ctx.sampleRate;
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      var data = noiseBuf.getChannelData(0);
      for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === "suspended" && !document.hidden) ctx.resume();
    return ctx;
  }

  /* ---------- 効果音（v3.12〜：BGM と 同じ 音色・こだまで 鳴らす） ----------
   * タブが隠れている間の効果音は鳴らさない（音の時計が止まっているので、
   * ためこまれて、もどった瞬間にまとめて鳴ってしまう） */
  var seBus = null, seRender = null;   // seRender：確認用の 書き出し中だけ 入る
  function tuneSeBus(bus) {
    bus.lp.frequency.value = 9000; bus.send.gain.value = 0.16; bus.delay.delayTime.value = 0.13; bus.fb.gain.value = 0.25;
    return bus;
  }
  function seReady() {
    if (seRender) return seRender;
    if (muted || document.hidden) return null;
    var c = ensureCtx();
    if (!c) return null;
    if (!seBus) seBus = tuneSeBus(makeBus(c, seGain));
    A = c; noiseA = noiseBuf;
    return { t0: c.currentTime + 0.005, bus: seBus };
  }
  /* むかしの 波形の 名前 → 新しい 音色（"lead2"・"pulse12"・"bell" などを そのまま 書いても よい） */
  var SE_VOICE = { square: "pulse25", triangle: "tri", sawtooth: "saw", sine: "bell" };
  /* notes: [[周波数Hz, 長さms], ...]  周波数0は休符 */
  function playSeq(notes, type, vol, delayMs) {
    var s = seReady();
    if (!s) return;
    var kind = SE_VOICE[type || "square"] || type;
    /* 音色ごとに 聞こえる 大きさが ちがうので、むかしの 効果音と 同じくらいに なる ように そろえる */
    var t = s.t0 + (delayMs || 0) / 1000, v = (vol || 0.08) * (kind === "bell" ? 0.8 : kind === "tri" || kind === "saw" || kind === "lead2" ? 0.52 : 1.1);
    var dest = kind === "tri" || kind === "saw" ? s.bus.dry : s.bus.lead;   // 低い 音には こだまを かけない
    notes.forEach(function (n) {
      var dur = n[1] / 1000;
      if (n[0] > 0) voice(kind, dest, n[0], t, dur, v, 0.32);
      t += dur;
    });
  }
  /* 和音を ベルで 鳴らす（しめくくりの ひびき） */
  function playChord(freqs, durMs, vol, delayMs) {
    var s = seReady();
    if (!s) return;
    freqs.forEach(function (f) { voice("bell", s.bus.lead, f, s.t0 + (delayMs || 0) / 1000, durMs / 1000, vol, durMs / 1000); });
  }
  function playNoise(dur, vol, hp, delayMs) {
    var s = seReady();
    if (!s) return;
    drumNoise(s.bus.dry, s.t0 + (delayMs || 0) / 1000, dur / 1000, vol, hp || 20);
  }
  function sweep(f0, f1, ms, type, vol, delayMs) {
    var s = seReady();
    if (!s) return;
    var t = s.t0 + (delayMs || 0) / 1000, dur = ms / 1000, os = A.createOscillator(), g = A.createGain(), f = A.createBiquadFilter();
    os.type = type || "square";
    os.frequency.setValueAtTime(f0, t); os.frequency.exponentialRampToValueAtTime(f1, t + dur);
    f.type = "lowpass"; f.frequency.value = 4200;
    g.gain.value = 0; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol * 0.85, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    os.connect(f); f.connect(g); g.connect(s.bus.dry);
    os.start(t); os.stop(t + dur + 0.03);
  }

  /* =======================================================
   * BGM（ステップシーケンサー）  v3.11〜：「だれも いない 世界」に 合わせて 全曲 作り直し
   *
   * 1小節=16ステップ。メロディは文字列で書く（"-"=のばす ／ "."=休み）。
   * 曲は いくつかの「部」（sections。ふつうは A・B の 2つ、8小節ずつ）から できていて、form の 順に くり返す。
   * ベース・分散和音・パッド（和音の ひびき）は、小節ごとの和音から自動で作る。
   *
   * 音色（lead に 書く 名前）:
   *   "pulse12" / "pulse25" … 細い／ふつうの パルス波（明るい）   "lead2" … 2つ 重ねて 少し ずらした やわらかい 音
   *   "bell" … オルゴール風（すぐ 小さく なって 余韻が のこる）   "saw" … のこぎり波（重い）
   * echo（0〜1）: メロディに かける こだまの 量。cutoff（Hz）: 全体の こもり具合（小さいほど こもる）。
   * arp: "up"（8分で 上下）/ "slow"（4分で ゆっくり）/ "roll"（16分で かけ上がる）/ "off"
   * drums: 16ステップの 文字列。k=キック s=スネア h=ハイハット o=ひらいた ハイハット .=なし
   * variants: 時間帯（dawn / dusk / night）ごとに 上書きする 値（メニューの 曲で 使う）。
   * ===================================================== */
  var NOTE_INDEX = { C: 0, "C#": 1, D: 2, "D#": 3, E: 4, F: 5, "F#": 6, G: 7, "G#": 8, A: 9, "A#": 10, B: 11 };
  function midi(name) {
    var m = /^([A-G]#?)(\d)$/.exec(name);
    return m ? NOTE_INDEX[m[1]] + (parseInt(m[2], 10) + 1) * 12 : null;
  }
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  var NO_DRUMS = ". . . . . . . . . . . . . . . .";

  /* 和音: [根音, "M"|"m"] */
  var THEMES = {
    /* タイトル・メニュー：だれも いない 町の、しずかで あたたかい 曲（ニ長調）。時間帯で 編曲が 変わる */
    menu: {
      bpm: 84, gain: 0.6, lead: "lead2", leadVol: 0.05, arp: "slow", arpVol: 0.014, bassVol: 0.05, padVol: 0.03, drumVol: 0.35, echo: 0.35, cutoff: 3800,
      bass: [0, 8],
      sections: [
        { chords: [["G2", "M"], ["D3", "M"], ["E2", "m"], ["A2", "M"], ["G2", "M"], ["D3", "M"], ["E2", "m"], ["A2", "M"]],
          drums: NO_DRUMS,
          lead: [
            "B4 - - - D5 - - - G5 - - - F#5 - D5 -",
            "A4 - - - - - - - F#4 - A4 - D5 - - -",
            "E5 - - - G5 - - - B5 - - - A5 - G5 -",
            "E5 - - - - - - - C#5 - E5 - A4 - - -",
            "B4 - - - D5 - - - G5 - - - A5 - B5 -",
            "A5 - - - - - F#5 - D5 - - - F#5 - - -",
            "G5 - - - E5 - - - B4 - - - E5 - - -",
            "C#5 - - - E5 - - - A4 - - - . - - -"
          ] },
        { chords: [["B2", "m"], ["G2", "M"], ["D3", "M"], ["A2", "M"], ["B2", "m"], ["G2", "M"], ["E2", "m"], ["A2", "M"]],
          drums: NO_DRUMS,
          lead: [
            "F#5 - - - - - D5 - B4 - - - D5 - F#5 -",
            "G5 - - - - - D5 - B4 - - - - - - -",
            "A5 - - - - - F#5 - D5 - - - F#5 - A5 -",
            "B5 - A5 - - - E5 - C#5 - - - - - - -",
            "D6 - - - - - B5 - F#5 - - - B5 - - -",
            "D6 - B5 - - - G5 - D5 - - - G5 - - -",
            "E5 - - - G5 - - - B5 - - - A5 - G5 -",
            "A5 - - - - - E5 - C#5 - - - . - - -"
          ] }
      ],
      variants: {
        /* 朝：明るく 軽い。小さな ハイハットが 歩く */
        dawn: { bpm: 96, gain: 0.8, lead: "pulse25", leadVol: 0.042, arp: "up", arpVol: 0.014, padVol: 0.02, echo: 0.25, cutoff: 6000, drums: ". . . . h . . . . . . . h . h ." },
        /* 夕：ゆったり。和音の ひびきを 厚く */
        dusk: { bpm: 84, lead: "lead2", padVol: 0.036, echo: 0.35, cutoff: 3800 },
        /* 夜：しずかな オルゴール。こだまを 多く */
        night: { bpm: 72, lead: "bell", leadVol: 0.07, arp: "slow", arpVol: 0.01, padVol: 0.028, echo: 0.5, cutoff: 3000 }
      }
    },
    /* 通常バトル：しずけさの 中の 小さな ぼうけん。前へ 進む 軽さ（ホ短調） */
    battle: {
      bpm: 138, gain: 0.75, lead: "pulse25", leadVol: 0.046, arp: "up", arpVol: 0.016, bassVol: 0.07, padVol: 0.014, drumVol: 0.75, echo: 0.2, cutoff: 7000,
      bass: [0, 2, 4, 6, 8, 10, 12, 14],
      sections: [
        { chords: [["E2", "m"], ["C2", "M"], ["G2", "M"], ["D2", "M"], ["E2", "m"], ["C2", "M"], ["D2", "M"], ["B1", "M"]],
          drums: "k . h . s . h . k k h . s . h h",
          lead: [
            "E5 - G5 - B5 - - A5 - G5 - E5 G5 - B5 -",
            "C6 - - B5 - G5 - E5 - - G5 - C6 - - -",
            "D6 - B5 - G5 - - B5 - D6 - G6 - - F#6 -",
            "A5 - - F#5 - D5 - F#5 A5 - - - . - - -",
            "E5 - G5 - B5 - - E6 - D6 - B5 G5 - B5 -",
            "C6 - - E6 - G6 - E6 - - C6 - G5 - - -",
            "F#6 - D6 - A5 - - D6 - F#6 - A6 - - G6 -",
            "F#6 - - D#6 - B5 - D#6 F#6 - - - B5 - - -"
          ] },
        { chords: [["C2", "M"], ["D2", "M"], ["E2", "m"], ["E2", "m"], ["C2", "M"], ["D2", "M"], ["B1", "M"], ["B1", "M"]],
          drums: "k . h . s . h . k . h . s . h .",
          lead: [
            "G5 - - - E5 - G5 - C6 - - - B5 - G5 -",
            "A5 - - - F#5 - A5 - D6 - - - C6 - A5 -",
            "B5 - - - G5 - B5 - E6 - - - D6 - B5 -",
            "G5 - - - E5 - - - B4 - - - E5 - - -",
            "G5 - - - E5 - G5 - C6 - - - E6 - C6 -",
            "A5 - - - F#5 - A5 - D6 - - - F#6 - D6 -",
            "B5 - D#6 - F#6 - - - D#6 - B5 - F#5 - - -",
            "B5 - - - . - - - B5 - D#6 - F#6 - B6 -"
          ] }
      ]
    },
    /* ボス・まおうの城：重くて 速い（ハ短調） */
    boss: {
      bpm: 160, gain: 0.62, lead: "saw", leadVol: 0.05, arp: "up", arpVol: 0.02, bassVol: 0.085, padVol: 0.016, drumVol: 0.95, echo: 0.15, cutoff: 6500,
      bass: [0, 2, 3, 4, 6, 8, 10, 11, 12, 14],
      sections: [
        { chords: [["C2", "m"], ["C2", "m"], ["G#1", "M"], ["A#1", "M"], ["C2", "m"], ["C2", "m"], ["F2", "m"], ["G2", "M"]],
          drums: "k . h k s . h . k k h k s . s s",
          lead: [
            "C5 - C5 - D#5 - C5 - G5 - - F5 - D#5 - D5",
            "C5 - C5 - D#5 - G5 - C6 - - - A#5 - G5 -",
            "G#5 - G#5 - C6 - G#5 - D#6 - - C6 - G#5 - D#5",
            "A#5 - A#5 - D6 - F6 - D6 - - A#5 - F5 - D5",
            "C6 - - G5 - - D#5 - C6 - - G5 - - D#5 -",
            "C6 - D6 - D#6 - D6 - C6 - G5 - D#5 - G5 -",
            "F5 - G#5 - C6 - F6 - - - D#6 - C6 - G#5 -",
            "G5 - B5 - D6 - G6 - - - F6 - D6 - B5 -"
          ] },
        { chords: [["G#1", "M"], ["A#1", "M"], ["C2", "m"], ["C2", "m"], ["G#1", "M"], ["A#1", "M"], ["G2", "M"], ["G2", "M"]],
          drums: "k . . k s . . k k . k . s . s s",
          lead: [
            "D#6 - - - C6 - G#5 - D#6 - - - C6 - G#5 -",
            "F6 - - - D6 - A#5 - F6 - - - D6 - A#5 -",
            "G6 - - - D#6 - C6 - G6 - F6 - D#6 - D6 -",
            "C6 - - - - - G5 - D#5 - G5 - C6 - - -",
            "D#6 - - - C6 - G#5 - C6 - D#6 - G#6 - - -",
            "F6 - - - D6 - A#5 - D6 - F6 - A#6 - - -",
            "G6 - - F6 - - D6 - B5 - - D6 - - G5 -",
            "G5 - B5 - D6 - G6 - B6 - - - . - - -"
          ] }
      ]
    },
    /* むげんの めいきゅう：止まらない 分散和音。ふしぎで 終わりが 見えない（イ短調） */
    maze: {
      bpm: 126, gain: 0.55, lead: "bell", leadVol: 0.062, arp: "slow", arpVol: 0.012, bassVol: 0.07, padVol: 0.026, drumVol: 0.6, echo: 0.45, cutoff: 4500,
      bass: [0, 6, 8, 14],
      sections: [
        { chords: [["A2", "m"], ["F2", "M"], ["D2", "m"], ["E2", "M"], ["A2", "m"], ["F2", "M"], ["D2", "m"], ["E2", "M"]],
          drums: "k . . . . . h . k . . . s . h .",
          lead: [
            "A4 - E5 - C5 - E5 - A5 - E5 - C5 - E5 -",
            "A4 - F5 - C5 - F5 - A5 - F5 - C5 - F5 -",
            "A4 - F5 - D5 - F5 - A5 - F5 - D5 - F5 -",
            "G#4 - E5 - B4 - E5 - G#5 - - - E5 - B4 -",
            "C6 - - - A5 - E5 - C5 - E5 - A5 - - -",
            "C6 - - - A5 - F5 - C5 - F5 - A5 - - -",
            "D6 - - - A5 - F5 - D5 - F5 - A5 - D6 -",
            "E6 - - - B5 - G#5 - E5 - - - . - - -"
          ] },
        { chords: [["F2", "M"], ["G2", "M"], ["A2", "m"], ["A2", "m"], ["F2", "M"], ["G2", "M"], ["E2", "M"], ["E2", "M"]],
          drums: "k . . . h . . . k . h . s . h .",
          lead: [
            "F5 - A5 - C6 - A5 - F5 - A5 - C6 - F6 -",
            "G5 - B5 - D6 - B5 - G5 - B5 - D6 - G6 -",
            "A5 - C6 - E6 - C6 - A5 - C6 - E6 - A6 -",
            "E6 - - - C6 - - - A5 - - - E5 - - -",
            "F6 - - - C6 - A5 - F5 - A5 - C6 - - -",
            "G6 - - - D6 - B5 - G5 - B5 - D6 - - -",
            "G#5 - B5 - E6 - B5 - G#5 - B5 - E6 - G#6 -",
            "B6 - - - G#6 - E6 - B5 - - - . - - -"
          ] }
      ]
    },
    /* まなびガチャ：わくわく する、はずむ 曲（ハ長調） */
    gacha: {
      bpm: 124, gain: 0.75, lead: "pulse12", leadVol: 0.044, arp: "up", arpVol: 0.016, bassVol: 0.065, padVol: 0.014, drumVol: 0.7, echo: 0.22, cutoff: 7500,
      bass: [0, 3, 6, 8, 11, 14],
      sections: [
        { chords: [["C3", "M"], ["A2", "m"], ["F2", "M"], ["G2", "M"], ["C3", "M"], ["A2", "m"], ["D2", "m"], ["G2", "M"]],
          drums: "k . h . s . h h k . h . s . h .",
          lead: [
            "E5 - G5 - C6 - G5 - E5 - G5 - C6 - . -",
            "E5 - A5 - C6 - A5 - E6 - - - C6 - A5 -",
            "F5 - A5 - C6 - A5 - F5 - A5 - C6 - . -",
            "D5 - G5 - B5 - D6 - - - B5 - G5 - - -",
            "E6 - - C6 - - G5 - E6 - - C6 - - G5 -",
            "E6 - - C6 - - A5 - C6 - E6 - A6 - - -",
            "F6 - - D6 - - A5 - D6 - F6 - A6 - - -",
            "G6 - - D6 - B5 - G5 - - B5 - D6 - - -"
          ] },
        { chords: [["F2", "M"], ["G2", "M"], ["E2", "m"], ["A2", "m"], ["F2", "M"], ["G2", "M"], ["C3", "M"], ["C3", "M"]],
          drums: "k . h . s . h . k k h . s . h h",
          lead: [
            "A5 - - - C6 - F6 - - - E6 - C6 - - -",
            "B5 - - - D6 - G6 - - - F6 - D6 - - -",
            "G5 - - - B5 - E6 - - - D6 - B5 - - -",
            "A5 - - - C6 - E6 - - - - - C6 - A5 -",
            "A5 - C6 - F6 - - - C6 - F6 - A6 - - -",
            "B5 - D6 - G6 - - - D6 - G6 - B6 - - -",
            "C7 - - G6 - - E6 - C6 - - E6 - - G6 -",
            "C7 - - - G6 - E6 - C6 - - - . - - -"
          ] }
      ]
    },
    /* ガチャを 引いている あいだ：短い くり返しで、1小節ごとに 上へ せり上がる */
    gachaRoll: {
      bpm: 150, gain: 0.7, lead: "pulse25", leadVol: 0.04, arp: "roll", arpVol: 0.014, bassVol: 0.07, padVol: 0, drumVol: 0.8, echo: 0.18, cutoff: 7000,
      bass: [0, 2, 4, 6, 8, 10, 12, 14], chromatic: true,
      sections: [
        { chords: [["A2", "m"], ["A#2", "M"], ["C3", "M"], ["D3", "M"]],
          drums: "k h k h s h k h k h k h s s s s",
          lead: [
            "A5 - C6 - E6 - C6 - A5 - C6 - E6 - A6 -",
            "A#5 - D6 - F6 - D6 - A#5 - D6 - F6 - A#6 -",
            "C6 - E6 - G6 - E6 - C6 - E6 - G6 - C7 -",
            "D6 - F#6 - A6 - F#6 - D6 - F#6 - A6 - D7 -"
          ] }
      ]
    }
  };

  /* 曲を「小節の 並び」に 直す（メロディは どのステップで・どの高さを・何ステップ鳴らすか）。
   * variant（時間帯）が あれば、その 値で 上書きした 曲を 作る。 */
  var compiled = {};
  function compile(name, variant) {
    var key = name + (variant ? "/" + variant : "");
    if (compiled[key]) return compiled[key];
    var src = THEMES[name];
    if (!src) return null;
    var th = {}, k, v = (src.variants && src.variants[variant]) || {};
    for (k in src) th[k] = src[k];
    for (k in v) th[k] = v[k];
    th.key = key;
    th.bars = [];
    (src.form || src.sections.map(function (s, i) { return i; })).forEach(function (si) {
      var sec = src.sections[si];
      sec.lead.forEach(function (bar, bi) {
        var events = {}, cur = null;
        bar.split(" ").forEach(function (tk, step) {
          if (tk === "-") { if (cur) cur.len++; }
          else if (tk === ".") { cur = null; }
          else { cur = { m: midi(tk), len: 1 }; events[step] = cur; }
        });
        th.bars.push({ chord: sec.chords[bi % sec.chords.length], events: events, drums: (v.drums || sec.drums || NO_DRUMS).split(" ") });
      });
    });
    th.total = th.bars.length * 16;
    return (compiled[key] = th);
  }

  /* ---------- 音の 通り道（曲ごとの こもり具合・こだま） ---------- */
  var A = null;        // いま 音を 予約している AudioContext（ふだんは ctx。書き出しの ときだけ 別の もの）
  var noiseA = null;   // A 用の ノイズ
  var waves = {};
  function makeBus(ac, out) {
    var bus = { ac: ac };
    bus.lp = ac.createBiquadFilter(); bus.lp.type = "lowpass"; bus.lp.frequency.value = 6000; bus.lp.Q.value = 0.3;
    bus.dry = ac.createGain(); bus.dry.connect(bus.lp); bus.lp.connect(out);
    bus.lead = ac.createGain(); bus.lead.connect(bus.dry);
    bus.send = ac.createGain(); bus.send.gain.value = 0.2;
    bus.delay = ac.createDelay(1.5); bus.delay.delayTime.value = 0.3;
    bus.fb = ac.createGain(); bus.fb.gain.value = 0.36;
    bus.damp = ac.createBiquadFilter(); bus.damp.type = "lowpass"; bus.damp.frequency.value = 2600;
    bus.lead.connect(bus.send); bus.send.connect(bus.delay); bus.delay.connect(bus.damp);
    bus.damp.connect(bus.fb); bus.fb.connect(bus.delay); bus.damp.connect(bus.dry);
    return bus;
  }
  function tuneBus(bus, theme, stepDur) {
    var t = bus.ac.currentTime;
    bus.lp.frequency.setValueAtTime(theme.cutoff || 6000, t);
    bus.send.gain.setValueAtTime(theme.echo || 0, t);
    bus.dry.gain.setValueAtTime(theme.gain || 1, t);   // 曲ごとの 音量（むかしの 曲と 同じくらいの 大きさに そろえる）
    bus.delay.delayTime.setValueAtTime(Math.min(1.4, stepDur * 3), t);   // 付点8分の こだま
  }

  /* はばを 変えられる パルス波（duty：0.5 で 矩形波、小さいほど 細く 明るい） */
  function pulseWave(duty) {
    var k = "p" + duty;
    if (waves[k] && waves[k].ac === A) return waves[k].w;
    var n = 32, re = new Float32Array(n), im = new Float32Array(n);
    for (var i = 1; i < n; i++) im[i] = (2 / (i * Math.PI)) * Math.sin(i * Math.PI * duty);
    waves[k] = { ac: A, w: A.createPeriodicWave(re, im) };
    return waves[k].w;
  }
  function osc(dest, freq, t, dur, vol, o) {
    var os = A.createOscillator(), g = A.createGain();
    if (o.duty) os.setPeriodicWave(pulseWave(o.duty)); else os.type = o.type || "sine";
    os.frequency.setValueAtTime(freq, t);
    if (o.detune) os.detune.setValueAtTime(o.detune, t);
    g.gain.value = 0;
    g.gain.setValueAtTime(0.0001, t);
    if (o.decay) {                                   // ベル：すぐ 鳴って、ゆっくり 消える
      g.gain.linearRampToValueAtTime(vol, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + o.decay);
      dur = o.decay;
    } else {
      var a = Math.min(o.attack || 0.006, dur * 0.4), r = Math.min(o.release || 0.04, dur * 0.4);
      g.gain.linearRampToValueAtTime(vol, t + a);
      g.gain.linearRampToValueAtTime(vol * (o.sustain || 0.65), Math.max(t + a + 0.001, t + dur - r));
      g.gain.linearRampToValueAtTime(0.0001, t + dur);
    }
    if (o.lp) { var f = A.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = o.lp; os.connect(f); f.connect(g); } else os.connect(g);
    g.connect(dest);
    os.start(t); os.stop(t + dur + 0.03);
  }
  /* 音色ごとの 1音 */
  function voice(kind, dest, freq, t, dur, vol, ring) {
    if (kind === "bell") {
      var d = Math.max(ring || 0.9, dur * 1.3);   // ring：余韻の 長さ（効果音は 短め）
      osc(dest, freq, t, d, vol, { decay: d });
      osc(dest, freq * 2, t, d, vol * 0.3, { decay: d * 0.6 });
      osc(dest, freq * 3, t, d, vol * 0.1, { decay: d * 0.3 });
    } else if (kind === "lead2") {
      osc(dest, freq, t, dur, vol * 0.6, { duty: 0.25, detune: -7, attack: 0.02, release: 0.08, lp: 3200 });
      osc(dest, freq, t, dur, vol * 0.6, { type: "triangle", detune: 7, attack: 0.02, release: 0.08 });
    } else if (kind === "saw") {
      osc(dest, freq, t, dur, vol, { type: "sawtooth", lp: 2600, sustain: 0.75 });
      osc(dest, freq / 2, t, dur, vol * 0.5, { duty: 0.5, lp: 1200, sustain: 0.75 });
    } else if (kind === "pad") {
      osc(dest, freq, t, dur, vol, { type: "triangle", detune: -6, attack: dur * 0.3, release: dur * 0.3, sustain: 0.9 });
      osc(dest, freq, t, dur, vol, { type: "sine", detune: 6, attack: dur * 0.3, release: dur * 0.3, sustain: 0.9 });
    } else if (kind === "tri") {
      osc(dest, freq, t, dur, vol, { type: "triangle", sustain: 0.8 });
    } else {
      osc(dest, freq, t, dur, vol, { duty: kind === "pulse12" ? 0.125 : kind === "square" ? 0.5 : 0.25 });
    }
  }
  function drumNoise(dest, t, dur, vol, hp) {
    var src = A.createBufferSource(), g = A.createGain(), f = A.createBiquadFilter();
    src.buffer = noiseA;
    g.gain.value = 0; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    f.type = "highpass"; f.frequency.value = hp;
    src.connect(f); f.connect(g); g.connect(dest);
    src.start(t, Math.random() * 0.5, dur + 0.02);
  }
  function drum(dest, d, t, vol) {
    if (d === "k") {
      var os = A.createOscillator(), g = A.createGain();
      os.type = "sine"; os.frequency.setValueAtTime(150, t); os.frequency.exponentialRampToValueAtTime(42, t + 0.13);
      g.gain.value = 0; g.gain.setValueAtTime(0.2 * vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      os.connect(g); g.connect(dest); os.start(t); os.stop(t + 0.2);
    } else if (d === "s") {
      drumNoise(dest, t, 0.12, 0.07 * vol, 1500);
      osc(dest, 190, t, 0.07, 0.05 * vol, { type: "triangle" });
    } else if (d === "h") drumNoise(dest, t, 0.035, 0.03 * vol, 7000);
    else if (d === "o") drumNoise(dest, t, 0.14, 0.028 * vol, 6000);
  }

  var bgm = { want: null, name: null, theme: null, step: 0, next: 0, timer: null, tempo: 1 };
  var liveBus = null;

  function scheduleStep(theme, step, t, stepDur, bus) {
    var bar = theme.bars[(step / 16) | 0], s = step % 16;
    var root = midi(bar.chord[0]);
    var third = root + (bar.chord[1] === "m" ? 3 : 4), fifth = root + 7;

    var e = bar.events[s];
    if (e) voice(theme.lead || "pulse25", bus.lead, hz(e.m), t, stepDur * e.len * 0.95, theme.leadVol);

    if (s === 0 && theme.padVol) {
      [root + 12, third + 12, fifth + 12].forEach(function (m) { voice("pad", bus.dry, hz(m), t, stepDur * 16, theme.padVol); });
    }
    if (theme.bass.indexOf(s) >= 0) {
      voice("tri", bus.dry, hz((s === 8 || s === 10) ? fifth : root), t, stepDur * 1.8, theme.bassVol);
    }
    var arp = theme.arp || "off";
    if (arp === "up" && s % 2 === 0) voice("square", bus.dry, hz([root, third, fifth, third][(s / 2) % 4] + 24), t, stepDur * 1.2, theme.arpVol);
    else if (arp === "slow" && s % 4 === 0) voice("bell", bus.lead, hz([root, fifth, third, fifth][s / 4] + 24), t, stepDur * 3.5, theme.arpVol);
    else if (arp === "roll") voice("square", bus.dry, hz([root, third, fifth, root + 12][s % 4] + 24), t, stepDur * 0.9, theme.arpVol);

    var d = bar.drums[s];
    if (d && d !== ".") drum(bus.dry, d, t, theme.drumVol);
  }

  function bgmTick() {
    if (!ctx || !bgm.theme) return;
    var stepDur = 60 / (bgm.theme.bpm * bgm.tempo) / 4;
    if (bgm.next < ctx.currentTime) bgm.next = ctx.currentTime + 0.05;
    A = ctx; noiseA = noiseBuf;
    while (bgm.next < ctx.currentTime + 0.14) {
      scheduleStep(bgm.theme, bgm.step, bgm.next, stepDur, liveBus);
      bgm.next += stepDur;
      bgm.step = (bgm.step + 1) % bgm.theme.total;
    }
  }

  /* いまの 時間帯（背景と 同じ 決め方。js/backgrounds.js） */
  function timeOfDay() {
    return typeof StageBg !== "undefined" && StageBg.timeOfDay ? StageBg.timeOfDay() : "dusk";
  }
  function themeFor(name) {
    var src = THEMES[name];
    return src ? compile(name, src.variants ? timeOfDay() : null) : null;
  }

  function bgmStop() {
    clearInterval(bgm.timer);
    bgm.timer = null; bgm.name = null; bgm.theme = null;
  }
  function bgmStart() {
    if (!bgm.want || muted || !bgmOn || !unlocked) { bgmStop(); return; }
    var theme = themeFor(bgm.want);
    if (!theme) { bgmStop(); return; }
    if (bgm.name === theme.key && bgm.timer) return;   // 同じ曲（同じ 時間帯の 編曲）なら 流しっぱなし
    var c = ensureCtx();
    if (!c) return;
    if (!liveBus) liveBus = makeBus(c, bgmGain);
    clearInterval(bgm.timer);
    bgm.name = theme.key; bgm.theme = theme; bgm.step = 0; bgm.next = c.currentTime + 0.08;
    tuneBus(liveBus, theme, 60 / theme.bpm / 4);
    bgmGain.gain.cancelScheduledValues(c.currentTime);
    bgmGain.gain.setValueAtTime(0.55, c.currentTime);
    bgm.timer = setInterval(bgmTick, 30);
  }

  /* 確認用：曲を 音声データに 書き出す（seconds 秒。variant は 時間帯）。ゲームの 中では 使わない。
   * 返り値は Promise（{ data: Float32Array, sampleRate }）。 */
  function renderBgm(name, seconds, variant) {
    var OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    var theme = compile(name, variant || null);
    if (!OAC || !theme) return Promise.reject(new Error("render unavailable"));
    var rate = 22050, off = new OAC(1, Math.ceil(rate * seconds), rate);
    var out = off.createGain(); out.gain.value = 0.55; out.connect(off.destination);
    var nb = off.createBuffer(1, rate, rate), nd = nb.getChannelData(0);
    for (var i = 0; i < rate; i++) nd[i] = Math.random() * 2 - 1;
    var bus = makeBus(off, out), stepDur = 60 / theme.bpm / 4, prevA = A, prevN = noiseA;
    tuneBus(bus, theme, stepDur);
    A = off; noiseA = nb;
    for (var step = 0, t = 0.05; t < seconds; step++, t += stepDur) scheduleStep(theme, step % theme.total, t, stepDur, bus);
    A = prevA; noiseA = prevN;
    return off.startRendering().then(function (buf) { return { data: buf.getChannelData(0), sampleRate: rate }; });
  }
  /* 流したい曲を伝える（null で止める）。同じ曲なら流しっぱなし。
   * 速さ（setTempo）はここでは変えない：フィーバー中にボスの曲へ切りかわっても、速いままにするため。
   * もとの速さにもどすのは呼ぶ側（バトルの始まり・リザルト・メニュー）。 */
  function playBgm(name) {
    bgm.want = name || null;
    bgmStart();
  }
  /* 曲の速さ（フィーバー中は少し速くする） */
  function setTempo(mul) { bgm.tempo = mul || 1; }
  /* ジングルを鳴らすあいだ、BGMを少し下げる */
  function duck(ms) {
    if (!ctx || !bgmGain) return;
    var t = ctx.currentTime;
    bgmGain.gain.cancelScheduledValues(t);
    bgmGain.gain.setValueAtTime(0.12, t);
    bgmGain.gain.linearRampToValueAtTime(0.55, t + (ms || 1200) / 1000);
  }

  /* 最初の操作で音を出せるようにする。操作の種類によっては（Esc キーなど）ブラウザが
   * 「人の操作」と数えず、音が止まったままになるので、本当に鳴りはじめるまで聞きつづける */
  var UNLOCK_EVENTS = ["pointerdown", "pointerup", "touchend", "keydown", "click"];
  function unlock() {
    unlocked = true;
    if (!muted) ensureCtx();
    bgmStart();
    if (muted || !ctx || ctx.state === "running") {
      UNLOCK_EVENTS.forEach(function (ev) { document.removeEventListener(ev, unlock, true); });
    }
  }
  UNLOCK_EVENTS.forEach(function (ev) { document.addEventListener(ev, unlock, true); });

  document.addEventListener("visibilitychange", function () {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else if (!muted) ctx.resume();
  });

  function mode() { return muted ? "off" : (bgmOn ? "all" : "se"); }

  var api = {
    /* いま 流れている 曲の 名前（"menu/night" など。止まっていれば null）と、確認用の 書き出し */
    bgmName: function () { return bgm.name; }, bgmWant: function () { return bgm.want; },
    renderBgm: renderBgm, themes: THEMES,
    select:  function () { playSeq([[880, 60]], "pulse25", 0.06); },
    /* やさしい「ブブッ」（はじめての ぼうけんで、まちがえても こわくないように） */
    soft:    function () { playSeq([[330, 90], [262, 150]], "triangle", 0.06); },
    correct: function () { playSeq([[523, 90], [659, 90], [784, 90], [1047, 160]], "bell", 0.08); playSeq([[523, 90], [659, 90], [784, 90], [1047, 160]], "pulse12", 0.03); },
    wrong:   function () { playSeq([[233, 140], [185, 240]], "lead2", 0.085); playNoise(160, 0.05, 250); },
    attack:  function () { playSeq([[980, 40], [1400, 40], [700, 60]], "triangle", 0.1); playNoise(70, 0.06, 2500); },
    zap:     function () { playSeq([[1800, 40], [1200, 40], [2000, 40], [700, 100]], "sawtooth", 0.05); playNoise(120, 0.05, 4000); },
    fireball:function () { playSeq([[160, 80], [220, 80], [300, 100], [130, 180]], "sawtooth", 0.09); playNoise(320, 0.09, 200); },
    ice:     function () { playSeq([[2093, 50], [1760, 50], [2637, 60], [3136, 140]], "bell", 0.07); playNoise(160, 0.05, 5000, 120); },
    meteor:  function () { sweep(900, 90, 420, "sawtooth", 0.08); playNoise(260, 0.1, 150, 130); playNoise(260, 0.1, 150, 300); },
    levelup: function () {
      duck(1600);
      var m = [[523, 110], [659, 110], [784, 110], [1047, 110], [784, 90], [1047, 320]];
      playSeq(m, "bell", 0.08); playSeq(m, "pulse25", 0.035);
      playChord([523, 659, 784], 700, 0.045, 530);
    },
    clear:   function () {
      duck(1400);
      var m = [[659, 120], [659, 120], [659, 120], [523, 120], [659, 120], [784, 350]];
      playSeq(m, "pulse25", 0.07); playSeq(m, "bell", 0.05);
      playChord([392, 523, 659], 700, 0.045, 600);
    },
    boss:    function () { playSeq([[110, 200], [104, 200], [98, 350]], "sawtooth", 0.09); },
    fail:    function () { playSeq([[392, 200], [370, 200], [349, 200], [330, 450]], "lead2", 0.085); },
    heal:    function () { playSeq([[784, 80], [988, 80], [1175, 200]], "sine", 0.09); },
    chest:   function () { playSeq([[440, 70], [660, 70], [880, 70], [1175, 90], [1568, 220]], "bell", 0.085); playSeq([[440, 70], [660, 70], [880, 70], [1175, 90], [1568, 220]], "pulse12", 0.03); },

    /* ---- ここから新しい効果音 ---- */
    /* かいしんの いちげき */
    crit:    function () { playSeq([[1568, 50], [2093, 50], [2637, 60], [3136, 200]], "bell", 0.075); playSeq([[1568, 50], [2093, 50], [2637, 60], [3136, 200]], "pulse12", 0.03); playNoise(140, 0.08, 1800); },
    /* コンボ：つながるほど音が高くなる */
    combo:   function (n) {
      var f = 440 * Math.pow(2, Math.min(n, 14) / 12);
      playSeq([[f, 50], [f * 1.5, 90]], "square", 0.06, 300);
    },
    comboBreak: function () { sweep(600, 120, 260, "triangle", 0.07); },
    quick:   function () { playSeq([[1760, 40], [2349, 80]], "bell", 0.065, 80); },
    gaugeMax:function () { playSeq([[523, 60], [784, 60], [1047, 60], [1568, 60], [2093, 200]], "bell", 0.07); playSeq([[523, 60], [784, 60], [1047, 60], [1568, 60], [2093, 200]], "pulse25", 0.03); },
    special: function () {
      duck(1800);
      sweep(200, 1600, 480, "sawtooth", 0.07);
      playNoise(500, 0.14, 120, 860);
      playSeq([[1047, 70], [1319, 70], [1568, 70], [2093, 260]], "pulse12", 0.08, 880);
      playChord([1047, 1319, 1568], 600, 0.05, 1090);
    },
    boom:    function () { playNoise(300, 0.13, 100); sweep(160, 40, 280, "sine", 0.14); },
    warning: function () { playSeq([[740, 180], [520, 180], [740, 180], [520, 180], [740, 180], [520, 260]], "sawtooth", 0.05); },
    star:    function (i) { playSeq([[784 * Math.pow(1.19, i || 0), 60], [1568 * Math.pow(1.19, i || 0), 160]], "bell", 0.085); },
    tick:    function () { playSeq([[1568, 22]], "square", 0.03); },
    fanfare: function () {
      duck(2400);
      playSeq([[523, 100], [523, 100], [523, 100], [659, 220], [587, 110], [659, 110], [784, 110], [1047, 480]], "square", 0.09);
      playSeq([[262, 320], [330, 220], [294, 110], [330, 110], [392, 110], [523, 480]], "triangle", 0.09);
      playChord([523, 659, 784, 1047], 900, 0.04, 850);
    },
    banner:  function () { playSeq([[988, 70], [1319, 70], [1976, 180]], "bell", 0.07); },
    heart:   function () { sweep(880, 220, 200, "square", 0.05); },
    shiny:   function () { playSeq([[2093, 60], [2637, 60], [3136, 60], [4186, 200]], "sine", 0.07); },
    encounter: function () { sweep(300, 1400, 180, "sawtooth", 0.05); sweep(300, 1400, 180, "sawtooth", 0.05, 200); },
    rattle:  function () { playNoise(60, 0.07, 2500); playNoise(60, 0.07, 2500, 130); playNoise(60, 0.07, 2500, 260); },
    newRecord: function () {
      duck(1600);
      var m = [[784, 90], [988, 90], [1175, 90], [1568, 90], [1976, 90], [2349, 360]];
      playSeq(m, "bell", 0.075); playSeq(m, "pulse12", 0.03);
      playChord([784, 988, 1175], 700, 0.04, 450);
    },

    playBgm: playBgm,
    setTempo: setTempo,

    /* 右下のボタン：効果音だけ → 音楽＋効果音 → 無音 → 効果音だけ → … と切りかえる。
     * 既定は「効果音だけ」なので、1回押すと音楽が流れ、もう1回で無音になる */
    cycleMode: function () {
      var m = mode();
      if (m === "se") { bgmOn = true; }
      else if (m === "all") { muted = true; }
      else { muted = false; bgmOn = false; }
      store(MUTE_KEY, muted ? "1" : "0");
      store(BGM_KEY, bgmOn ? "1" : "0");
      if (ctx && !muted && !document.hidden) ctx.resume();
      bgmStart();
      return mode();
    },
    mode: mode,
    toggleMute: function () {
      muted = !muted;
      store(MUTE_KEY, muted ? "1" : "0");
      bgmStart();
      return muted;
    },
    isMuted: function () { return muted; },
    /* 確認用：効果音を 1つ 音声データに 書き出す（ゲームの 中では 使わない）。返り値は Promise（{ data, sampleRate }） */
    renderSe: function (name, arg, seconds) {
      var OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      if (!OAC || typeof api[name] !== "function") return Promise.reject(new Error("render unavailable"));
      var rate = 22050, off = new OAC(1, Math.ceil(rate * (seconds || 2.6)), rate);
      var nb = off.createBuffer(1, rate, rate), nd = nb.getChannelData(0);
      for (var i = 0; i < rate; i++) nd[i] = Math.random() * 2 - 1;
      var prevA = A, prevN = noiseA;
      A = off; noiseA = nb;
      seRender = { t0: 0.02, bus: tuneSeBus(makeBus(off, off.destination)) };
      try { api[name](arg); } finally { seRender = null; A = prevA; noiseA = prevN; }
      return off.startRendering().then(function (buf) { return { data: buf.getChannelData(0), sampleRate: rate }; });
    }
  };
  return api;
})();
