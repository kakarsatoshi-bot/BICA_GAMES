/* =========================================================
 * はじめての ぼうけん（入門）の 中身（js/lessons_data.js）
 * パソコンや Excel を さわったことが ない人が、ゼロから はじめるための「へや」。
 * 文字を読ませるより、絵・うごき・じっさいの そうさ で わかるように する。
 *
 * 1つの へや（科目）＝ いくつかの しょう（chapter）。しょう ＝ ステップの ならび。
 *   id      : しょうの id。生徒の きろく（save.lessons）に むすびつくので、一度 公開したら 変えない
 *   icon    : 一覧に出す 大きな絵文字
 *   name    : しょうの 名前（みじかく）
 *   desc    : 一覧の 下に出す ひとこと（絵文字で）
 *   goal    : この しょうで できるように なること。ぶたいの上の 帯の 1だん目に いつも出す（「〜ましょう。」）
 *   steps   : ステップの ならび（下の書き方）
 *   next    : （さいごの しょうだけ）クリアしたあとの 行き先 { label, course, subject } か { label, lesson }
 *
 * ステップの 書き方
 *   kind  : "see"（👀 みる：うごく絵を 見るだけ）
 *           "do"（✋ やってみる：じっさいに クリック・キーを おすと つぎへ すすめる）
 *           "quiz"（❓ クイズ：絵の カードから えらぶ。まちがえても へらない。何回でも えらべる）
 *   scene : 絵の しゅるい（js/lessons.js の SCENES）。scene ごとの せってい（key・target など）も ここに書く
 *   cap   : 絵の下に出す ひとこと（できるだけ みじかく。絵文字を つかう）
 *   say   : 🔊 で よみあげる文（無ければ cap から 絵文字を のぞいて よむ）
 *   intro : （任意）ステップの はじめの あんない（帯の 2だん目）。無ければ「まずは おてほんです。」
 *           「つぎは じっせんです。やってみてください。」などを 自動で出す（js/lessons.js の stepIntro）
 *   quiz のとき choices: [{ pic: "絵文字", keys: ["Ctrl","C"], text: "B3", sub: "下の小さな字" }, ...]、a: 正解の番号（0から）
 *
 * ⚠️ さわった感じを だいじに：1ステップで おしえるのは 1つだけ。cap は 1行に おさまる長さに。
 * ========================================================= */

