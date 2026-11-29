/* =========================================================
 * STUDY QUEST アバター と ITの しょくぎょう
 * アバターの 絵は js/avatar_sprites.js（約55×100ドット・約4.5頭身。3つの 型 × おんなのこ／おとこのこ）。
 * えらべる もの：すがた・かみの いろ・はだの いろ。型と 上着の 色は しょくぎょうで 決まる。
 * ⚠️ AVATAR_PARTS と JOBS の key は、生徒のセーブに保存される。変えない・消さない（足すのはよい）。
 * ========================================================= */

/* えらべるパーツ（label は画面に出す名前） */
var AVATAR_PARTS = {
  gender: [
    { key: "girl", label: "おんなのこ" },
    { key: "boy", label: "おとこのこ" }
  ],
  hair: [
    { key: "short", label: "ショート" },
    { key: "long", label: "ロング" },
    { key: "spiky", label: "ツンツン" },
    { key: "pony", label: "ポニーテール" },
    { key: "bun", label: "おだんご" }
  ],
  hairColor: [
    { key: "black", label: "くろ", colors: ["#34344a", "#1c1c2c"] },
    { key: "brown", label: "ちゃいろ", colors: ["#8a5530", "#5a3418"] },
    { key: "blonde", label: "きんいろ", colors: ["#f2d266", "#c4a43a"] },
    { key: "red", label: "あか", colors: ["#d8503c", "#9a2e22"] },
    { key: "blue", label: "あお", colors: ["#4f80dc", "#2c4c9c"] },
    { key: "pink", label: "ピンク", colors: ["#f28cc2", "#b4568a"] },
    { key: "silver", label: "ぎんいろ", colors: ["#cdd2de", "#8c92a4"] },
    { key: "green", label: "みどり", colors: ["#4cbc6c", "#2c7c44"] }
  ],
  skin: [
    { key: "light", label: "あかるい", colors: ["#ffd9b8", "#e8ae86"] },
    { key: "medium", label: "ふつう", colors: ["#f0bf8c", "#c88e5c"] },
    { key: "tan", label: "こんがり", colors: ["#c98c5a", "#9a6238"] },
    { key: "dark", label: "こい", colors: ["#8c5c3a", "#60391f"] }
  ],
  eyes: [
    { key: "normal", label: "ぱっちり" },
    { key: "dot", label: "てんてん" },
    { key: "smile", label: "にっこり" },
    { key: "glasses", label: "メガネ" }
  ]
};
/* 画面で えらべる もの。かみがた（hair）・め（eyes）は 絵に 描きこまれて いるので 出さない（上の 一覧は セーブ・ランキングの ために 残す） */
var AVATAR_PART_ORDER = [
  ["gender", "すがた"], ["hairColor", "かみの いろ"], ["skin", "はだの いろ"]
];

/* 服と かぶりものの 種類（絵は paintAvatar が 描く）。
 * 服：hoodie（パーカー）/ jacket（上着）/ vest（ベスト）/ coat（長い 白衣）/ suit（スーツと ネクタイ）/ cape（マント）/ stripe（しまの シャツ）
 * かぶりもの：phones（ヘッドホン）/ headset（マイクつき）/ beret（ベレー帽）/ cap（つばの ある 帽子）/ visor（目の バイザー）/ hood（フード）/ crown（おうかん） */
var OUTFIT_HOODIE = "hoodie", OUTFIT_JACKET = "jacket", OUTFIT_VEST = "vest", OUTFIT_COAT = "coat",
    OUTFIT_SUIT = "suit", OUTFIT_CAPE = "cape", OUTFIT_STRIPE = "stripe";
var HEADGEAR_PHONES = "phones", HEADGEAR_HEADSET = "headset";

/* ---------- ITの しょくぎょう ----------
 * 特ちょう（perks）は、ボスを倒すのに必要な正解の数を変えない（正解の数＝勉強の量を守る）。
 * もぎけんてい（本番と同じ条件）では、どの特ちょうも効かない。上のレベルの しょくぎょうほど、特ちょうを いくつも持つ。
 * perks の種類（数値は js/game.js が使う）:
 *   gaugeCombo  コンボ5以上の正解で、ひっさつゲージに上のせ    heartGuard  1回の戦闘で N回、まちがえても ♥が へらない
 *   comboKeep   1回の戦闘で N回、まちがえても コンボが半分のこる  reviewXp    復習の EXP の倍率
 *   missionXp   ミッション たっせいの EXP に上のせ              crit        かいしんの確率に上のせ
 *   shiny       色ちがい・激レアの出やすさ（倍率）                gaugeOnMiss まちがえたときも ひっさつゲージが たまる
 *   regen       1回の戦闘で N回、3問つづけて正解すると ♥が1つ回復  startGauge  たたかいの はじめに ひっさつゲージ
 *   chestLuck   たからばこで しょうごう・色ちがいが出やすい        specialMul  ひっさつわざの EXP 倍率に上のせ
 *   bossXp      ボスに正解したときの EXP に上のせ
 * fields は、その しょくぎょうの「とくい分野」（IPA 基本情報の問題の field）。とくい分野の問題は EXP が ふえ、「しれん」でも出す。
 * mosSubjects は、MOS の とくいな科目（"excel" / "word"）。bestFor は「むいている ばしょ」（解説カードに出す）。
 * headColors は、かぶりものの 色（[本体, アクセント]）。無ければ ヘッドホンの色。 */
