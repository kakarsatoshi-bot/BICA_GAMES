/**
 * MOS QUEST バックエンド（Google Apps Script）
 *
 * これをGoogleスプレッドシートのApps Scriptエディタに丸ごと貼り付けて使う。
 * doPost() が action の値で処理を振り分ける、単一のウェブアプリとして動作する。
 *   action: "sync"          … 生徒の成績をPlayersシートへ書き込む（write-only）
 *   action: "feedback"      … ご意見箱への投稿をご意見箱シートへ書き込む（write-only）
 *   action: "gradePractical"… じっせん道場：アップロードされたxlsxを採点する
 *
 * ▼ 事前準備（1回だけ）
 * 1. このスクリプトを貼り付けたら、左メニューの「サービス」（＋アイコン）から
 *    「Drive API」（Advanced Google Services）を追加する。
 * 2. プロジェクトの設定→スクリプト プロパティに API_KEY を設定する
 *    （game/js/config.js の API_KEY とまったく同じ文字列にすること）。
 * 3. じっせん道場を使う場合は、各課題の「正解ファイル」を自分のGoogle Driveに
 *    アップロードしてから、下の setupAnswerKey_P1() などを1回だけ実行する
 *    （詳しい手順はREADMEを参照）。
 *
 * ⚠️ Drive Advanced Service はAPIバージョンによって呼び出し方が変わることがある。
 *    Drive.Files.create() まわりでエラーが出る場合は、Apps Script公式リファレンス
 *    （Drive API Advanced Service）の最新の書き方に合わせて調整すること。
 */

var SHEET_PLAYERS = "Players";
var SHEET_FEEDBACK = "ご意見箱";
var SHEET_PRACTICAL = "Practical";
var SHEET_RANKING = "ランキング";

/* ---------- エントリーポイント ---------- */
function doPost(e) {
  var body;
  try {
    body = JSON.parse(e.postData.contents);
  } catch (err) {
    return jsonResponse({ ok: false, error: "invalid JSON" });
  }

  if (!checkApiKey(body.apiKey)) {
    return jsonResponse({ ok: false, error: "invalid API key" });
  }

  switch (body.action) {
    case "sync": return handleSync(body.player);
    case "getRanking": return handleGetRanking(body.playerId, body.playerKey);
    case "feedback": return handleFeedback(body.feedback);
    case "gradePractical": return handleGradePractical(body.practical);
    default: return jsonResponse({ ok: false, error: "unknown action" });
  }
}

function checkApiKey(key) {
  var expected = PropertiesService.getScriptProperties().getProperty("API_KEY");
  return !!expected && key === expected;
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function getOrCreateSheet(name, headerRow) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(headerRow);
    sheet.getRange(1, 1, 1, headerRow.length).setFontWeight("bold");
  }
  return sheet;
}

/* =========================================================
 * 成績送信（sync） — js/api.js の syncProfile() から呼ばれる
 * ======================================================= */
function handleSync(player) {
  if (!player || !player.id) return jsonResponse({ ok: false, error: "missing player" });
  /* id は ゲームが 作る 英数字の 文字列だけを 受ける（式や 長い 文字列を シートに 入れない）。
   * 文字列 以外（数など）は ことわる（確かめる 値・さがす 値・書く 値を 同じ ものに する） */
  if (typeof player.id !== "string" || !/^[A-Za-z0-9_-]{1,64}$/.test(player.id)) return jsonResponse({ ok: false, error: "bad id" });
  /* 合言葉の 無い 送信は ことわる（v3.15〜）。合言葉の 無い 古い 版から、まだ 合言葉を おぼえて いない 行を 書きかえられないように する */
  /* 合言葉は ゲームが 作る 16〜200 文字の 文字列だけを 受ける（空に なる 値・文字列 以外は ことわる） */
  if (!validKey_(player.key)) return jsonResponse({ ok: false, error: "missing key" });

  /* 読む→確かめる→書く の あいだに ほかの 送信が 割りこまないように、1 つずつ 処理する */
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
  } catch (err) {
    return jsonResponse({ ok: false, error: "busy" });
  }
  try {
    return handleSyncLocked_(player);
  } finally {
    /* 書いた 内容を シートへ 出しきってから ロックを 返す（次の 送信が 古い 内容を 読まないように） */
    try { SpreadsheetApp.flush(); } finally { lock.releaseLock(); }
  }
}