var LESSON_DATA_PC = {
  key: "pc",
  label: "パソコンの むら",
  icon: "🖱️",
  chapters: [

    /* ============ 1. マウス ============ */
    {
      id: "PC1",
      goal: "マウスを つかえるように なりましょう。",
      icon: "🖱️",
      name: "マウスを つかおう",
      desc: "👆 クリック ・ 👆👆 ダブルクリック ・ ✊ ドラッグ",
      steps: [
        { kind: "see", scene: "mouseMove", cap: "🖱️ うごかす ➡ ↖ も うごく", say: "マウスを うごかすと、がめんの やじるしも おなじように うごくよ。" },
        { kind: "do",  scene: "mouseMove", cap: "↖ を ⭐ に のせてみよう", say: "やじるしを、ほしの うえに のせてみよう。" },
        { kind: "see", scene: "click", cap: "👆 カチッ（1かい）＝ えらぶ", say: "ひだりの ボタンを カチッと 1かい おすと、えらぶ ことが できる。これを クリック という。" },
        { kind: "do",  scene: "click", cap: "📄 を クリック してみよう", say: "かみの アイコンを、1かい クリック してみよう。" },
        { kind: "see", scene: "dblclick", cap: "👆👆 カチカチッ（すばやく 2かい）＝ ひらく", say: "すばやく 2かい おすと、ひらく ことが できる。これを ダブルクリック という。" },
        { kind: "do",  scene: "dblclick", cap: "📁 を ダブルクリック してみよう", say: "フォルダを、すばやく 2かい クリックして ひらいてみよう。" },
        { kind: "see", scene: "drag", cap: "✊ おしたまま ➡ はなす ＝ うごかす", say: "ボタンを おしたまま うごかして、はなすと、ものを うごかせる。これを ドラッグ という。" },
        { kind: "do",  scene: "drag", cap: "📄 を 📁 へ ドラッグ してみよう", say: "かみを、おしたまま フォルダまで はこんで、はなしてみよう。" },
        { kind: "see", scene: "rightclick", cap: "👉 みぎ カチッ ＝ メニューが でる", say: "みぎの ボタンを おすと、メニューが でてくる。これを みぎクリック という。" },
        { kind: "do",  scene: "rightclick", cap: "📄 を みぎクリック してみよう", say: "かみの アイコンを、みぎの ボタンで クリック してみよう。" },
        { kind: "see", scene: "pic", rows: [["👆", "＝", "えらぶ"], ["👆👆", "＝", "ひらく"], ["✊➡", "＝", "うごかす"], ["👉", "＝", "メニュー"]], cap: "📝 まとめ", say: "クリックで えらぶ。ダブルクリックで ひらく。ドラッグで うごかす。みぎクリックで メニュー。" },
        { kind: "quiz", scene: "pic", rows: [["📁", "➡", "📂"]], cap: "ひらくには？", say: "フォルダを ひらくには、どうする？",
          choices: [{ pic: "👆", sub: "1かい" }, { pic: "👆👆", sub: "すばやく 2かい" }, { pic: "✊➡", sub: "おしたまま" }], a: 1 },
        { kind: "quiz", scene: "pic", rows: [["📄", "➡", "🗑️"]], cap: "ごみばこへ うごかすには？", say: "かみを ごみばこへ うごかすには、どうする？",
          choices: [{ pic: "👆", sub: "1かい" }, { pic: "👉", sub: "みぎ" }, { pic: "✊➡", sub: "おしたまま" }], a: 2 }
      ]
    },

    /* ============ 2. キーボード ============ */
    {
      id: "PC2",
      goal: "キーボードの だいじな キーを おぼえましょう。",
      icon: "⌨️",
      name: "キーボードの だいじな キー",
      desc: "↵ Enter ・ ␣ スペース ・ ⌫ けす",
      steps: [
        { kind: "see", scene: "keys", key: "Enter", cap: "↵ Enter ＝ きめる・つぎの ぎょう", say: "エンターキーは、きめる キー。もじを うっているときは、つぎの ぎょうへ すすむ。" },
        { kind: "do",  scene: "keys", key: "Enter", cap: "Enter を おしてみよう", say: "キーボードの エンターキーを おしてみよう。" },
        { kind: "see", scene: "keys", key: "Space", cap: "␣ スペース ＝ あける", say: "いちばん ながい キーは スペースキー。もじと もじの あいだを あける。" },
        { kind: "do",  scene: "keys", key: "Space", cap: "スペース を おしてみよう", say: "スペースキーを おしてみよう。" },
        { kind: "see", scene: "keys", key: "BS", cap: "BS ⌫ バックスペース ＝ 1もじ けす", say: "バックスペースキーは、ひだりの もじを 1もじ けす。" },
        { kind: "do",  scene: "keys", key: "BS", cap: "BS ⌫ を おしてみよう", say: "バックスペースキーを おしてみよう。" },
        { kind: "see", scene: "keys", key: "Zen", cap: "あ ⇄ A　半角/全角 ＝ にほんご と えいご の きりかえ", say: "はんかく ぜんかく キーで、にほんごと えいごが きりかわる。" },
        { kind: "quiz", scene: "editorQuiz", before: ["ねこX"], after: ["ねこ"], cap: "1もじ けすには？", say: "1もじ けすには、どの キーを おす？",
          choices: [{ keys: ["Enter"] }, { keys: ["Space"] }, { keys: ["BS ⌫"] }], a: 2 },
        { kind: "quiz", scene: "editorQuiz", before: ["いぬ"], after: ["いぬ", ""], cap: "つぎの ぎょうへ すすむには？", say: "つぎの ぎょうへ すすむには、どの キーを おす？",
          choices: [{ keys: ["Enter"] }, { keys: ["Space"] }, { keys: ["BS ⌫"] }], a: 0 }
      ]
    },

    /* ============ 3. ファイルと フォルダ ============ */
    {
      id: "PC3",
      goal: "ファイルと フォルダの ちがいを しりましょう。",
      icon: "📁",
      name: "ファイルと フォルダ",
      desc: "📄 ＝ かみ ・ 📁 ＝ はこ",
      steps: [
        { kind: "see", scene: "folderIn", cap: "📄 ファイル ＝ かみ ／ 📁 フォルダ ＝ はこ", say: "ファイルは かみ。フォルダは、かみを いれる はこ だよ。" },
        { kind: "do",  scene: "sort", cap: "おなじ えの 📁 に いれよう", say: "おなじ えの フォルダに、ドラッグで いれてみよう。" },
        { kind: "see", scene: "nest", cap: "📁 の なかに 📁 も いれられる", say: "フォルダの なかに、フォルダを いれる ことも できる。" },
        { kind: "quiz", scene: "pic", rows: [["📷", "は", "どこ？"]], cap: "しゃしんは どの 📁 ？", say: "しゃしんは、どの フォルダに いれる？",
          choices: [{ pic: "📁🎵" }, { pic: "📁🖼️" }, { pic: "📁📄" }], a: 1 }
      ]
    },

    /* ============ 4. ほぞん ============ */
    {
      id: "PC4",
      goal: "ほぞん（セーブ）の しかたを おぼえましょう。",
      icon: "💾",
      name: "ほぞん（セーブ）",
      desc: "💾 ＝ きえないように しまう",
      steps: [
        { kind: "see", scene: "nosave", cap: "💾 しないで けすと… 😱 きえる", say: "ほぞんしないで けすと、かいた ものが きえて しまう。" },
        { kind: "see", scene: "withsave", cap: "💾 してから けすと… 😊 のこる", say: "ほぞんしてから けすと、ちゃんと のこる。また ひらける。" },
        { kind: "do",  scene: "saveBtn", cap: "💾 を クリック（または Ctrl＋S）", say: "ほぞんの ボタンを クリックしよう。コントロールと エスを いっしょに おしても いい。" },
        { kind: "see", scene: "pic", rows: [["💾", "＝", { keys: ["Ctrl", "S"] }]], cap: "⌨️ Ctrl を おしたまま S", say: "コントロールキーを おしたまま、エスキーを おすと、ほぞん できる。" },
        { kind: "quiz", scene: "pic", rows: [["📝", "➡", "？"]], cap: "ほぞんの ボタンは？", say: "ほぞんの ボタンは どれ？",
          choices: [{ pic: "🖨️" }, { pic: "💾" }, { pic: "✂️" }], a: 1 }
      ]
    },

    /* ============ 5. コピーと はりつけ ============ */
    {
      id: "PC5",
      goal: "コピーと はりつけが できるように なりましょう。",
      icon: "📋",
      name: "コピーと はりつけ",
      desc: "🍎 ➡ 🍎🍎　Ctrl＋C ・ Ctrl＋V",
      steps: [
        { kind: "see", scene: "copy", mode: "copy", cap: "Ctrl＋C で おぼえて、Ctrl＋V で ふえる", say: "コントロール シーで コピー。コントロール ブイで はりつけ。おなじ ものが ふえる。" },
        { kind: "do",  scene: "copy", mode: "copy", cap: "Ctrl＋C ➡ Ctrl＋V を おしてみよう", say: "コントロール シーを おして、つぎに コントロール ブイを おしてみよう。" },
        { kind: "see", scene: "copy", mode: "cut", cap: "✂️ Ctrl＋X は きりとり（うつる）", say: "コントロール エックスは きりとり。もとの ところから きえて、うつる。" },
        { kind: "quiz", scene: "pic", rows: [["🍎", "➡", "🍎🍎"]], cap: "さいしょに おすのは？", say: "りんごを ふやしたい。さいしょに おすのは どれ？",
          choices: [{ keys: ["Ctrl", "C"] }, { keys: ["Ctrl", "X"] }, { keys: ["Ctrl", "S"] }], a: 0 },
        { kind: "quiz", scene: "pic", rows: [["🍎 ⬜", "➡", "⬜ 🍎"]], cap: "うつすには？", say: "りんごを となりへ うつしたい。さいしょに おすのは どれ？",
          choices: [{ keys: ["Ctrl", "C"] }, { keys: ["Ctrl", "X"] }, { keys: ["Ctrl", "V"] }], a: 1 }
      ],
      next: { label: "▦ エクセルの はじまりの へや へ", lesson: "xl0" }
    }
  ]
};