var JOBS = [
  /* ===== Lv 1 ===== */
  {
    key: "programmer", name: "プログラマー", level: 1,
    colors: ["#5a6a8a", "#3a4660", "#f0f0f8", "#2a2a40"],
    outfit: OUTFIT_HOODIE, headgear: HEADGEAR_PHONES,
    perks: { gaugeCombo: 8 },
    perkName: "じどうかの ちから",
    perk: "コンボ 5いじょうで せいかいすると、ひっさつゲージが いつもより たまる。",
    perkWhy: "同じ作業をくり返すときは、プログラムで自動化すると速い。くり返し（コンボ）に強い しょくぎょう。",
    about: "設計書をもとに、コンピュータへの命令（プログラム）を書く仕事。書いたプログラムが正しく動くかをテストし、まちがい（バグ）を見つけて直す（デバッグ）。",
    exam: "科目B の「アルゴリズムとプログラミング」（擬似言語のプログラムを読む問題）。科目A でも、流れ図・配列・探索・整列・再帰などが出る。",
    bestFor: "科目B の道場（プログラムの問題が つづく）",
    mosSubjects: [],
    fields: ["アルゴリズムとプログラミング", "ソフトウェア開発管理技術", "システム開発技術"]
  },
  {
    key: "security", name: "セキュリティエンジニア", level: 1,
    colors: ["#2a3a72", "#1a2450", "#f0c040", "#2a2a40"],
    outfit: OUTFIT_JACKET,
    perks: { heartGuard: 1 },
    perkName: "まもりの かまえ",
    perk: "1回の たたかいで 1回だけ、まちがえても ♥が へらない。",
    perkWhy: "不正アクセスやウイルスから、システムと情報を守るのが仕事。攻撃を1回ふせぐ。",
    about: "不正アクセスやコンピュータウイルスなどから、システムと情報を守る仕事。システムの弱いところ（脆弱性）を調べたり、守るための対策を考えたりする。国家試験「情報処理安全確保支援士試験」もある。",
    exam: "「情報セキュリティ」（暗号・認証・攻撃の手口と対策など）。科目B でも、20問のうち いくつかは 情報セキュリティの事例の問題（公開問題では 問6）。",
    bestFor: "むげんの めいきゅう（長く たたかう）・セキュリティの問題",
    mosSubjects: [],
    fields: ["セキュリティ"]
  },
  {
    key: "network", name: "ネットワークエンジニア", level: 1,
    colors: ["#eef0f6", "#c8ccd8", "#f08c3a", "#3a3a5a"],
    outfit: OUTFIT_VEST,
    perks: { comboKeep: 1 },
    perkName: "つうしんの あんてい",
    perk: "1回の たたかいで 1回だけ、まちがえても コンボが ぜんぶは きれず、半分 のこる。",
    perkWhy: "ネットワークは、一部がこわれても通信が止まらないように、予備の道（冗長化）を用意しておく。",
    about: "コンピュータどうしをつなぐネットワークを設計して組み立て、止まらないように見守る（運用・監視する）仕事。",
    exam: "「ネットワーク」（IP アドレス・プロトコル・LAN など）と、コンピュータやハードウェアのしくみ。",
    bestFor: "長い クエスト（コンボを まもる）",
    mosSubjects: [],
    fields: ["ネットワーク", "コンピュータ構成要素", "ハードウェア", "ソフトウェア"]
  },
  {
    key: "database", name: "データベースエンジニア", level: 1,
    colors: ["#eef2fa", "#b8c4d8", "#4a8ae0", "#3a3a5a"],
    outfit: OUTFIT_COAT,
    perks: { reviewXp: 1.1 },
    perkName: "データの せいり",
    perk: "ふっかつのほこら（復習）で もらえる EXP が 1わり ふえる。",
    perkWhy: "たくさんのデータを整理しなおして、必要なときにすぐ取り出せるようにするのが仕事。おぼえたことの整理（復習）に強い。",
    about: "たくさんのデータを整理して保存し、速く正しく取り出せるデータベースを設計・管理する仕事。",
    exam: "「データベース」（関係データベース・正規化・SQL・トランザクションなど）。",
    bestFor: "ふっかつのほこら（復習）",
    mosSubjects: ["excel"],
    fields: ["データベース"]
  },
  /* ===== Lv 10 ===== */
  {
    key: "web", name: "Webデザイナー", level: 10,
    colors: ["#3ab8a8", "#24857a", "#f078a8", "#3a3a5a"],
    outfit: OUTFIT_STRIPE,
    headgear: "beret",
    headColors: ["#d04a6a", "#a02a4a"],
    perks: { shiny: 2 },
    perkName: "いろの センス",
    perk: "色ちがい・激レアの モンスターに 2ばい 出会いやすい。",
    perkWhy: "色やレイアウトなど、見た目と使いやすさを考えるのが仕事。めずらしい色に すぐ気づく。",
    about: "Web サイトの見た目（色・文字・レイアウト）と、使いやすさを考えて作る仕事。だれにでも分かりやすく使える画面（ユーザビリティ・アクセシビリティ）も大切にする。",
    exam: "「ユーザーインタフェース」「情報メディア」（画面の作り方・使いやすさ・画像や音のデータ）。前のシラバスでは「ヒューマンインタフェース」「マルチメディア」と よんでいた。",
    bestFor: "クエストの くりかえし（色ちがい・図鑑あつめ）",
    mosSubjects: ["word"],
    fields: ["マルチメディア", "ソフトウェア"]
  },
  {
    key: "tester", name: "テストエンジニア", level: 10,
    colors: ["#f2f4f8", "#c8ccd8", "#4cb050", "#3a3a5a"],
    outfit: OUTFIT_VEST,
    headgear: "cap",
    headColors: ["#4cb050", "#2c7c34"],
    perks: { gaugeOnMiss: 6 },
    perkName: "バグは たからもの",
    perk: "まちがえたときも、ひっさつゲージが すこし たまる。",
    perkWhy: "テストで見つかったまちがい（バグ）は、品質を良くするための大切な手がかり。まちがいも力に変える。",
    about: "できあがったソフトウェアが、決められたとおりに正しく動くかを確かめる（テストする）仕事。テストの計画を立て、まちがい（バグ）を見つけて報告する。",
    exam: "「システム開発技術」（単体テスト・結合テスト・ブラックボックステスト・ホワイトボックステストなど）と「ソフトウェア開発管理技術」。",
    bestFor: "科目B の道場（むずかしい問題でも ゲージが たまる）",
    mosSubjects: [],
    fields: ["システム開発技術", "ソフトウェア開発管理技術"]
  },
  {
    key: "support", name: "ITサポート", level: 10,
    colors: ["#4a8ae0", "#2b569e", "#f8f8f8", "#3a3a5a"],
    outfit: OUTFIT_JACKET, headgear: HEADGEAR_HEADSET,
    perks: { regen: 1 },
    perkName: "ふっきゅうの て",
    perk: "1回の たたかいで 1回だけ、3もん つづけて せいかいすると ♥が 1つ かいふくする。",
    perkWhy: "パソコンやシステムで困った人を助け、元どおり使えるように直す（復旧する）のが仕事。",
    about: "社内や お客さんの「パソコンが動かない」「使い方が分からない」といった問い合わせに答えて、困りごとを解決する仕事（ヘルプデスク・サービスデスク）。",
    exam: "「サービスマネジメント」（サービスデスク・インシデント管理・問題管理など）。",
    bestFor: "むげんの めいきゅう（♥を かいふく）",
    mosSubjects: [],
    fields: ["サービスマネジメント"]
  },
  /* ===== Lv 20 ===== */
  {
    key: "pm", name: "プロジェクトマネージャ", level: 20,
    colors: ["#343a52", "#222638", "#d04a4a", "#262a3c"],
    outfit: OUTFIT_SUIT,
    perks: { missionXp: 5 },
    perkName: "けいかくの ちから",
    perk: "きょうの ミッションを たっせいしたときの ボーナス EXP が ふえる。",
    perkWhy: "計画を立てて、予定どおりに進めるのが仕事。決めた目標（ミッション）を達成するのが得意。",
    about: "システムを作るプロジェクトの計画を立て、予定・費用・品質・メンバーを管理して、完成までみちびく仕事。国家試験「プロジェクトマネージャ試験」もある。",
    exam: "「プロジェクトマネジメント」（WBS・アローダイアグラム・クリティカルパス・見積りなど）。",
    bestFor: "きょうの ミッション",
    mosSubjects: ["word"],
    fields: ["プロジェクトマネジメント"]
  },
  {
    key: "cloud", name: "クラウドエンジニア", level: 20,
    colors: ["#5ab0f0", "#3a80c0", "#f8f8f8", "#2a3a5a"],
    outfit: OUTFIT_HOODIE,
    perks: { startGauge: 20 },
    perkName: "すぐに きどう",
    perk: "たたかいの はじめに、ひっさつゲージが 20 たまった じょうたいで はじまる。",
    perkWhy: "クラウドでは、必要なときに すぐサーバを用意して使いはじめられる。",
    about: "インターネットの向こうにあるサーバやサービス（クラウド）を組み合わせて、システムの土台（インフラ）を作り、動かしつづける仕事。",
    exam: "「システム構成要素」（クラウドコンピューティング・仮想化・システムの構成）と「ネットワーク」。",
    bestFor: "しょくぎょうの しれん（5もんの 短い たたかい）",
    mosSubjects: [],
    fields: ["システム構成要素", "ネットワーク"]
  },
  {
    key: "datasci", name: "データサイエンティスト", level: 20,
    colors: ["#eef2fa", "#b8c4d8", "#4cbc6c", "#3a3a5a"],
    outfit: OUTFIT_COAT,
    perks: { chestLuck: 0.08 },
    perkName: "かくりつを よむ",
    perk: "たからばこで、しょうごうや 色ちがいが 出やすくなる。",
    perkWhy: "たくさんのデータを統計の考え方で分析し、どうなりやすいか（確率・傾向）を読みとくのが仕事。",
    about: "たくさんのデータを集めて、統計や機械学習を使って分析し、仕事に役立つ発見をする仕事。分析の結果を、グラフなどで分かりやすく伝える。",
    exam: "「基礎理論」（確率・統計・データの表し方）と「データベース」。",
    bestFor: "クエストの くりかえし（たからばこ あつめ）",
    mosSubjects: ["excel"],
    fields: ["基礎理論", "データベース"]
  },
  /* ===== Lv 30 ===== */
  {
    key: "architect", name: "システムアーキテクト", level: 30,
    colors: ["#6a4ab0", "#47307a", "#f0c040", "#2a2a40"],
    outfit: OUTFIT_CAPE,
    perks: { crit: 0.04 },
    perkName: "ぜんたいを みる目",
    perk: "かいしんの いちげきが 出やすくなる。",
    perkWhy: "システム全体を見わたして、どこをどう組み合わせるかを決めるのが仕事。急所（かいしん）を見ぬく。",
    about: "仕事の目的に合わせて、システム全体の組み立て（どんな部品を、どう組み合わせるか）を考える仕事。国家試験「システムアーキテクト試験」もある。",
    exam: "「システム構成要素」（信頼性・稼働率など）と、システム開発技術・システム戦略。",
    bestFor: "まおうの城・ボス（かいしん）",
    mosSubjects: [],
    fields: ["システム構成要素", "システム開発技術", "システム戦略"]
  },
  {
    key: "ai", name: "AIエンジニア", level: 30,
    colors: ["#46466e", "#2e2e4c", "#4ae0e0", "#22223a"],
    outfit: OUTFIT_HOODIE,
    headgear: "visor",
    headColors: ["#2a2a3a", "#4ae0e0"],
    perks: { specialMul: 0.15 },
    perkName: "がくしゅうの せいか",
    perk: "ひっさつわざで もらえる EXP が ふえる。",
    perkWhy: "AI は、たくさんのデータから学習をくり返して かしこくなる。ためた力（ゲージ）を大きな成果に変える。",
    about: "AI（人工知能）のしくみを使って、画像の見分け・言葉の理解・予測などをするシステムを作る仕事。AI に学ばせるデータを用意し、学習させて、正しく働くか確かめる。",
    exam: "「基礎理論」（AI・機械学習・ディープラーニングなど）。AI を使うときの決まりごと（人間中心の AI 社会原則・AI と著作権など）も出る。",
    bestFor: "まおうの城（ひっさつわざ）",
    mosSubjects: [],
    fields: ["基礎理論", "ビジネスインダストリ", "法務"]
  },
  /* ===== Lv 40 ===== */
  {
    key: "strategist", name: "ITストラテジスト", level: 40,
    colors: ["#22305a", "#141e3c", "#f0c040", "#1c2440"],
    outfit: OUTFIT_SUIT,
    perks: { bossXp: 3, missionXp: 5 },
    perkName: "せんりゃくの 目",
    perk: "ボスに せいかいしたときの EXP と、ミッション たっせいの EXP が ふえる。",
    perkWhy: "会社の大きな目標（ボス）に向けて、IT をどう使うかの戦略を立て、計画（ミッション）を進めるのが仕事。",
    about: "会社の経営の目標に合わせて、IT をどう使えば もうかるか・便利になるかという戦略を考える仕事。国家試験「ITストラテジスト試験」もある。",
    exam: "「経営戦略マネジメント」「システム戦略」「企業活動」「ビジネスインダストリ」。",
    bestFor: "まおうの城・ボス、きょうの ミッション",
    mosSubjects: [],
    fields: ["経営戦略マネジメント", "システム戦略", "企業活動", "ビジネスインダストリ"]
  },
  {
    key: "auditor", name: "システム監査人", level: 40,
    colors: ["#5c6270", "#3c4250", "#4a8ae0", "#2a2a40"],
    outfit: OUTFIT_SUIT,
    perks: { comboKeep: 1, reviewXp: 1.1 },
    perkName: "ていねいな かくにん",
    perk: "1回の たたかいで 1回だけ、まちがえても コンボが半分 のこる。復習の EXP も 1わり ふえる。",
    perkWhy: "システムが正しく安全に使われているかを、外から公平に、ていねいに確かめる（監査する）のが仕事。",
    about: "会社のシステムが、正しく・安全に・役に立つように使われているかを、独立した立場から調べて評価し、改善を提案する仕事。国家試験「システム監査技術者試験」もある。",
    exam: "「システム監査」（監査人の独立性・監査の手順・内部統制など）と「法務」。",
    bestFor: "ふっかつのほこら（復習）",
    mosSubjects: [],
    fields: ["システム監査", "法務"]
  },
  /* ===== Lv 50 ===== */
  {
    key: "whitehacker", name: "ホワイトハッカー", level: 50,
    colors: ["#e8ecf4", "#b0b8c8", "#141423", "#2a2a40"],
    outfit: OUTFIT_HOODIE,
    headgear: "hood",
    headColors: ["#e8ecf4", "#b0b8c8"],
    perks: { crit: 0.04, heartGuard: 1 },
    perkName: "こうげきを しる まもり",
    perk: "かいしんの いちげきが 出やすくなる。1回の たたかいで 1回だけ、まちがえても ♥が へらない。",
    perkWhy: "攻撃する人と同じ知識と技術を、守るために使う。弱点を見ぬき（かいしん）、攻撃をふせぐ。",
    about: "攻撃者と同じ知識と技術を、正しいことのために使う人。システムの持ち主の許可を得て、実際に攻撃を試し（ペネトレーションテスト）、見つけた弱点を報告して直してもらう。許可なく試すのは犯罪になる。",
    exam: "「情報セキュリティ」（攻撃の手口・脆弱性・ペネトレーションテストなど）。不正アクセス禁止法などの法律も出る。",
    bestFor: "まおうの城（かいしん＋まもり）",
    mosSubjects: [],
    fields: ["セキュリティ", "法務"]
  },
  /* ===== Lv 60 ===== */
  {
    key: "blueteam", name: "ブルーチーム", level: 60,
    colors: ["#2a6ad8", "#1a48a0", "#f8f8f8", "#22305a"],
    outfit: OUTFIT_JACKET, headgear: HEADGEAR_HEADSET,
    headColors: ["#2a2a3a", "#4ae0e0"],
    perks: { heartGuard: 2 },
    perkName: "てっぺきの かんし",
    perk: "1回の たたかいで 2回まで、まちがえても ♥が へらない。",
    perkWhy: "ログを見張って攻撃を早く見つけ、被害を広げずに食い止めるのが仕事。守りの専門家。",
    about: "サイバー攻撃の演習で、守る側を受けもつチーム（攻める側はレッドチーム）。ふだんも、SOC（セキュリティの監視センター）などで記録（ログ）を見張り、攻撃に気づいて対応する。",
    exam: "「情報セキュリティ」（ログの監視・SOC・CSIRT・インシデントへの対応など）。",
    bestFor: "むげんの めいきゅう（♥を 2回 まもる）",
    mosSubjects: [],
    fields: ["セキュリティ"]
  },
  /* ===== Lv 70 ===== */
  {
    key: "ciso", name: "CISO", level: 70,
    colors: ["#9a2a3e", "#621a28", "#f0c040", "#2a1c24"],
    outfit: OUTFIT_CAPE,
    perks: { heartGuard: 1, comboKeep: 1 },
    perkName: "そしきの まもり",
    perk: "1回の たたかいで 1回だけ、まちがえても ♥が へらない。コンボも 1回だけ 半分 のこる。",
    perkWhy: "会社全体の守りのルールを決めて、事故が起きても被害を小さく、すぐ立ち直れるようにするのが仕事。",
    about: "最高情報セキュリティ責任者（Chief Information Security Officer）。会社の情報セキュリティの方針（ポリシー）を決め、守りの体制をつくる責任者。事故が起きたときは、経営者と力を合わせて、会社としての対応をみちびく。",
    exam: "「情報セキュリティ管理」（情報セキュリティポリシー・リスクマネジメント・ISMS・CSIRT など）と「法務」。",
    bestFor: "むげんの めいきゅう（まもり＋コンボ）",
    mosSubjects: [],
    fields: ["セキュリティ", "法務", "企業活動"]
  },
  /* ===== Lv 80 ===== */
  {
    key: "cto", name: "CTO", level: 80,
    colors: ["#c8ccd8", "#8c92a4", "#4ae0e0", "#2a2a40"],
    outfit: OUTFIT_CAPE,
    headgear: "crown",
    headColors: ["#f0c040", "#f0c040"],
    perks: { startGauge: 20, crit: 0.04, gaugeCombo: 8 },
    perkName: "ぎじゅつの かじとり",
    perk: "ひっさつゲージ 20 で はじまる。かいしんが 出やすい。コンボ5いじょうの せいかいで ゲージが たまりやすい。",
    perkWhy: "会社の技術ぜんぶを見わたし、どの技術に力を入れるかを決める、技術の最高責任者。",
    about: "最高技術責任者（Chief Technology Officer）。会社がどんな技術を使い、どう育てていくかを決める責任者。技術の方向を決め、エンジニアのチームをひきいる。",
    exam: "テクノロジ系の全分野と、技術の戦略（技術開発戦略・技術のロードマップなど）。",
    bestFor: "まおうの城・どこでも",
    mosSubjects: ["excel", "word"],
    fields: ["アルゴリズムとプログラミング", "システム構成要素", "ネットワーク", "データベース", "セキュリティ", "経営戦略マネジメント"]
  }
];

