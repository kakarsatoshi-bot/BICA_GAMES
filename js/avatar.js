/* =========================================================
 * STUDY QUEST アバター と ITの しょくぎょう
 * アバターは 32×48 の ドット絵（3頭身・アニメ調）。絵は 下の paintAvatar が 形を 置いて 描く（文字マップは 使わない）。
 * えらべる もの：すがた（女の子・男の子）・かみがた・かみの いろ・はだの いろ・め。服と かぶりものは しょくぎょうで 決まる。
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
var AVATAR_PART_ORDER = [
  ["gender", "すがた"], ["hair", "かみがた"], ["hairColor", "かみの いろ"], ["skin", "はだの いろ"], ["eyes", "め"]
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
  var a = {};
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

/* ---------- アバターを 描く（v3.13〜：3頭身・アニメ調） ----------
 * 32×48 の ドット絵。モンスターと 同じ 描き方（js/pixelart.js：形を 置くと 立体の かげが つく）で、
 * うしろ髪 → マント・フード → 足 → 体・うで → 服の もよう → 顔 → 目・口 → まえ髪 → かぶりもの → ぶき の 順に 重ねる。
 *   avatar: { gender, hair, hairColor, skin, eyes }   jobKey: しょくぎょう（服・かぶりもの・色）
 *   alt: いろちがいの服   weapon: 手に 持たせる ぶき（js/items.js の そうび。無ければ 持たない）
 * 表示の 大きさは 幅 15×scale、高さ 22.5×scale ピクセル（戦闘画面の アバターだけは CSS が 高さを 決める）。 */
var AVATAR_W = 32, AVATAR_H = 48;
var avatarBuf = null;

/* むかしの セーブ・ランキングには「すがた」が 無い。髪型から 決める（あとで 自分で 変えられる） */
function avatarGender(avatar) {
  if (avatar.gender === "girl" || avatar.gender === "boy") return avatar.gender;
  return avatar.hair === "long" || avatar.hair === "pony" || avatar.hair === "bun" ? "girl" : "boy";
}

