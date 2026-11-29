/* =========================================================
 * STUDY QUEST アバター と ITの しょくぎょう
 * アバターは 64×64 の ドット絵（約2.4頭身。足を ひらいて 構え、髪や 布が ゆれる）。絵は 下の paintAvatar が 形を 置いて 描く（文字マップは 使わない）。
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

/* ---------- アバターを 描く（v3.13〜） ----------
 * 64×64 の ドット絵（約2.4頭身。右がわは ぶきの ために あけて ある）。
 * 大きな 頭と 目、房に 分かれた 髪、足を ひらいた 構え、大きめの 手と ブーツ。右手に ぶきを 持つ。
 * 髪・マフラー・マント・スカートの すそは t（秒）で 少し ゆれる。体は 呼吸で 上下し、ときどき まばたきする。
 * モンスターと 同じ 描き方（js/pixelart.js：形を 置くと 立体の かげが つく）。重ねる 順：
 *   うしろ髪 → マント・マフラーの はし → 足・ブーツ → スカート／上着 → どう・服 → ぶき → うで・手 → くび・マフラー → 顔・目 → まえ髪 → かぶりもの
 *   avatar: { gender, hair, hairColor, skin, eyes }   job: しょくぎょう（服・かぶりもの・色）
 *   alt: いろちがいの服   weapon: 手に 持つ ぶき（js/items.js の そうび。絵は js/pixelicons.js の ITEMS） */
var AVATAR_W = 64, AVATAR_H = 64;
var avatarBuf = null, avatarWeaponBuf = null;

/* むかしの セーブ・ランキングには「すがた」が 無い。髪型から 決める（あとで 自分で 変えられる） */
function avatarGender(avatar) {
  if (avatar.gender === "girl" || avatar.gender === "boy") return avatar.gender;
  return avatar.hair === "long" || avatar.hair === "pony" || avatar.hair === "bun" ? "girl" : "boy";
}