function jobDef(key) {
  for (var i = 0; i < JOBS.length; i++) if (JOBS[i].key === key) return JOBS[i];
  return JOBS[0];
}
function avatarPart(kind, key) {
  var list = AVATAR_PARTS[kind];
  for (var i = 0; i < list.length; i++) if (list[i].key === key) return list[i];
  return list[0];
}
/* はじめての人のアバター（ランダム） */
function randomAvatar() {
  var a = { hair: AVATAR_PARTS.hair[0].key, eyes: AVATAR_PARTS.eyes[0].key };   // 絵には 出ないが、セーブ・ランキングの 文字列の ために 入れて おく
  AVATAR_PART_ORDER.forEach(function (p) {
    var list = AVATAR_PARTS[p[0]];
    a[p[0]] = list[Math.floor(Math.random() * list.length)].key;
  });
  return a;
}

/* しょくぎょうレベル5の「いろちがい」の服の色（色相を まわす。白っぽい服は、青みを つける） */
function avatarAltColor(hex) {
  var r = parseInt(hex.substr(1, 2), 16) / 255, g = parseInt(hex.substr(3, 2), 16) / 255, b = parseInt(hex.substr(5, 2), 16) / 255;
  var mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn, h = 0, sat = 0;
  if (d) {
    sat = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h /= 6;
  }
  if (d < 0.12) { h = 0.12; sat = 0.6; l = Math.min(l, 0.72); }   /* 白・灰色の服（色みが少ない）は、金色っぽく */
  else h = (h + 0.45) % 1;
  function f(n) {
    var k = (n + h * 12) % 12, a = sat * Math.min(l, 1 - l);
    var c = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return ("0" + Math.round(c * 255).toString(16)).slice(-2);
  }
  return "#" + f(0) + f(8) + f(4);
}