/* シートに 入れる 文字列：先頭が = + - @ や 制御文字だと 式として 計算されるので、先頭に ' を 付けて 文字として 入れる。長さも 切る */
function safeText_(v, max) {
  var s = String(v === undefined || v === null ? "" : v).replace(/[\u0000-\u001f\u007f]/g, "").slice(0, max || 100);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

/* シートに 入れる 数：数に できない ものは 0 */
function safeNum_(v) {
  var n = Number(v);
  return isFinite(n) ? n : 0;
}

function handleSyncLocked_(player) {

  var header = [
    "id", "name", "klass", "level", "xp", "rank", "stars", "questsCleared",
    "answered", "correct", "accuracy", "bossWins", "finalClear", "examExcel", "examWord", "updatedAt",
    /* v2.1 で末尾に追加（既存の列の順番は変えない） */
    "examFe", "course",
    /* v2.4 で末尾に追加：基本情報 科目B の模試の最高点（examFe は科目A） */
    "examFeB",
    /* v3.1 で末尾に追加：ランキングに出す アバター（英数字と _ . だけの短い文字列）と しょくぎょうレベル */
    "avatar", "jobLv",
    /* v3.14 で末尾に追加：その行を 書きかえてよい 端末の 合言葉（の ハッシュ）。合言葉そのものは 記録しない */
    "keyHash"
  ];
  var sheet = getOrCreateSheet(SHEET_PLAYERS, header);
  /* 前の版で作ったシートには末尾の列（examFe・course・examFeB）の見出しが無いので、足りない分だけ書き足す */
  if (sheet.getLastColumn() < header.length) {
    sheet.getRange(1, 1, 1, header.length).setValues([header]).setFontWeight("bold");
  }

  var data = sheet.getDataRange().getValues();
  var rowIndex = -1;
  for (var i = 1; i < data.length; i++) {
    if (data[i][0] === player.id) { rowIndex = i + 1; break; }
  }

  /* 上書きの 関所（v3.14〜）：行には、さいしょに 合言葉を 送ってきた 端末の 合言葉（ハッシュ）を おぼえる。
   * おぼえた あとは、同じ 合言葉を 持つ 端末だけが その 行を 書きかえられる（id を 知っているだけでは 書きかえられない）。
   * （v3.15〜）合言葉の 無い 送信は handleSync の 入口で ことわる。
   * まだ 合言葉を おぼえて いない 古い 行は、だれの ものか 確かめられないので 書きかえない（"legacy row"）。
   * ゲームは この 返事を 受けると 新しい id で 送り直す（成績は 端末の セーブに あるので 失われない。古い 行は 先生が 消す）。 */
  var keyCol = header.indexOf("keyHash");
  var given = hashKey_(player.key);
  var stored = rowIndex > 0 ? String(data[rowIndex - 1][keyCol] || "") : "";
  if (rowIndex > 0 && !stored) return jsonResponse({ ok: false, error: "legacy row" });
  if (stored && stored !== given) return jsonResponse({ ok: false, error: "key mismatch" });

  /* 文字の 項目は safeText_、数の 項目は safeNum_ を 通す（名前などに 式を 入れて シートの ほかの セルを 読ませない） */
  var row = [
    String(player.id), safeText_(player.name, 40), safeText_(player.klass, 40), safeNum_(player.level), safeNum_(player.xp), safeText_(player.rank, 40),
    safeNum_(player.stars), safeNum_(player.questsCleared), safeNum_(player.answered), safeNum_(player.correct), safeNum_(player.accuracy),
    safeNum_(player.bossWins), safeNum_(player.finalClear), safeNum_(player.examExcel), safeNum_(player.examWord), new Date(),
    safeNum_(player.examFe), safeText_(player.course, 20),
    safeNum_(player.examFeB),
    cleanAvatar_(player.avatar), Math.max(0, Math.min(99, Number(player.jobLv) || 0)),
    stored || given
  ];

  if (rowIndex > 0) {
    sheet.getRange(rowIndex, 1, 1, row.length).setValues([row]);
  } else {
    sheet.appendRow(row);
  }
  return jsonResponse({ ok: true });
}

/* 合言葉の 形：16〜200 文字の 英数字の 文字列（ゲームは 32 文字の 16進を 作る） */
function validKey_(k) {
  return typeof k === "string" && /^[A-Za-z0-9]{16,200}$/.test(k);
}

/* 合言葉を SHA-256 の 16進文字列に する（シートには これだけを 置く） */
function hashKey_(key) {
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, key, Utilities.Charset.UTF_8);
  return bytes.map(function (b) { return ("0" + (b & 255).toString(16)).slice(-2); }).join("");
}

/* アバターの文字列は、英数字と _ . - だけを残して 100 文字までにする（ほかの文字は入れない） */
function cleanAvatar_(v) {
  return String(v || "").replace(/[^A-Za-z0-9_.\-]/g, "").slice(0, 100);
}