function paintAvatar(b, avatar, job, alt, weapon, t) {
  var P = PixelArt, ramp = P.ramp, mix = P.mix, W = AVATAR_W;
  t = t === undefined ? 0.6 : t;
  var girl = avatarGender(avatar) === "girl";
  var skinC = avatarPart("skin", avatar.skin).colors, hairDef = avatarPart("hairColor", avatar.hairColor), hairC = hairDef.colors;
  var hairKey = avatarPart("hair", avatar.hair).key, eyeKey = avatarPart("eyes", avatar.eyes).key;
  function jc(i) { return alt && i < 3 ? avatarAltColor(job.colors[i]) : job.colors[i]; }
  var O = jc(0), o = jc(1), A = jc(2), PC = job.colors[3];
  var G = job.headColors ? job.headColors[0] : "#2a2a3a", g = job.headColors ? job.headColors[1] : "#e05252";
  var skin = ramp(skinC[0], mix(skinC[1], "#5a2a3a", 0.4), "#fff6ea");
  var hair = ramp(hairC[0], mix(hairC[1], "#1b1238", 0.5), "#fff3c4");
  var cloth = ramp(O), clothD = ramp(o), pants = ramp(PC), white = ramp("#f4f4fa", "#5a5a8a", "#ffffff");
  var boot = ramp("#6a4630"), accent = ramp(A);
  var outfit = job.outfit, gear = job.headgear, x, y, i;
  /* うごき：呼吸（0か1ドット）、ゆれ、まばたき */
  var hy = Math.sin(t * 2.2) > 0.2 ? 1 : 0, sw = Math.sin(t * 2.4) * 2, sw2 = Math.sin(t * 2.4 + 1.2) * 1.5;
  var blink = (t % 4.1) < 0.14;
  function over(xx, yy, c) { xx = Math.floor(xx); yy = Math.floor(yy); if (xx >= 0 && yy >= 0 && xx < W && yy < AVATAR_H && b.px[yy * W + xx]) b.px[yy * W + xx] = P.C(c); }
  function overRect(x0, y0, w, h, c) { for (var yy = y0; yy < y0 + h; yy++) for (var xx = x0; xx < x0 + w; xx++) over(xx, yy, c); }

  var cx = 30;                                        // 体の 中心
  var by = 31 + hy, wy = (girl ? 42 : 43.6) + hy;     // どうの 上と 下
  var shW = girl ? 6.4 : 7.4, armW = girl ? 4 : 4.6;

  /* 1. うしろ髪（頭より ひとまわり 大きい かたまり） */
  if (hairKey === "long") b.group(hair, 5, function (m) { m.P([[14, 14 + hy], [46, 14 + hy], [48 + sw * 0.4, 44 + hy], [42 + sw2 * 0.3, 50 + hy], [36, 46 + hy], [30, 49 + hy], [24, 46 + hy], [18 + sw2 * 0.3, 50 + hy], [12 + sw * 0.4, 44 + hy]]); });
  else if (hairKey === "pony") b.group(hair, 4, function (m) { m.E(cx, 18 + hy, 15, 12.6); m.S(17, 9 + hy, 9, 15 + hy, 7.4); m.S(9, 15 + hy, 7.6 + sw2 * 0.5, 30 + hy, 6.4); m.S(7.6 + sw2 * 0.5, 30 + hy, 10 + sw, 40 + hy, 3.6); });
  else if (hairKey === "bun") b.group(hair, 4, function (m) { m.E(cx, 18 + hy, 15, 12.6); m.E(cx, 3.6 + hy, 6.4, 4); });
  else if (hairKey === "spiky") b.group(hair, 3.4, function (m) { m.E(cx, 17 + hy, 14.6, 12); [[15, 12, 8, 7], [14.4, 19, 6.6, 19], [16, 25.4, 9, 28], [45, 12, 52, 7], [45.6, 19, 53.4, 19], [44, 25.4, 51, 28]].forEach(function (q) { m.P([[q[0], q[1] - 3.6 + hy], [q[2], q[3] + hy], [q[0], q[1] + 3.6 + hy]]); }); });
  else b.group(hair, 4.4, function (m) { m.E(cx, 18.4 + hy, girl ? 16 : 14.8, girl ? 13.6 : 12.4); if (girl) { m.P([[15, 26 + hy], [13 + sw2 * 0.4, 33 + hy], [20, 30 + hy]]); m.P([[45, 26 + hy], [47 + sw2 * 0.4, 33 + hy], [40, 30 + hy]]); } });

  /* 2. マント・マフラーの はし・フード（うしろ） */
  if (outfit === "cape") b.group(cloth, 6, function (m) { m.P([[cx - shW - 2, by], [cx + shW + 2, by], [43, 55], [36, 52.6], [cx, 55.6], [24, 52.6], [15 + sw * 0.5, 57], [12 + sw, 50]]); });
  else if (outfit !== "coat" && outfit !== "suit") b.group(accent, 2.6, function (m) { m.S(25, by + 2, 18 + sw2 * 0.6, by + 6.6, 4.4); m.S(18 + sw2 * 0.6, by + 6.6, 13 + sw, by + 12, 3); });
  if (outfit === "hoodie") b.group(clothD, 3, function (m) { m.E(cx, by + 0.6, 10.4, 4.6); });

  /* 3. 足・ブーツ（足を ひらいて 立つ） */
  if (girl) b.group(skin, 2.6, function (m) { m.S(27, 47, 24.8, 55, 4.4); m.S(33, 47, 35.2, 55, 4.4); });
  else b.group(pants, 3, function (m) { m.P([[23.6, 43], [29.8, 43], [27.6, 56.4], [21.4, 56.4]]); m.P([[30.2, 43], [36.4, 43], [38.6, 56.4], [32.4, 56.4]]); });
  b.group(boot, 3, function (m) {
    m.S(24.6, 55, 23.6, 59.6, 6); m.E(22.4, 60.8, 5, 2.8);
    m.S(35.4, 55, 36.4, 59.6, 6); m.E(37.6, 60.8, 5, 2.8);
  });
  overRect(21, 54, 7, 1, boot[4]); overRect(32, 54, 7, 1, boot[4]);

  /* 4. スカート／ながい 上着 */
  if (outfit === "coat") {
    b.group(cloth, 4.4, function (m) { m.P([[cx - shW, by], [cx + shW, by], [cx + shW + 3.6, 54], [cx - shW - 3.6 + sw * 0.3, 54]]); });
  } else if (girl) {
    b.group(pants, 3.6, function (m) { m.P([[24.4, wy - 1.6], [35.6, wy - 1.6], [40, 50.4], [35, 51.6], [30, 50.6], [25, 51.6], [20 + sw * 0.3, 50.4]]); });
    for (x = 23; x < 39; x += 4) for (y = Math.round(wy) + 2; y < 51; y++) over(x, y, pants[1]);
  }

  /* 5. どう（女の子は ウエストを しぼる） */
  var bodyC = outfit === "vest" ? accent : outfit === "cape" ? white : cloth;
  if (outfit !== "coat") b.group(bodyC, 3.6, function (m) {
    if (girl) m.P([[cx - shW, by], [cx + shW, by], [cx + 4.8, by + 7], [cx + 5.6, wy], [cx - 5.6, wy], [cx - 4.8, by + 7]]);
    else m.P([[cx - shW, by], [cx + shW, by], [cx + 6.4, wy], [cx - 6.4, wy]]);
  });
  var mx = cx - 1, wyi = Math.round(wy);
  if (outfit === "hoodie") { overRect(mx - 3, wyi - 5, 8, 1, clothD[1]); overRect(mx - 2, by + 2, 1, 4, A); overRect(mx + 3, by + 2, 1, 4, A); }
  else if (outfit === "jacket") { overRect(mx - 1, by, 4, wyi - by, white[3]); overRect(mx - 2, by, 1, 6, clothD[1]); overRect(mx + 3, by, 1, 6, clothD[1]); overRect(mx + 5, by + 4, 2, 2, A); }
  else if (outfit === "vest") { overRect(mx - 1, by, 4, wyi - by, O); }
  else if (outfit === "coat") { overRect(mx + 1, by + 2, 1, 20, clothD[1]); overRect(mx - 2, by, 6, 3, white[3]); overRect(mx + 5, by + 5, 1, 3, A); overRect(mx - 5, by + 12, 4, 1, clothD[1]); }
  else if (outfit === "suit") { overRect(mx - 2, by, 6, 1, white[3]); overRect(mx - 1, by + 1, 4, 1, white[3]); overRect(mx, by + 2, 2, 7, A); for (i = 0; i < 6; i++) { over(mx - 3 + i * 0.5, by + i, clothD[1]); over(mx + 4 - i * 0.5, by + i, clothD[1]); } }
  else if (outfit === "cape") { overRect(mx, by + 3, 2, 3, A); over(mx, by + 3, "#ffffff"); overRect(cx - 5, wyi - 2, 11, 1, A); }
  else if (outfit === "stripe") { for (y = by + 3; y < wy; y += 3) overRect(cx - 8, y, 16, 1, A); }
  if (!girl && outfit !== "coat") { overRect(cx - 6, wyi - 1, 13, 1, mix(PC, "#000000", 0.4)); overRect(cx - 1, wyi - 1, 2, 1, "#d9b040"); }

  /* 6. ぶき（右手で 持ち、先を ななめ上へ。絵は js/pixelicons.js の そうびアイコン） */
  var lhx = cx - shW - 5.4, lhy = by + 14.4, rhx = cx + shW + 6.2, rhy = by + 11.4;
  if (weapon && typeof PixelIcon !== "undefined" && PixelIcon.ITEMS[weapon.shape]) {
    if (!avatarWeaponBuf) avatarWeaponBuf = new P.Buf(24, 24);
    var wb = avatarWeaponBuf;
    wb.clear(); PixelIcon.ITEMS[weapon.shape](wb, weapon.colors); wb.outline();
    for (y = 0; y < 24; y++) for (x = 0; x < 24; x++) { var wc = wb.px[y * 24 + x]; if (wc) b.set(Math.round(rhx) - 5 + x, Math.round(rhy) - 19 + y, wc); }
  }
  /* 7. うで（体から 少し はなして 下ろす。右手は ぶきを 持って 前へ）と 大きめの 手 */
  var sleeve = outfit === "cape" ? white : cloth;
  b.group(sleeve, 2.6, function (m) {
    m.S(cx - shW + 0.6, by + 2, cx - shW - 4, by + 8, armW); m.S(cx - shW - 4, by + 8, lhx, by + 12, armW);
    m.S(cx + shW - 0.6, by + 2, cx + shW + 4, by + 7.6, armW); m.S(cx + shW + 4, by + 7.6, rhx - 0.6, rhy - 1.6, armW);
  });
  b.group(skin, 2.2, function (m) { m.E(lhx, lhy, 2.8, 2.9); m.E(rhx, rhy, 2.9, 2.9); });
  if (outfit === "stripe") for (y = by + 3; y < by + 12; y += 3) { overRect(Math.round(lhx) - 2, y, 6, 1, A); overRect(Math.round(rhx) - 5, y, 7, 1, A); }
  if (outfit === "cape") b.group(cloth, 2.4, function (m) { m.E(cx - shW, by + 1, 4.2, 2.8); m.E(cx + shW, by + 1, 4.2, 2.8); });

  /* 8. くび・マフラー */
  b.group(ramp(mix(skinC[0], skinC[1], 0.6), mix(skinC[1], "#5a2a3a", 0.4)), 2, function (m) { m.R(cx - 2, 28 + hy, 4, 4.4); });
  if (outfit !== "cape" && outfit !== "coat" && outfit !== "suit") b.group(accent, 2.4, function (m) { m.P([[cx - 6.6, by - 1.6], [cx + 6.6, by - 1.6], [cx + 5.8, by + 2.6], [cx - 5.8, by + 2.6]]); });

  /* 9. 顔（大きな まるい あたまに、下へ 細くなる あご） */
  b.group(skin, 9, function (m) { m.E(cx, 16.4 + hy, 13, 11.6); m.P([[cx - 12.4, 19 + hy], [cx + 12.4, 19 + hy], [cx + 5.6, 29.6 + hy], [cx - 5.6, 29.6 + hy]]); });
  var iris = P.C(hairDef.key === "black" ? "#4a7ae0" : hairDef.key === "silver" ? "#d0504a" : hairDef.key === "blonde" ? "#3a9a7a" : mix(hairC[0], "#2a2a8a", 0.2));
  var ink = P.C("#201828"), ey = 17 + hy, eh = girl ? 6 : 5;
  /* 目（5ドット幅）：太い 上まつげ、こい → 明るい ひとみ、黒い どうこう、左上に 大きな ひかり、右下に 小さな ひかり */
  [[cx - 9, -1], [cx + 4, 1]].forEach(function (e) {
    var ex = e[0], outer = e[1] < 0 ? ex : ex + 4;
    if (eyeKey === "smile" || blink) { b.set(ex, ey + 3, ink); b.rect(ex + 1, ey + 2, 3, 1, ink); b.set(ex + 4, ey + 3, ink); return; }
    if (eyeKey === "dot") { b.rect(ex + 1, ey + 1, 3, 4, ink); b.rect(ex + 1, ey + 1, 1, 2, "#ffffff"); return; }
    b.rect(ex, ey, 5, 1, ink); b.rect(ex + 1, ey - 1, 3, 1, ink);            // 上まつげ（まんなかを 太く）
    b.set(outer, ey + 1, ink); if (girl) { b.set(e[1] < 0 ? ex - 1 : ex + 5, ey, ink); b.set(e[1] < 0 ? ex - 1 : ex + 5, ey - 1, ink); }
    for (i = 1; i <= eh - 1; i++) b.rect(ex + (i === 1 && e[1] < 0 ? 1 : 0), ey + i, i === 1 ? 4 : 5, 1, mix(iris, i <= 2 ? "#141423" : "#ffffff", i <= 2 ? 0.5 - (i - 1) * 0.3 : (i - 3) * 0.3));
    b.rect(ex + 1, ey + 2, 3, 2, mix(iris, "#0a0814", 0.85));                 // どうこう
    b.rect(ex + (e[1] < 0 ? 1 : 0), ey + 1, 2, 2, "#ffffff");                 // 大きな ひかり
    b.set(ex + 3, ey + eh - 2, "#ffffff");
    b.rect(ex + 1, ey + eh, 3, 1, mix(skinC[1], "#5a2a3a", 0.35));            // 下まぶた
  });
  if (eyeKey === "glasses") {
    var L = "#8fc0ff";
    [[cx - 10, cx - 4], [cx + 3, cx + 9]].forEach(function (q) { b.rect(q[0], ey - 2, q[1] - q[0] + 1, 1, L); b.rect(q[0], ey + eh + 1, q[1] - q[0] + 1, 1, L); b.rect(q[0], ey - 2, 1, eh + 4, L); b.rect(q[1], ey - 2, 1, eh + 4, L); });
    b.rect(cx - 3, ey + 1, 6, 1, L);
  }
  var blush = mix(skinC[0], "#ff6a8a", 0.45);
  b.rect(cx - 11, ey + 7, 3, 1, blush); b.rect(cx + 8, ey + 7, 3, 1, blush);
  b.set(cx, ey + 7, mix(skinC[1], "#5a2a3a", 0.25));                           // はな
  var lip = mix(skinC[1], "#902838", 0.75);
  if (eyeKey === "smile") { b.rect(cx - 2, ey + 9, 4, 2, "#a03848"); b.rect(cx - 2, ey + 9, 4, 1, "#ffffff"); }
  else { b.set(cx - 2, ey + 9, lip); b.rect(cx - 1, ey + 10, 2, 1, lip); b.set(cx + 1, ey + 9, lip); }   // ほほえみ

  /* 10. まえ髪（とがった 房に 分かれる）、顔の よこに たれる 毛、てっぺんの はねた 毛 */
  var lockLen = (hairKey === "long" ? 42 : girl ? 31 : 23) + hy;
  b.group(hair, 5.4, function (m) {
    m.F(function (px, py) {
      var inCap = Math.pow((px - cx) / 15.4, 2) + Math.pow((py - 14.6 - hy) / 13.6, 2) <= 1;
      var u = ((px - cx + 21) % 7) / 7, tooth = (u < 0.5 ? u : 1 - u) * 2;      // 0〜1 の 山
      var fr = 13.4 + hy + tooth * 3.6 - (px > cx + 1 && px < cx + 6 ? 2 : 0);
      return inCap && py < fr;
    });
    m.P([[cx - 14.6, 12 + hy], [cx - 9.4, 13 + hy], [cx - 11 + (girl ? sw2 * 0.2 : 0), lockLen], [cx - 14.8, lockLen - 5]]);
    m.P([[cx + 14.6, 12 + hy], [cx + 9.4, 13 + hy], [cx + 11 + (girl ? sw2 * 0.2 : 0), lockLen], [cx + 14.8, lockLen - 5]]);
    m.P([[cx - 1, 3.6 + hy], [cx + 4.4 + sw2 * 0.4, -1 + hy], [cx + 2.6, 4 + hy]]);
    if (hairKey === "spiky") [[20, 5, 16, -0.4], [26.4, 3, 25, -2.4], [33.6, 3, 35, -2.4], [40, 5, 44, -0.4]].forEach(function (q) { m.P([[q[0] - 3.6, q[1] + 4 + hy], [q[2], q[3] + hy], [q[0] + 3.6, q[1] + 4 + hy]]); });
  });
  for (x = cx - 10; x <= cx + 10; x++) if (Math.abs(x - cx + 1) > 1 && Math.abs(x - cx) !== 6) { y = 6 + hy + Math.round(Math.pow(x - cx, 2) / 40); over(x, y, hair[4]); over(x, y + 1, hair[3]); }
  if (hairKey === "pony") b.group(accent, 2, function (m) { m.E(15.6, 10.4 + hy, 2.6, 3.2); });

  /* 11. かぶりもの */
  if (gear === "phones" || gear === "headset") {
    b.group(ramp(G), 1.8, function (m) { m.F(function (px, py) { var d = Math.sqrt(Math.pow((px - cx) / 16.4, 2) + Math.pow((py - 15.6 - hy) / 15.6, 2)); return d > 0.9 && d < 1.04 && py < 11 + hy; }); });
    b.group(ramp(G), 3, function (m) { m.E(cx - 15.4, 18.6 + hy, 3.4, 5.2); m.E(cx + 15.4, 18.6 + hy, 3.4, 5.2); });
    b.rect(cx - 17, 17 + hy, 1, 4, g); b.rect(cx + 16, 17 + hy, 1, 4, g);
    if (gear === "headset") { b.line(cx - 15, 24 + hy, cx - 7, 27 + hy, G); b.rect(cx - 7, 26 + hy, 3, 2, g); }
  } else if (gear === "beret") {
    b.group(ramp(G), 4, function (m) { m.E(cx - 2.4, 4.6 + hy, 13.6, 5); }); b.rect(cx - 3, hy, 2, 1, g);
  } else if (gear === "cap") {
    b.group(ramp(G), 4, function (m) { m.F(function (px, py) { return Math.pow((px - cx) / 15.6, 2) + Math.pow((py - 9.6 - hy) / 9, 2) <= 1 && py < 10.6 + hy; }); });
    b.group(ramp(g), 1.8, function (m) { m.P([[cx - 12, 10 + hy], [cx + 12, 10 + hy], [cx + 14, 13 + hy], [cx - 14, 13 + hy]]); });
  } else if (gear === "visor") {
    b.rect(cx - 12, ey - 2, 24, 7, G); b.rect(cx - 11, ey - 1, 22, 2, g); b.rect(cx - 10, ey + 1, 20, 1, mix(g, "#ffffff", 0.4));
  } else if (gear === "hood") {
    b.group(ramp(G, g), 4.4, function (m) { m.F(function (px, py) { return Math.pow((px - cx) / 17, 2) + Math.pow((py - 16 - hy) / 15.6, 2) <= 1 && !(Math.pow((px - cx) / 12, 2) + Math.pow((py - 19.6 - hy) / 10.6, 2) <= 1) && py < 31 + hy; }); });
  } else if (gear === "crown") {
    b.group(ramp(G), 2.4, function (m) { m.P([[cx - 8, 6 + hy], [cx - 9, 0 + hy], [cx - 4, 3.4 + hy], [cx, -1 + hy], [cx + 4, 3.4 + hy], [cx + 9, 0 + hy], [cx + 8, 6 + hy]]); });
    b.rect(cx - 1, 2 + hy, 2, 2, "#e8483a");
  }
  b.outline("#1c1428");
}