/* ---------- アバターを 描く（v3.13〜：絵は js/avatar_sprites.js） ----------
 * もとの 絵は 3つの 型 × おんなのこ／おとこのこ の 6体（約55×100ドット。tools/avatar/build.py が 画像から 作る）。
 *   coder   … パーカー・首の ヘッドホン・ノートPC      （しょくぎょうの 服が hoodie）
 *   creator … 色を 切りかえた 上着・帽子・タブレット    （jacket / vest / stripe）
 *   hacker  … フードつきの ロングコート・ゴーグル・スマホ（coat / suit / cape）
 * 絵を 1ドットずつ 直す ときは 管理用の 編集ページ tools/avatar/editor.html を 使う。
 * 絵の 中の「髪・はだ・上着・アクセント」の 部分は 明るさの 段階で おぼえて あり、ここで えらんだ 色に ぬり直す：
 *   髪 = かみの いろ、はだ = はだの いろ、上着 = しょくぎょうの 色（colors[0]。いろちがいは 色相を まわす）、アクセント = colors[2]。
 *   もとの 絵の しょくぎょう（プログラマー・Webデザイナー・ホワイトハッカー）と、ちゃいろの 髪・ふつうの はだ は、もとの 色の まま 出す。
 * ぶきを そうび して いる ときは、機器の 画面から のびた デジタルの 手が ぶきを にぎる（下の AVATAR_GRIP）。
 * かみがた・め は 絵に 描きこまれて いるので えらべない（データは セーブの ために 残して ある）。 */