/* =========================================================
 * ランキング取得（getRanking） — js/api.js の getRanking() から呼ばれる
 *
 * ⚠️ このエンドポイントは全生徒の「なまえ・クラス・レベル・XP等」を
 *    まとめて返す（read API）。他の action（sync/feedback/gradePractical）が
 *    すべて write-only なのとは異なり、これは意図的に「ゲーム内でクラス全員の
 *    ランキングを見せたい」という要望に応えて追加したもの。
 *    生徒ID・正答数など、発表に不要な内部情報は返さない。
 *    （v3.14〜）id は 返さない。「自分の 行」の しるしは、たずねてきた 人の id（playerId）と 合う 行に me: true を 付けて 返す。
 *    id を 返すと、それを 使って ほかの 生徒の 成績を 書きかえられて しまう ため。
 *    （v3.15〜）me は、id に 加えて 合言葉（playerKey）の ハッシュが その 行の keyHash と 合う ときだけ 付ける（id を 名乗るだけでは 付かない）。
 * ======================================================= */
function handleGetRanking(playerId, playerKey) {
  var playersSheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_PLAYERS);
  if (!playersSheet) return jsonResponse({ ok: true, ranking: [] });

  var myKeyHash = validKey_(playerKey) ? hashKey_(playerKey) : "";
  return jsonResponse({ ok: true, ranking: getSortedRankingRows_(playersSheet, playerId, myKeyHash) });
}

/* Playersシートを読み、レベル→XPの順で並べ替えた「発表用の項目だけ」の配列を返す。
 * generateRankingPdf() と handleGetRanking() の両方から使う共通ロジック。 */
function getSortedRankingRows_(playersSheet, myId, myKeyHash) {
  var data = playersSheet.getDataRange().getValues();
  var header = data[0];
  var colIndex = {};
  header.forEach(function (name, i) { colIndex[name] = i; });

  var rows = data.slice(1).filter(function (r) { return r[colIndex.id]; });
  rows.sort(function (a, b) {
    var levelDiff = (b[colIndex.level] || 0) - (a[colIndex.level] || 0);
    if (levelDiff !== 0) return levelDiff;
    return (b[colIndex.xp] || 0) - (a[colIndex.xp] || 0);
  });

  return rows.map(function (r, i) {
    var accuracy = r[colIndex.accuracy];
    return {
      rank: i + 1,
      me: !!myId && !!myKeyHash && colIndex.keyHash !== undefined && r[colIndex.id] === myId && String(r[colIndex.keyHash] || "") === myKeyHash,
      name: r[colIndex.name],
      klass: r[colIndex.klass],
      level: r[colIndex.level],
      xp: r[colIndex.xp],
      stars: r[colIndex.stars],
      questsCleared: r[colIndex.questsCleared],
      accuracy: (typeof accuracy === "number") ? Math.round(accuracy * 1000) / 10 : accuracy,
      /* v3.1：アバターと しょくぎょうレベル（列が無い古いシートでは空） */
      avatar: colIndex.avatar !== undefined ? cleanAvatar_(r[colIndex.avatar]) : "",
      jobLv: colIndex.jobLv !== undefined ? (Number(r[colIndex.jobLv]) || 0) : 0
    };
  });
}

/* =========================================================
 * ランキングPDF作成（先生がスプレッドシート上のメニューから手動実行）
 * ======================================================= */

/* スプレッドシートを開いたときに「MOS QUEST」メニューを追加する。
 * これでApps Scriptエディタを開かなくても、シート上の操作だけでPDFを作れる。 */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu("MOS QUEST")
    .addItem("ランキングPDFを作成", "generateRankingPdf")
    .addToUi();
}

/* Playersシートのデータをレベル→XPの順で並べ替え、発表用の「ランキング」シートを
 * 作り直したうえで、そのシートだけをPDFとしてDriveに保存する。
 * 生徒ID・正答数などの内部情報は出力せず、発表に必要な項目だけに絞る。 */