function paintAvatar(b, avatar, job, alt, weapon) {
  var P = PixelArt, ramp = P.ramp, mix = P.mix, W = AVATAR_W, DARK = P.DARK;
  var girl = avatarGender(avatar) === "girl";
  var skinC = avatarPart("skin", avatar.skin).colors, hairC = avatarPart("hairColor", avatar.hairColor).colors;
  var hairKey = avatarPart("hair", avatar.hair).key, eyeKey = avatarPart("eyes", avatar.eyes).key;
  function jc(i) { return alt && i < 3 ? avatarAltColor(job.colors[i]) : job.colors[i]; }
  var O = jc(0), o = jc(1), A = jc(2), PC = job.colors[3];
  var G = job.headColors ? job.headColors[0] : "#2a2a3a", g = job.headColors ? job.headColors[1] : "#e05252";
  var skin = ramp(skinC[0], mix(skinC[1], "#5a2a3a", 0.35), "#fff6ea");
  var hair = ramp(hairC[0], mix(hairC[1], "#1b1238", 0.45), "#fff3c4");
  var cloth = ramp(O), clothD = ramp(o), pants = ramp(PC), white = ramp("#f4f4fa", "#5a5a8a", "#ffffff");
  var outfit = job.outfit, gear = job.headgear, x, y, i;
  function over(xx, yy, c) { xx = Math.floor(xx); yy = Math.floor(yy); if (xx >= 0 && yy >= 0 && xx < W && yy < AVATAR_H && b.px[yy * W + xx]) b.px[yy * W + xx] = P.C(c); }
  function overRect(x0, y0, w, h, c) { for (var yy = y0; yy < y0 + h; yy++) for (var xx = x0; xx < x0 + w; xx++) over(xx, yy, c); }

  /* 体の 形（女の子は 細めで スカート、男の子は 肩が 広めで ズボン） */
  var sh = girl ? 4.6 : 5.6, waistY = girl ? 31 : 33, hipW = girl ? 4.2 : 5;

  /* 1. うしろ髪 */
  if (hairKey === "long") b.group(hair, 4, function (m) { m.P([[5, 9], [27, 9], [29, 30], [23, 33], [16, 31], [9, 33], [3, 30]]); });
  if (hairKey === "pony") b.group(hair, 3, function (m) { m.S(24, 6, 29, 13, 5); m.S(29, 13, 28.4, 24, 4); m.S(28.4, 24, 27, 28, 2.4); });
  if (hairKey === "bun") b.group(hair, 3, function (m) { m.E(16, 1.8, 4.6, 2.8); });

  /* 2. マント・フード（うしろ） */
  if (outfit === "cape") b.group(cloth, 4, function (m) { m.P([[16 - sh - 2, 22], [16 + sh + 2, 22], [25, 41], [21, 39.5], [16, 41], [11, 39.5], [7, 41]]); });
  if (outfit === "hoodie") b.group(clothD, 2.5, function (m) { m.E(16, 21.5, 7.4, 3.2); });

  /* 3. 足・くつ */
  if (girl) {
    b.group(skin, 1.6, function (m) { m.S(13.8, 36, 13.8, 43.6, 2.6); m.S(18.2, 36, 18.2, 43.6, 2.6); });
    overRect(12, 41, 4, 3, white[2]); overRect(17, 41, 4, 3, white[2]);   // くつした
  } else {
    b.group(pants, 2.4, function (m) { m.P([[11.2, 32], [15.6, 32], [15.2, 44.4], [11.8, 44.4]]); m.P([[16.4, 32], [20.8, 32], [20.2, 44.4], [16.8, 44.4]]); });
  }
  b.group(ramp("#5a3a2a"), 1.6, function (m) { m.E(13.4, 45.4, 2.8, 1.8); m.E(18.6, 45.4, 2.8, 1.8); });

  /* 4. スカート／コートの すそ */
  if (outfit === "coat") {
    b.group(cloth, 3.4, function (m) { m.P([[16 - sh, 23], [16 + sh, 23], [16 + sh + 2.2, 39.4], [16 - sh - 2.2, 39.4]]); });
  } else if (girl) {
    b.group(pants, 3, function (m) { m.P([[16 - hipW, 29.4], [16 + hipW, 29.4], [23.6, 38], [8.4, 38]]); });
    for (x = 10; x < 23; x += 3) for (y = 33; y < 38; y++) over(x, y, pants[1]);   // ひだ
  }

  /* 5. うで・手 */
  var armC = outfit === "vest" ? cloth : outfit === "cape" ? white : cloth;
  b.group(armC, 1.8, function (m) { m.S(16 - sh, 23.4, 16 - sh - 1.6, 31, girl ? 2.8 : 3.4); m.S(16 + sh, 23.4, 16 + sh + 1.6, 31, girl ? 2.8 : 3.4); });
  b.group(skin, 1.4, function (m) { m.E(16 - sh - 1.8, 32.4, 1.7, 1.7); m.E(16 + sh + 1.8, 32.4, 1.7, 1.7); });

  /* 6. どう */
  var bodyC = outfit === "vest" ? ramp(A) : outfit === "cape" ? white : cloth;
  if (outfit !== "coat") b.group(bodyC, 3, function (m) { m.P([[16 - sh, 22], [16 + sh, 22], [16 + hipW, waistY], [16 - hipW, waistY]]); });
  var tx0 = Math.ceil(16 - hipW), tx1 = Math.floor(16 + hipW) - 1;

  /* 7. 服の もよう */
  if (outfit === "hoodie") {
    overRect(13, 22, 6, 1, clothD[1]); over(14, 24, A); over(14, 25, A); over(17, 24, A); over(17, 25, A);
    overRect(13, waistY - 4, 6, 1, clothD[1]);
  } else if (outfit === "jacket") {
    overRect(15, 22, 2, waistY - 22, white[3]); overRect(14, 22, 1, 3, clothD[1]); overRect(17, 22, 1, 3, clothD[1]);
    overRect(18, 25, 2, 2, A);
  } else if (outfit === "vest") {
    overRect(15, 22, 2, waistY - 22, O); over(14, 22, O); over(17, 22, O);
  } else if (outfit === "coat") {
    overRect(15.5, 23, 1, 16, clothD[1]); overRect(14, 22, 4, 2, white[3]); over(18, 26, A); over(18, 27, A); overRect(12, 31, 3, 1, clothD[1]);
  } else if (outfit === "suit") {
    overRect(14, 22, 4, 1, white[3]); overRect(15, 23, 2, 1, white[3]); overRect(15, 24, 2, 5, A); over(15, 29, A);
    for (i = 0; i < 4; i++) { over(13 + i * 0.5, 22 + i, clothD[1]); over(18 - i * 0.5, 22 + i, clothD[1]); }
  } else if (outfit === "cape") {
    overRect(15, 24, 2, 2, A); over(15, 24, "#ffffff");
    b.group(cloth, 1.8, function (m) { m.E(16 - sh, 22.8, 3, 2); m.E(16 + sh, 22.8, 3, 2); });
    overRect(tx0, waistY - 2, tx1 - tx0 + 1, 1, A);
  } else if (outfit === "stripe") {
    for (y = 24; y < waistY; y += 3) { overRect(tx0 - 3, y, tx1 - tx0 + 7, 1, A); }
  }
  if (!girl && outfit !== "coat") overRect(tx0, waistY - 1, tx1 - tx0 + 1, 1, mix(PC, "#000000", 0.35));   // ベルト

  /* 8. くび・顔 */
  b.group(skin, 1.6, function (m) { m.R(14.6, 20, 2.8, 3); });
  b.group(skin, 7, function (m) { m.E(16, 12, 9.4, 8); m.E(16, 15.6, 7, 5.8); });

  /* 9. 目・口・ほお */
  var iris = P.C(hairKey && avatarPart("hairColor", avatar.hairColor).key === "black" ? "#5a7ad8" : mix(hairC[0], "#2a2a6a", 0.25));
  var lash = P.C(mix(hairC[1], "#141423", 0.7));
  /* 大きな 目：上の まつげ → こい ひとみ（白い ひかり）→ ひとみ → 明るい ひとみ。女の子は まつげが はねて、目が 1段 たて長 */
  [[9, -1], [19, 1]].forEach(function (e) {
    var ex = e[0], inner = e[1] < 0 ? ex + 3 : ex, outer = e[1] < 0 ? ex - 1 : ex + 4;
    if (eyeKey === "dot") { b.rect(ex + 1, 13, 2, 2, lash); b.set(ex + 1, 13, "#ffffff"); return; }
    if (eyeKey === "smile") { b.set(ex, 14, lash); b.set(ex + 1, 13, lash); b.set(ex + 2, 13, lash); b.set(ex + 3, 14, lash); return; }
    b.rect(ex, 11, 4, 1, lash); if (girl) { b.set(outer, 11, lash); b.set(outer, 12, lash); }
    b.rect(ex, 12, 4, 2, mix(iris, "#141423", 0.5));
    b.rect(ex, 14, 4, 1, iris);
    b.rect(ex + 1, 12, 2, 2, mix(iris, "#141423", 0.8));            // ひとみの 中心
    b.set(e[1] < 0 ? ex : ex + 3, 12, "#ffffff"); b.set(e[1] < 0 ? ex + 2 : ex + 1, 14, mix(iris, "#ffffff", 0.6));
    if (girl) { b.rect(ex, 15, 4, 1, mix(iris, "#ffffff", 0.45)); b.set(inner, 15, mix(skinC[0], iris, 0.3)); }
    else { b.rect(ex + 1, 15, 2, 1, mix(skinC[1], "#5a2a3a", 0.25)); }
  });
  if (eyeKey === "glasses") {
    var L = "#7ab0f0";
    [[8, 13], [18, 23]].forEach(function (q) { b.rect(q[0], 10, q[1] - q[0] + 1, 1, L); b.rect(q[0], 16, q[1] - q[0] + 1, 1, L); b.rect(q[0], 10, 1, 7, L); b.rect(q[1], 10, 1, 7, L); });
    b.rect(14, 12, 4, 1, L);
  }
  var blush = mix(skinC[0], "#ff7a9a", 0.45);
  b.rect(7, 16, 2, 1, blush); b.rect(23, 16, 2, 1, blush);
  if (eyeKey === "smile") b.rect(15, 18, 2, 2, "#c0505a"); else b.rect(15, 18, 2, 1, mix(skinC[1], "#c0505a", 0.6));

  /* 10. まえ髪（ぎざぎざの 前髪と、顔の よこの 毛） */
  var sideLen = hairKey === "long" ? 25 : hairKey === "pony" || hairKey === "bun" ? 17 : girl ? 18 : 14;
  b.group(hair, 4, function (m) {
    m.F(function (px, py) {
      var inCap = Math.pow((px - 16) / 11, 2) + Math.pow((py - 10) / 9.4, 2) <= 1;
      var fringe = 8.4 + Math.abs(((px + 1.5) % 5) - 2.5) * 1.2 + (Math.abs(px - 16) > 7 ? 2.4 : 0);
      return inCap && py < fringe;
    });
    m.S(6.6, 9, 6.2, sideLen, 2.8); m.S(25.4, 9, 25.8, sideLen, 2.8);
    if (hairKey === "spiky") [[8.5, 4.6, 6.5, 2.4], [12, 2.8, 10.5, -0.2], [16.5, 2, 17.5, -1], [20.5, 2.6, 22.5, -0.4], [24, 4.4, 26.5, 2.2]].forEach(function (q) {
      m.P([[q[0] - 2.4, q[1] + 2.4], [q[2], q[3]], [q[0] + 2.4, q[1] + 2.4]]);
    });
  });
  /* 髪の つや（天使の 輪） */
  for (x = 9; x <= 22; x++) if (x < 14 || x > 16) over(x, 4 + Math.round(Math.pow(x - 16, 2) / 36), hair[4]);
  if (hairKey === "pony") { b.rect(24, 6, 2, 2, A); }

  /* 11. かぶりもの */
  if (gear === "phones" || gear === "headset") {
    b.group(ramp(G), 1.4, function (m) { m.F(function (px, py) { var d = Math.sqrt(Math.pow((px - 16) / 11.6, 2) + Math.pow((py - 11) / 11, 2)); return d > 0.9 && d < 1.05 && py < 10; }); });
    b.group(ramp(G), 2, function (m) { m.E(5, 12.4, 2.4, 3.6); m.E(27, 12.4, 2.4, 3.6); });
    b.rect(4, 12, 1, 2, g); b.rect(27, 12, 1, 2, g);
    if (gear === "headset") { b.line(5, 15, 10, 19, G); b.rect(10, 19, 2, 1, g); }
  } else if (gear === "beret") {
    b.group(ramp(G), 3, function (m) { m.E(17.5, 2.8, 9.6, 3.6); }); b.rect(18, 0, 1, 1, g);
  } else if (gear === "cap") {
    b.group(ramp(G), 3, function (m) { m.F(function (px, py) { return Math.pow((px - 16) / 10.8, 2) + Math.pow((py - 6) / 6.2, 2) <= 1 && py < 6.6; }); });
    b.group(ramp(g), 1.4, function (m) { m.R(4, 6.2, 17, 2); });
  } else if (gear === "visor") {
    b.rect(6, 11, 20, 5, G); b.rect(7, 12, 18, 1, g); b.rect(8, 13, 16, 1, mix(g, "#ffffff", 0.4));
  } else if (gear === "hood") {
    b.group(ramp(G, g), 3, function (m) { m.F(function (px, py) { return Math.pow((px - 16) / 12, 2) + Math.pow((py - 10.6) / 10.6, 2) <= 1 && !(Math.pow((px - 16) / 8.6, 2) + Math.pow((py - 13.4) / 7.4, 2) <= 1) && py < 21; }); });
  } else if (gear === "crown") {
    b.group(ramp(G), 2, function (m) { m.P([[10, 4.6], [9.6, 0], [13, 2.6], [16, -0.6], [19, 2.6], [22.4, 0], [22, 4.6]]); });
    b.rect(15.5, 2, 1, 1, "#e8483a");
  }

  /* 12. ぶき（右手に 持つ。js/items.js の ITEM_HELD を 2倍に して 置く） */
  var held = weapon && typeof ITEM_HELD !== "undefined" ? ITEM_HELD[weapon.shape] : null;
  if (held) {
    var hx = Math.round(16 + sh + 0.4);
    Object.keys(held).forEach(function (ry) {
      held[ry].split("").forEach(function (ch, ci) {
        if (ch === ".") return;
        b.rect(hx + ci * 2, 33 + (ry - 15) * 2, 2, 2, weapon.colors[ch - 1]);
      });
    });
    b.group(skin, 1.4, function (m) { m.E(hx + 2.6, 32.6, 1.7, 1.7); });
  }
  b.outline();
}

function drawAvatar(canvas, avatar, jobKey, scale, alt, weapon) {
  var P = PixelArt;
  if (!avatarBuf) avatarBuf = new P.Buf(AVATAR_W, AVATAR_H);
  avatarBuf.clear();
  paintAvatar(avatarBuf, avatar || {}, jobDef(jobKey), alt, weapon);
  var src = avatarBuf.render(), w = Math.round(15 * scale), h = Math.round(22.5 * scale);
  var dpr = window.devicePixelRatio || 1, F = Math.max(1, Math.ceil(w * dpr / AVATAR_W));
  canvas.width = AVATAR_W * F; canvas.height = AVATAR_H * F;
  if (canvas.id !== "battle-avatar") { canvas.style.width = w + "px"; canvas.style.height = h + "px"; }
  canvas.style.imageRendering = "auto";
  var ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(src, 0, 0, canvas.width, canvas.height);
}