var AVATAR_W = 120, AVATAR_H = 128;   // 1体を 置く わく（右と 上は、機器から のびた 手と ぶきの ために あけて ある）
var AVATAR_STYLE = { hoodie: "coder", jacket: "creator", vest: "creator", stripe: "creator", coat: "hacker", suit: "hacker", cape: "hacker" };
var AVATAR_NATIVE_JOB = { coder: "programmer", creator: "web", hacker: "whitehacker" };

/* むかしの セーブ・ランキングには「すがた」が 無い。髪型から 決める（あとで 自分で 変えられる） */
function avatarGender(avatar) {
  if (avatar.gender === "girl" || avatar.gender === "boy") return avatar.gender;
  return avatar.hair === "long" || avatar.hair === "pony" || avatar.hair === "bun" ? "girl" : "boy";
}

/* 色 target を、明るさの 比 t（1 = その 部分の 明るい ところ）で ぬる */
function avatarShade(target, t) {
  var r = parseInt(target.substr(1, 2), 16) / 255, g = parseInt(target.substr(3, 2), 16) / 255, b = parseInt(target.substr(5, 2), 16) / 255;
  var mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn, h = 0, sat = 0;
  if (d) {
    sat = d / (1 - Math.abs(2 * l - 1));
    h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h = (h * 60 + 360) % 360;
  }
  var l2 = t <= 1 ? l * t : l + (1 - l) * Math.min(1, (t - 1) * 0.9);
  var s2 = sat * (t < 1 ? 0.92 + 0.08 * t : Math.max(0.5, 1 - (t - 1) * 0.5));
  if (t < 0.75) h = h + (250 - h) * 0.08;                 // かげは 少し 青むらさきへ（モンスター・背景と 同じ くせ）
  l2 = Math.max(0.03, Math.min(0.97, l2));
  var c = (1 - Math.abs(2 * l2 - 1)) * s2, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l2 - c / 2, q = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return [Math.round((q[0] + m) * 255), Math.round((q[1] + m) * 255), Math.round((q[2] + m) * 255)];
}

/* 型・すがた・色から、ぬり直した 1体の キャンバス（もとの 大きさ）を 作る。同じ 組み合わせは 使い回す */
var avatarCache = {}, avatarCacheCount = 0;
function avatarSprite(name, colors) {
  var key = name + "|" + colors.h + "|" + colors.s + "|" + colors.o + "|" + colors.a;
  if (avatarCache[key]) return avatarCache[key];
  var sp = AVATAR_SPRITES[name], pal = sp.fixed.map(function (hex) { return [parseInt(hex.substr(1, 2), 16), parseInt(hex.substr(3, 2), 16), parseInt(hex.substr(5, 2), 16)]; });
  "hsoa".split("").forEach(function (rl) {
    if (!sp.roles[rl]) return;
    var target = colors[rl] || sp.native[rl];
    sp.roles[rl].forEach(function (t) { pal.push(avatarShade(target, t)); });
  });
  var cv = document.createElement("canvas");
  cv.width = sp.w; cv.height = sp.h;
  var ctx = cv.getContext("2d"), im = ctx.createImageData(sp.w, sp.h), d = im.data;
  for (var y = 0; y < sp.h; y++) {
    var row = sp.rows[y];
    for (var x = 0; x < row.length; x++) {
      var ch = row.charAt(x);
      if (ch === " ") continue;
      var c = pal[AVATAR_SPRITE_CHARS.indexOf(ch)], j = (y * sp.w + x) * 4;
      d[j] = c[0]; d[j + 1] = c[1]; d[j + 2] = c[2]; d[j + 3] = 255;
    }
  }
  ctx.putImageData(im, 0, 0);
  if (++avatarCacheCount > 60) { avatarCache = {}; avatarCacheCount = 1; }
  return (avatarCache[key] = cv);
}