function generateRankingPdf() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var playersSheet = ss.getSheetByName(SHEET_PLAYERS);
  if (!playersSheet) {
    SpreadsheetApp.getUi().alert("「Players」シートが見つかりません。まだ誰も成績を送信していない可能性があります。");
    return;
  }

  var rows = getSortedRankingRows_(playersSheet);

  var rankingSheet = ss.getSheetByName(SHEET_RANKING);
  if (rankingSheet) {
    rankingSheet.clear();
  } else {
    rankingSheet = ss.insertSheet(SHEET_RANKING);
  }

  var outHeader = ["順位", "なまえ", "クラス", "レベル", "XP", "つ星", "クエスト達成数", "正答率"];
  rankingSheet.appendRow(outHeader);
  rankingSheet.getRange(1, 1, 1, outHeader.length).setFontWeight("bold").setBackground("#f4b400");

  rows.forEach(function (r) {
    rankingSheet.appendRow([
      r.rank, safeText_(r.name, 40), safeText_(r.klass, 40), r.level, r.xp, r.stars, r.questsCleared,
      (typeof r.accuracy === "number") ? r.accuracy + "%" : r.accuracy
    ]);
  });

  rankingSheet.autoResizeColumns(1, outHeader.length);
  ss.setActiveSheet(rankingSheet);

  var pdfBlob = exportSheetAsPdf(ss, rankingSheet);
  var file = DriveApp.getRootFolder().createFile(pdfBlob)
    .setName("ランキング_" + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyyMMdd_HHmm") + ".pdf");

  SpreadsheetApp.getUi().alert(
    "ランキングPDFを作成しました。\n\nGoogleドライブのマイドライブ直下に保存されています:\n" + file.getUrl()
  );
}

/* 指定したシート1枚だけを、Sheets APIのPDFエクスポートURLを使ってPDF化する。 */
function exportSheetAsPdf(ss, sheet) {
  var url = "https://docs.google.com/spreadsheets/d/" + ss.getId() + "/export"
    + "?format=pdf"
    + "&gid=" + sheet.getSheetId()
    + "&size=A4"
    + "&portrait=false"
    + "&fitw=true"
    + "&gridlines=false"
    + "&printtitle=false"
    + "&sheetnames=false"
    + "&pagenumbers=false"
    + "&top_margin=0.5&bottom_margin=0.5&left_margin=0.5&right_margin=0.5";

  var response = UrlFetchApp.fetch(url, {
    headers: { Authorization: "Bearer " + ScriptApp.getOAuthToken() }
  });
  return response.getBlob();
}

/* =========================================================
 * ご意見箱（feedback） — js/api.js の sendFeedback() から呼ばれる
 * ======================================================= */
function handleFeedback(fb) {
  if (!fb) return jsonResponse({ ok: false, error: "missing feedback" });
  var sheet = getOrCreateSheet(SHEET_FEEDBACK, ["受信日時", "なまえ", "クラス", "内容", "送った画面"]);
  /* 文字は safeText_ を 通す（式として 計算させない。先生が シートを 開いた ときに 外へ 情報を 送る 式を 入れられないように） */
  sheet.appendRow([new Date(), safeText_(fb.name, 40), safeText_(fb.klass, 40), safeText_(fb.text, 2000), safeText_(fb.place, 100)]);
  return jsonResponse({ ok: true });
}

/* =========================================================
 * じっせん道場（gradePractical） — js/api.js の gradePractical() から呼ばれる
 * ======================================================= */

/* 採点対象セルの定義（あくまで「どのセルを見るか」という設問メタ情報であり、
 * 正解の値そのものはここには書かない。正解の値は setupAnswerKey() で変換した
 * 正解シート側にだけ存在し、そのシートIDだけをスクリプトプロパティに保持する）。
 * 課題を追加するときは js/questions_excel_practical.js の PRACTICAL_TASKS と
 * あわせてここにも1エントリー追加すること。 */
var PRACTICAL_ANSWER_SPECS = {
  "P1": { cells: [{ ref: "D2" }, { ref: "D3" }, { ref: "D4" }, { ref: "D6" }], passRatio: 0.7 },
  "P2": { cells: [{ ref: "C2" }, { ref: "C3" }, { ref: "C4" }], passRatio: 0.7 },
  "P3": { cells: [{ ref: "C8", tolerance: 0.01 }, { ref: "C9" }], passRatio: 0.7 }
};