/* 1枚 描く（t を 省くと 止まった 絵）。表示は 22.5×scale ピクセルの 正方形（戦闘画面の アバターだけは CSS が 高さを 決める） */
function drawAvatar(canvas, avatar, jobKey, scale, alt, weapon, t) {
  var P = PixelArt;
  if (!avatarBuf) avatarBuf = new P.Buf(AVATAR_W, AVATAR_H);
  avatarBuf.clear();
  paintAvatar(avatarBuf, avatar || {}, jobDef(jobKey), alt, weapon, t);
  var src = avatarBuf.render(), h = Math.round(22.5 * scale), w = Math.round(h * AVATAR_W / AVATAR_H);
  var dpr = window.devicePixelRatio || 1, F = Math.max(1, Math.ceil(w * dpr / AVATAR_W));
  if (canvas.width !== AVATAR_W * F || canvas.height !== AVATAR_H * F) { canvas.width = AVATAR_W * F; canvas.height = AVATAR_H * F; }
  if (canvas.id !== "battle-avatar") { canvas.style.width = w + "px"; canvas.style.height = h + "px"; }
  canvas.style.imageRendering = "auto";
  var ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(src, 0, 0, canvas.width, canvas.height);
  /* 動かす キャンバス（戦闘・アバターの 画面・メニュー）は、描いた 内容を おぼえて おいて 下の ループが 描きなおす */
  if (AVATAR_LIVE[canvas.id]) { canvas._avatar = [avatar, jobKey, scale, alt, weapon]; avatarLoop(); }
}

/* ---------- 動かす（呼吸・髪や 布の ゆれ・まばたき）。1秒に 8コマ。「ひかえめ」設定では 動かさない ---------- */
var AVATAR_LIVE = { "battle-avatar": 1, "avatar-preview": 1, "menu-avatar-img": 1 };
var avatarLoopOn = false, avatarLast = 0;
function avatarLoop() {
  if (avatarLoopOn) return;
  avatarLoopOn = true;
  (function tick() {
    requestAnimationFrame(tick);
    var now = (window.performance && performance.now ? performance.now() : Date.now()) / 1000;
    if (now - avatarLast < 0.125 || document.hidden) return;
    avatarLast = now;
    if (typeof Juice !== "undefined" && Juice.isLow && Juice.isLow()) return;
    Object.keys(AVATAR_LIVE).forEach(function (id) {
      var cv = document.getElementById(id), a = cv && cv._avatar;
      if (!a || !cv.offsetParent) return;
      var keep = cv._avatar;
      drawAvatar(cv, a[0], a[1], a[2], a[3], a[4], now + (id === "menu-avatar-img" ? 1.7 : 0));
      cv._avatar = keep;
    });
  })();
}