/* しょくぎょう・えらんだ 色から、ぬる 色を 決める（もとの 絵の 色を 使う ところは null） */
function avatarColors(avatar, job, alt, style) {
  var hairDef = avatarPart("hairColor", avatar.hairColor), skinDef = avatarPart("skin", avatar.skin);
  var native = AVATAR_NATIVE_JOB[style] === job.key && !alt;
  return {
    h: hairDef.key === "brown" ? null : hairDef.colors[0],
    s: skinDef.key === "medium" ? null : skinDef.colors[0],
    o: native ? null : (alt ? avatarAltColor(job.colors[0]) : job.colors[0]),
    a: native ? null : (alt ? avatarAltColor(job.colors[2]) : job.colors[2])
  };
}

var avatarWeaponBuf = null;
/* ---------- 機器から のびる デジタルの 手 ----------
 * AVATAR_GRIP：ぶきの 形ごとの「にぎる ところ」。そうびアイコン（24×24）の 中の 位置 [x, y]。
 *   hand … "fist"（にぎる）／"pinch"（つまむ）。 second … 2本目の 手が にぎる 位置（弓の 弦）。 shift … 手の 位置を ずらす [x, y]。
 *   rot … アイコンを 左へ 90度 回す（at は 回した あとの 位置）。 bow … 弓：アイコンの 弦と 矢を 消して、引いた 弦と 長い 矢を 描く。 */