var LESSON_DATA_XL0 = {
  key: "xl0",
  label: "エクセルの はじまりの へや",
  icon: "▦",
  chapters: [

    /* ============ 1. セル・れつ・ぎょう ============ */
    {
      id: "XL0-1",
      goal: "セルの ばしょが わかるように なりましょう。",
      icon: "▦",
      name: "セルの ばしょ",
      desc: "⬇ れつ（A B C）・ ➡ ぎょう（1 2 3）",
      steps: [
        { kind: "see", scene: "grid", show: "col", cap: "⬇ たて ＝ れつ（A・B・C）", say: "たての ならびを れつ という。うえに エー、ビー、シーの アルファベットが ある。" },
        { kind: "see", scene: "grid", show: "row", cap: "➡ よこ ＝ ぎょう（1・2・3）", say: "よこの ならびを ぎょう という。ひだりに 1、2、3の すうじが ある。" },
        { kind: "see", scene: "grid", show: "cell", cell: "B3", cap: "1つの ます ＝ セル。B れつ × 3 ぎょう ＝ B3", say: "1つの ますを セル という。ビーの れつと、3の ぎょうが まじわる セルは、ビーさん。" },
        { kind: "do",  scene: "grid", target: "C2", cap: "C2 を クリック してみよう", say: "シーにの セルを クリック してみよう。" },
        { kind: "do",  scene: "grid", target: "A4", cap: "A4 を クリック してみよう", say: "エーよんの セルを クリック してみよう。" },
        { kind: "quiz", scene: "grid", mark: "B2", cap: "🟨 の セルは？", say: "きいろの セルの なまえは どれ？",
          choices: [{ text: "B2" }, { text: "2B" }, { text: "C2" }], a: 0 }
      ]
    },

    /* ============ 2. にゅうりょく ============ */
    {
      id: "XL0-2",
      goal: "セルに すうじを いれてみましょう。",
      icon: "⌨️",
      name: "すうじを いれる",
      desc: "👆 えらぶ ➡ ⌨️ うつ ➡ ↵ Enter",
      steps: [
        { kind: "see", scene: "typing", cap: "👆 セルを えらぶ ➡ ⌨️ うつ ➡ ↵ Enter", say: "セルを えらんで、すうじを うって、エンターで きまる。えらぶ ところは したへ うごく。" },
        { kind: "do",  scene: "typing", value: "100", cap: "100 と うって Enter", say: "ひゃく と うって、エンターを おそう。" },
        { kind: "see", scene: "align", cap: "すうじ ➡ みぎ ／ もじ ⬅ ひだり", say: "すうじは みぎに よる。もじは ひだりに よる。" },
        { kind: "quiz", scene: "typingQuiz", cap: "きめる キーは？", say: "うった すうじを きめる キーは どれ？",
          choices: [{ keys: ["Space"] }, { keys: ["Enter"] }, { keys: ["BS ⌫"] }], a: 1 }
      ]
    },

    /* ============ 3. けいさんしき ============ */
    {
      id: "XL0-3",
      goal: "エクセルに けいさんを させてみましょう。",
      icon: "➕",
      name: "けいさん してもらう",
      desc: "＝ から はじめる ・ ＋ − ＊ ／",
      steps: [
        { kind: "see", scene: "formula", cap: "＝A1＋B1 ➡ 3＋5 ＝ 8", say: "イコールから はじめると、けいさん してくれる。エーいち たす ビーいちで、はち。" },
        { kind: "see", scene: "formula", change: true, cap: "A1 を かえると… こたえも かわる ✨", say: "エーいちの すうじを かえると、こたえも じどうで かわる。" },
        { kind: "do",  scene: "formulaBuild", cap: "＝ ➡ A1 ➡ ＋ ➡ B1 ➡ ↵ の じゅんに おそう", say: "イコール、エーいち、たす、ビーいち、エンターの じゅんに おしてみよう。" },
        { kind: "see", scene: "ops", cap: "× は ＊（アスタリスク）、÷ は ／（スラッシュ）", say: "かけざんは アスタリスク、わりざんは スラッシュの キーを つかう。" },
        { kind: "quiz", scene: "pic", rows: [["×", "➡", "？"]], cap: "かけざんの きごうは？", say: "エクセルで、かけざんに つかう きごうは どれ？",
          choices: [{ text: "x" }, { text: "*" }, { text: "/" }], a: 1 },
        { kind: "quiz", scene: "formulaQuiz", cap: "C1 の こたえは？", say: "シーいちの こたえは いくつ？",
          choices: [{ text: "6" }, { text: "8" }, { text: "24" }], a: 1 }
      ]
    },

    /* ============ 4. ごうけい（SUM） ============ */
    {
      id: "XL0-4",
      goal: "ごうけいを だせるように なりましょう。",
      icon: "Σ",
      name: "ごうけいを だす",
      desc: "Σ ボタン ＝ ぜんぶ たす",
      steps: [
        { kind: "see", scene: "sum", cap: "Σ ＝ ぜんぶ たす（SUM）", say: "シグマの ボタンを おすと、ならんだ すうじを ぜんぶ たしてくれる。サムという。" },
        { kind: "do",  scene: "sum", cap: "Σ を おして ➡ Enter", say: "シグマの ボタンを おして、エンターを おそう。" },
        { kind: "see", scene: "pic", rows: [[{ text: "=SUM(B2:B4)" }], ["B2", "から", "B4", "まで", "ぜんぶ ➕"]], cap: "： ＝ 〜から〜まで", say: "コロンは、から まで という いみ。ビーにから ビーよんまでを ぜんぶ たす。" },
        { kind: "quiz", scene: "sumQuiz", cap: "ごうけいは？", say: "ごうけいは いくつ？",
          choices: [{ text: "30" }, { text: "60" }, { text: "102030" }], a: 1 }
      ],
      next: { label: "🗼 エクセルの とう へ（ほんばん）", course: "mos", subject: "excel" }
    }
  ]
};