function handleGradePractical(practical) {
  if (!practical || !practical.practicalId || !practical.fileBase64) {
    return jsonResponse({ ok: false, error: "missing fields" });
  }
  var spec = PRACTICAL_ANSWER_SPECS[practical.practicalId];
  if (!spec) return jsonResponse({ ok: false, error: "unknown practicalId" });

  var answerKeyId = PropertiesService.getScriptProperties().getProperty("ANSWERKEY_" + practical.practicalId);
  if (!answerKeyId) return jsonResponse({ ok: false, error: "answer key is not set up yet (run setupAnswerKey first)" });

  var tempId = null;
  try {
    var tempName = "tmp_" + practical.practicalId + "_" + (practical.studentId || "anon") + "_" + new Date().getTime();
    tempId = convertXlsxBase64ToSheet(practical.fileBase64, tempName);

    var studentSheet = SpreadsheetApp.openById(tempId).getSheets()[0];
    var answerSheet = SpreadsheetApp.openById(answerKeyId).getSheets()[0];

    var correct = 0;
    spec.cells.forEach(function (c) {
      var studentVal = studentSheet.getRange(c.ref).getValue();
      var answerVal = answerSheet.getRange(c.ref).getValue();
      if (valuesMatch(studentVal, answerVal, c.tolerance || 0)) correct++;
    });

    var maxScore = spec.cells.length;
    var score = correct;
    var pass = (score / maxScore) >= spec.passRatio;

    logPracticalResult(practical, score, maxScore, pass);

    return jsonResponse({ ok: true, score: score, maxScore: maxScore, pass: pass });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  } finally {
    /* 生徒の提出データはプライバシー・Drive容量の両面から必ず消す。
     * setTrashed()は基本のDriveAppサービスなのでバージョン差異の心配がない。 */
    if (tempId) {
      try { DriveApp.getFileById(tempId).setTrashed(true); } catch (cleanupErr) { /* すでに無い場合は無視 */ }
    }
  }
}

function valuesMatch(a, b, tolerance) {
  if (typeof a === "number" && typeof b === "number") {
    return Math.abs(a - b) <= (tolerance || 0);
  }
  return String(a) === String(b);
}

function logPracticalResult(practical, score, maxScore, pass) {
  var sheet = getOrCreateSheet(SHEET_PRACTICAL,
    ["日時", "生徒ID", "なまえ", "クラス", "課題ID", "ファイル名", "スコア", "満点", "合格"]);
  sheet.appendRow([
    new Date(), safeText_(practical.studentId, 64), safeText_(practical.name, 40), safeText_(practical.klass, 40),
    safeText_(practical.practicalId, 20), safeText_(practical.filename, 200), score, maxScore, pass ? "○" : "×"
  ]);
}

/* ---------- xlsx → Googleスプレッドシート変換 ---------- */

/* Base64文字列（生徒がアップロードしたxlsxの中身）を一時的にGoogleスプレッドシートへ
 * 変換し、変換後のファイルIDを返す。 */
function convertXlsxBase64ToSheet(base64, newName) {
  var bytes = Utilities.base64Decode(base64);
  var blob = Utilities.newBlob(
    bytes,
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    newName + ".xlsx"
  );
  var resource = { name: newName, mimeType: MimeType.GOOGLE_SHEETS };
  var converted = Drive.Files.create(resource, blob);
  return converted.id;
}

/* 既にDriveに置いてある正解ファイル（xlsx、ファイルID指定）をGoogleスプレッドシートへ
 * 変換し、変換後のファイルIDを返す。 */
function convertExistingXlsxToSheet(driveFileId, newName) {
  var blob = DriveApp.getFileById(driveFileId).getBlob();
  var resource = { name: newName, mimeType: MimeType.GOOGLE_SHEETS };
  var converted = Drive.Files.create(resource, blob);
  return converted.id;
}

/* ---------- 正解ファイルの事前セットアップ（先生がApps Scriptエディタから手動で1回だけ実行） ----------
 * 1. 正解ファイル（xlsx）を自分のGoogle Driveにアップロードする
 * 2. アップロードしたファイルを開き、URLの中の「/d/【ここ】/edit」のIDをコピーする
 * 3. 下の関数の "ここに正解ファイルのDriveファイルIDを貼る" を書きかえて、
 *    エディタの実行対象に選んで実行する（1課題につき1回でOK。実行するたびに
 *    「AnswerKey_P1」のような名前の変換ずみシートが新規作成され、そのIDが
 *    スクリプトプロパティ ANSWERKEY_P1 として保存される）。
 * 4. 実行ログ（表示→ログ）に変換後のファイルIDが出力されるので、正しく
 *    保存されたか確認できる。
 */
function setupAnswerKey_P1() { setupAnswerKey("P1", "ここに正解ファイルのDriveファイルIDを貼る"); }
function setupAnswerKey_P2() { setupAnswerKey("P2", "ここに正解ファイルのDriveファイルIDを貼る"); }
function setupAnswerKey_P3() { setupAnswerKey("P3", "ここに正解ファイルのDriveファイルIDを貼る"); }

function setupAnswerKey(practicalId, driveFileId) {
  var convertedId = convertExistingXlsxToSheet(driveFileId, "AnswerKey_" + practicalId);
  PropertiesService.getScriptProperties().setProperty("ANSWERKEY_" + practicalId, convertedId);
  Logger.log(practicalId + " -> " + convertedId);
}