var AVATAR_GRIP = {
  knife: { at: [6, 18] }, sword: { at: [4, 19] }, spear: { at: [6, 17] }, whip: { at: [5, 18] }, staff: { at: [6, 17] }, axe: { at: [6, 17] },
  boomerang: { at: [9, 16], rot: 1, shift: [3, -1] },                 // ▷ の 向きに 回して、下の うでを にぎる
  bow: { at: [18, 12], second: [1, 12], shift: [32, -3], bow: 1 }      // 弦を 2本目の 手まで 引いて（＜ の 形）、矢を つがえる
};
var AVATAR_HAND = {
  fist: { cx: 5, cy: 5, rows: [
    "...ddddd...",
    "..dllllmd..",
    ".dlmmmmmmd.",
    "ddddddddlmd",
    "dlmmmmmdmmd",
    "ddddddddmmd",
    "dlmmmmmdmmd",
    "ddddddddmd.",
    ".dmmmmmmd..",
    "..dddddd..." ] },
  pinch: { cx: 4, cy: 1, rows: [
    ".dd...dd.",
    "dlmd.dlmd",
    "dlmd.dlmd",
    "dlmdddmmd",
    "dlmmmmmmd",
    "dmmmmmmmd",
    ".dmmmmmd.",
    "..ddddd.." ] }
};
function avatarHands(ctx, F, sp, ox, oy, weapon, t, mv) {
  var grip = AVATAR_GRIP[weapon.shape] || { at: [5, 18] }, hand = AVATAR_HAND[grip.hand || "fist"], sh = grip.shift || [0, 0];
  var gc = sp.glow ? sp.glow[3] : "#8fe9ff";
  var dk = PixelArt.css(PixelArt.mix(gc, "#0b2a3a", 0.6)), md = PixelArt.css(PixelArt.mix(gc, "#0b2a3a", 0.22)), lt = PixelArt.css(PixelArt.mix(gc, "#ffffff", 0.6));
  var fl = t !== undefined ? Math.round(Math.sin(t * 1.6) * 1.2) : 0;
  var dx0 = ox + sp.dev[0], dy0 = oy + sp.dev[1], hx = dx0 + 10 + sh[0] + (mv ? mv[0] : 0), hy = dy0 - 22 + sh[1] + fl + (mv ? mv[1] : 0);      // hx, hy：ぶきを にぎる 点
  var wx = hx - grip.at[0] * 2, wy = hy - grip.at[1] * 2;                                                  // ぶき（2倍）の 左上
  var hands = [[hx, hy]];
  if (grip.second) hands.push([wx + grip.second[0] * 2, wy + grip.second[1] * 2]);
  if (!avatarWeaponBuf) avatarWeaponBuf = new PixelArt.Buf(24, 24);
  avatarWeaponBuf.clear(); PixelIcon.ITEMS[weapon.shape](avatarWeaponBuf, weapon.colors);
  if (grip.bow) {                                             // まっすぐな 弦（x 7〜8）と 短い 矢（y 11〜13）を 消す
    for (var by = 0; by < 24; by++) for (var bx = 0; bx < 24; bx++)
      if ((bx >= 7 && bx <= 8 && by >= 5 && by <= 19) || (by >= 11 && by <= 13 && bx <= 16)) avatarWeaponBuf.px[by * 24 + bx] = null;
  }
  avatarWeaponBuf.outline();
  ctx.save(); ctx.scale(F, F);
  hands.forEach(function (h) {
    PixelArt.glow(ctx, h[0], h[1], 12, gc, 0.18);
    /* うで：画面から のびる 光の 帯（根もとは 細かい つぶ、手に 近いほど 太く はっきり）。走査線の しま */
    var ex = h[0], ey = h[1] + hand.rows.length - hand.cy - 1, n = Math.max(8, Math.round(Math.abs(ey - dy0) + Math.abs(ex - dx0) * 0.6));
    for (var q = 0; q <= n; q++) {
      var u = q / n, ax = Math.round(dx0 + (ex - dx0) * (u * u * 0.5 + u * 0.5) + Math.sin(u * 3.14) * 1.5), ay = Math.round(dy0 + (ey - dy0) * u), wd = u < 0.2 ? 2 : u < 0.55 ? 3 : 4;
      for (var e = -wd + 1; e < wd; e++) {
        if (u < 0.4 && PixelArt.bay(ax + e, ay) > 0.4 + u) continue;
        ctx.globalAlpha = (ay & 1) ? 0.92 : 0.62;
        ctx.fillStyle = Math.abs(e) === wd - 1 ? dk : e < 0 ? lt : md;
        ctx.fillRect(ax + e, ay, 1, 1);
      }
    }
  });
  ctx.globalAlpha = 1; ctx.restore();
  if (grip.rot) {
    ctx.save(); ctx.translate(wx * F, (wy + 48) * F); ctx.rotate(-Math.PI / 2);
    ctx.drawImage(avatarWeaponBuf.render(), 0, 0, 24, 24, 0, 0, 48 * F, 48 * F);
    ctx.restore();
  } else ctx.drawImage(avatarWeaponBuf.render(), 0, 0, 24, 24, wx * F, wy * F, 48 * F, 48 * F);
  ctx.save(); ctx.scale(F, F);
  if (grip.bow) {
    var nx = hands[1][0], ny = hands[1][1], tipX = wx + 46, k2, n2;
    /* 弦：弓の 上の 先 → 引く 手 → 下の 先 */
    [[wx + 16, wy + 8], [wx + 16, wy + 40]].forEach(function (e) {
      n2 = Math.max(Math.abs(e[0] - nx), Math.abs(e[1] - ny));
      for (k2 = 0; k2 <= n2; k2++) {
        var lx = Math.round(nx + (e[0] - nx) * k2 / n2), ly = Math.round(ny + (e[1] - ny) * k2 / n2);
        ctx.fillStyle = PixelArt.DARK; ctx.fillRect(lx - 1, ly, 3, 1);
        ctx.fillStyle = "#ece8f4"; ctx.fillRect(lx, ly, 1, 1);
      }
    });
    /* 矢：引く 手から 弓の むこうへ。羽・軸・やじり */
    ctx.fillStyle = PixelArt.DARK; ctx.fillRect(nx - 5, ny - 2, tipX - nx + 5, 4); ctx.fillRect(tipX - 5, ny - 4, 5, 8); ctx.fillRect(tipX, ny - 2, 3, 4);
    ctx.fillStyle = "#9a6a3a"; ctx.fillRect(nx - 4, ny - 1, tipX - nx - 1, 2);
    ctx.fillStyle = "#c79a5e"; ctx.fillRect(nx - 4, ny - 1, tipX - nx - 1, 1);
    ctx.fillStyle = "#d94f4f"; ctx.fillRect(nx - 4, ny - 1, 4, 2);
    ctx.fillStyle = "#dfe6f2"; ctx.fillRect(tipX - 4, ny - 3, 2, 6); ctx.fillRect(tipX - 2, ny - 2, 2, 4); ctx.fillRect(tipX, ny - 1, 2, 2);
    ctx.fillStyle = "#9aa6bd"; ctx.fillRect(tipX - 4, ny, 2, 3); ctx.fillRect(tipX - 2, ny, 2, 2);
  }
  hands.forEach(function (h) {
    for (var fy = 0; fy < hand.rows.length; fy++) for (var fx = 0; fx < hand.rows[fy].length; fx++) {
      var ch = hand.rows[fy].charAt(fx);
      if (ch === ".") continue;
      ctx.globalAlpha = ch === "d" ? 0.96 : ((h[1] + fy) & 1 ? 0.94 : 0.74);
      ctx.fillStyle = ch === "d" ? dk : ch === "l" ? lt : md;
      ctx.fillRect(h[0] - hand.cx + fx, h[1] - hand.cy + fy, 1, 1);
    }
  });
  ctx.globalAlpha = 1; ctx.restore();
}
/* アバターを canvas に 描く（avatar: {gender, hairColor, skin, …}、jobKey: しょくぎょう、alt: いろちがいの服、
 * weapon: そうびの ぶき、t: 秒（呼吸で 上半身が 1ドット 上下する。省くと 止まった 絵））。
 * 表示の 高さは scale で 決まる（2以下：64、3：96、5以下：128、それより 大きい：256 ピクセル。人の 背たけは その 約8割）。戦闘画面だけは CSS が 決める。 */
/* ---------- 動きの ための 位置（絵ごと。絵を 直しても ここは 変わらない） ----------
 * eyes：まばたきで とじる 目の 四角 [x, y, 幅, 高さ]（ゴーグルの 絵には 無い）。
 * sway：ゆれる 部分の 四角 [x, y, 幅, 高さ, よこの ゆれ, たての ゆれ]（髪の たば など。四角の 中を 1ドット ずらして 描きなおす） */
var AVATAR_MOTION = {
  coder_boy:    { eyes: [[21, 18, 3, 2], [30, 18, 2, 2]] },
  coder_girl:   { eyes: [[17, 18, 3, 2], [27, 18, 3, 2]], sway: [[3, 3, 10, 9, 0, -1]] },
  creator_boy:  { eyes: [[23, 19, 2, 3], [31, 19, 2, 2]] },
  creator_girl: { eyes: [[21, 19, 4, 3], [30, 19, 3, 3]] },
  hacker_boy:   {},
  hacker_girl:  { sway: [[0, 26, 12, 40, 1, 0]] }
};
/* いま している 動き（こうげき・のけぞり）。avatarAct が 始め、時間が 来たら 自分で 終わる */
var AVATAR_ACT_SEC = { attack: 0.45, hurt: 0.4 };
function avatarAct(id, type) {
  var cv = document.getElementById(id);
  if (!cv || !cv._avatar || !AVATAR_ACT_SEC[type]) return;
  if (typeof Juice !== "undefined" && Juice.isLow && Juice.isLow()) return;
  cv._act = { type: type, t0: avatarNow() };
  avatarLoop();
}
function avatarNow() { return (window.performance && performance.now ? performance.now() : Date.now()) / 1000; }

function drawAvatar(canvas, avatar, jobKey, scale, alt, weapon, t) {
  avatar = avatar || {};
  var job = jobDef(jobKey), style = AVATAR_STYLE[job.outfit] || "coder";
  var name = style + "_" + avatarGender(avatar), sp = AVATAR_SPRITES[name], mo = AVATAR_MOTION[name] || {};
  var colors = avatarColors(avatar, job, alt, style), spr = avatarSprite(name, colors);
  var hgt = AVATAR_H * (scale <= 2 ? 0.5 : scale <= 3 ? 0.75 : scale <= 5 ? 1 : 2), wid = hgt * AVATAR_W / AVATAR_H;
  var dpr = window.devicePixelRatio || 1, F = Math.max(1, Math.ceil(hgt * dpr / AVATAR_H));
  if (canvas.width !== AVATAR_W * F || canvas.height !== AVATAR_H * F) { canvas.width = AVATAR_W * F; canvas.height = AVATAR_H * F; }
  if (canvas.id !== "battle-avatar") { canvas.style.width = wid + "px"; canvas.style.height = hgt + "px"; }
  canvas.style.imageRendering = F * AVATAR_H === Math.round(hgt * dpr) ? "pixelated" : "auto";
  var ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  var ox = weapon ? 3 : Math.round((AVATAR_W - sp.w) / 2), oy = AVATAR_H - sp.h - 1;
  var bob = t !== undefined && Math.sin(t * 2.2) > 0.2 ? 1 : 0, waist = Math.round(sp.h * 0.58);

  /* こうげき：上半身が 前へ、手と ぶきが いちど 引いて から 前へ 突く。のけぞり：体が うしろへ、手が 下がり、目を とじる */
  var act = canvas._act, lean = 0, back = 0, mv = null, shut = false;
  if (act && t !== undefined) {
    var q = (t - act.t0) / AVATAR_ACT_SEC[act.type];
    if (q >= 1 || q < 0) canvas._act = null;
    else if (act.type === "attack") {
      var wind = -3 * Math.sin(Math.min(1, q / 0.25) * Math.PI), fwd = q > 0.2 ? 11 * Math.sin((q - 0.2) / 0.8 * Math.PI) : 0;
      mv = [Math.round(wind + fwd), Math.round(-fwd * 0.25)];
      lean = fwd > 4 ? 2 : fwd > 1 ? 1 : wind < -1.5 ? -1 : 0;
    } else {
      var k = Math.sin(q * Math.PI);
      back = -Math.round(3 * k); lean = -Math.round(1.5 * k); mv = [back, Math.round(4 * k)]; shut = true;
    }
  }
  ox += back;

  ctx.drawImage(spr, 0, 0, sp.w, waist, (ox + lean) * F, (oy + bob) * F, sp.w * F, waist * F);
  ctx.drawImage(spr, 0, waist, sp.w, sp.h - waist, ox * F, (oy + waist) * F, sp.w * F, (sp.h - waist) * F);
  var ux = ox + lean, uy = oy + bob;        // 上半身の 左上

  /* ゆれる 部分（髪の たば など）：四角の 中を けして、1ドット ずらして 描きなおす */
  if (mo.sway && t !== undefined) {
    var ph = Math.sin(t * 1.9) > 0.35 ? 1 : 0;
    if (ph) mo.sway.forEach(function (r) {
      ctx.clearRect((ux + r[0]) * F, (uy + r[1]) * F, r[2] * F, r[3] * F);
      ctx.drawImage(spr, r[0], r[1], r[2], r[3], (ux + r[0] + r[4]) * F, (uy + r[1] + r[5]) * F, r[2] * F, r[3] * F);
    });
  }
  /* まばたき（ときどき 0.15秒 とじる。のけぞりの 間は とじた まま）：目の 四角を はだの 色で ぬり、下に 1本 線 */
  if (mo.eyes && t !== undefined && (shut || (t + sp.w * 0.37) % 4.3 < 0.15)) {
    var skin = avatarShade(colors.s || sp.native.s, 0.98);
    mo.eyes.forEach(function (r) {
      ctx.fillStyle = "rgb(" + skin[0] + "," + skin[1] + "," + skin[2] + ")";
      ctx.fillRect((ux + r[0]) * F, (uy + r[1]) * F, r[2] * F, r[3] * F);
      ctx.fillStyle = "#2a1a1c";
      ctx.fillRect((ux + r[0]) * F, (uy + r[1] + r[3] - 1) * F, r[2] * F, F);
    });
  }
  /* 機器の 画面の 光（半透明で 重ねる。動く 画面では ゆっくり 明滅） */
  if (sp.glow) {
    ctx.save(); ctx.scale(F, F);
    PixelArt.glow(ctx, ux + sp.glow[0], uy + sp.glow[1], sp.glow[2], sp.glow[3], 0.2 + (t !== undefined ? 0.05 * Math.sin(t * 1.3) : 0));
    ctx.restore();
  }
  if (weapon && typeof PixelIcon !== "undefined" && PixelIcon.ITEMS[weapon.shape]) avatarHands(ctx, F, sp, ux, uy, weapon, t, mv);
  /* 動かす キャンバス（戦闘・アバターの 画面・メニュー）は、描いた 内容を おぼえて おいて 下の ループが 描きなおす */
  if (AVATAR_LIVE[canvas.id]) { canvas._avatar = [avatar, jobKey, scale, alt, weapon]; avatarLoop(); }
}

/* ---------- 動かす（呼吸・まばたき・髪の ゆれ）。ふだんは 1秒に 10コマ、こうげき・のけぞりの 間は 毎コマ。「ひかえめ」設定では 動かさない ---------- */
var AVATAR_LIVE = { "battle-avatar": 1, "avatar-preview": 1, "menu-avatar-img": 1 };
var avatarLoopOn = false, avatarLast = 0;
function avatarLoop() {
  if (avatarLoopOn) return;
  avatarLoopOn = true;
  (function tick() {
    requestAnimationFrame(tick);
    if (document.hidden) return;
    var now = avatarNow(), slow = now - avatarLast >= 0.1;
    if (slow) avatarLast = now;
    if (typeof Juice !== "undefined" && Juice.isLow && Juice.isLow()) return;
    Object.keys(AVATAR_LIVE).forEach(function (id) {
      var cv = document.getElementById(id), a = cv && cv._avatar;
      if (!a || !cv.offsetParent || !(slow || cv._act)) return;
      var keep = cv._avatar;
      drawAvatar(cv, a[0], a[1], a[2], a[3], a[4], now + (id === "menu-avatar-img" && !cv._act ? 1.7 : 0));
      cv._avatar = keep;
    });
  })();
}
