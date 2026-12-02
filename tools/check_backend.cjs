/* 成績シートの バックエンド（gas/mos_quest_backend.gs）の 検査。
 *   node tools/check_backend.cjs
 * Google の シートと Utilities を 模擬して、成績の 上書きの 関所（合言葉）と、ランキングに id が 入らない ことを 確かめる。
 * 本物の GAS・シートには つながない。 */
const fs=require('fs'),crypto=require('crypto'),vm=require('vm');
const sheets={};
function mkSheet(name){const rows=[];return {name,rows,
 appendRow(r){rows.push(r.slice())},getLastColumn(){return rows.length?Math.max(...rows.map(r=>r.length)):0},
 getDataRange(){return {getValues:()=>{const w=Math.max(...rows.map(r=>r.length));return rows.map(r=>{const c=r.slice();while(c.length<w)c.push('');return c})}}},
 getRange(row,col,nr,nc){return {setValues(v){for(let i=0;i<nr;i++){rows[row-1+i]=rows[row-1+i]||[];for(let j=0;j<nc;j++)rows[row-1+i][col-1+j]=v[i][j]}return this},setFontWeight(){return this},setBackground(){return this}}}}}
const ctx={PropertiesService:{getScriptProperties:()=>({getProperty:()=> 'K'})},
 ContentService:{MimeType:{JSON:'json'},createTextOutput:s=>({setMimeType:()=>JSON.parse(s)})},
 SpreadsheetApp:{getActiveSpreadsheet:()=>({getSheetByName:n=>sheets[n]||null,insertSheet:n=>(sheets[n]=mkSheet(n))}),flush(){lockState.flushedWhileHeld=lockState.held}},
 Utilities:{DigestAlgorithm:{SHA_256:1},Charset:{UTF_8:1},computeDigest:(a,s)=>[...crypto.createHash('sha256').update(s,'utf8').digest()].map(b=>b>127?b-256:b)},
 LockService:{getScriptLock:()=>({waitLock(){lockState.waits++;if(lockState.held)throw new Error('busy');lockState.held=true},releaseLock(){lockState.held=false;lockState.releases++}})}};
const lockState={held:false,waits:0,releases:0};
vm.createContext(ctx);vm.runInContext(fs.readFileSync(require('path').join(__dirname,'..','gas','mos_quest_backend.gs'),'utf8'),ctx);
const post=o=>ctx.doPost({postData:{contents:JSON.stringify(Object.assign({apiKey:'K'},o))}});
const P=(id,name,xp,key)=>({action:'sync',player:Object.assign({id,name,klass:'1A',level:1,xp,rank:'x',stars:0,questsCleared:0,answered:0,correct:0,accuracy:0,bossWins:0,finalClear:0,examExcel:0,examWord:0},key?{key:K(key)}:{})});
function K(k){return k+'0000000000000000'}
const out=[];const t=(n,ok)=>out.push((ok?'OK  ':'NG  ')+n);
// 古い シート（keyHash の 列が 無い）に 既存の 行が ある 状態から 始める
sheets.Players=mkSheet('Players');sheets.Players.appendRow(["id","name","klass","level","xp","rank","stars","questsCleared","answered","correct","accuracy","bossWins","finalClear","examExcel","examWord","updatedAt","examFe","course","examFeB","avatar","jobLv"]);
sheets.Players.appendRow(["old1","ふるい","1A",3,100,"x",0,0,0,0,0,0,0,0,0,new Date(),0,"","","",0]);
const xp=id=>{const d=sheets.Players.getDataRange().getValues();const r=d.find(r=>r[0]===id);return r&&r[4]};
t('新しい 生徒が 合言葉つきで 登録できる',post(P('a','あ',10,'keyA')).ok===true&&xp('a')===10);
t('同じ 合言葉なら 上書きできる',post(P('a','あ',20,'keyA')).ok===true&&xp('a')===20);
let r=post(P('a','わるい',9999,'keyB'));t('ちがう 合言葉の 上書きは ことわる',r.ok===false&&r.error==='key mismatch'&&xp('a')===20);
r=post(P('a','わるい',9999));t('合言葉なしの 上書きも ことわる',r.ok===false&&xp('a')===20);
r=post(P('old1','わるい',9999));t('古い 行（合言葉なし）でも、合言葉なしの 送信は ことわる（v3.15〜）',r.ok===false&&r.error==='missing key'&&xp('old1')===100);
r=post(P('old1','わるい',9999,'other'));t('古い 行（合言葉なし）は、合言葉つきでも 取れない（legacy row・書きかえない）',r.ok===false&&r.error==='legacy row'&&xp('old1')===100);
r=post(P('old1','わるい',9999,'other'));t('何度 送っても 古い 行は そのまま（合言葉も おぼえない）',r.ok===false&&xp('old1')===100&&!sheets.Players.rows.find(r=>r[0]==='old1')[21]);
r=post({action:'sync',player:Object.assign(P('x',1,1,'k').player,{id:12345})});t('id が 文字列で なければ ことわる',r.ok===false&&r.error==='bad id');
r=post({action:'sync',player:Object.assign(P('a','わるい',9999).player,{key:[]})});t('合言葉が 文字列で なければ（空の 配列など）ことわる',r.ok===false&&r.error==='missing key'&&xp('a')===20);
r=post(P('z','z',1,'short').player.key?{action:'sync',player:Object.assign(P('z','z',1).player,{key:'short'})}:null);t('短すぎる 合言葉は ことわる',r.ok===false&&r.error==='missing key');
lockState.flushedWhileHeld=false;post(P('a','あ',20,'keyA'));t('ロックを 返す 前に シートへ 出しきる（flush）',lockState.flushedWhileHeld===true);
const hdr=sheets.Players.rows[0];t('見出しに keyHash が 足される（既存の 列の 順は そのまま）',hdr[21]==='keyHash'&&hdr[0]==='id'&&hdr[20]==='jobLv');
t('シートに 合言葉そのものは 無い',!JSON.stringify(sheets.Players.rows).includes('keyA')&&/^[0-9a-f]{64}$/.test(sheets.Players.rows.find(r=>r[0]==='a')[21]));
r=post({action:'getRanking',playerId:'a',playerKey:K('keyA')});
t('ランキングに id が 入らない',r.ok&&r.ranking.length===2&&r.ranking.every(x=>!('id' in x))&&!JSON.stringify(r).includes('old1'));
t('自分の 行にだけ me が 付く（id と 合言葉の 両方が 合う）',r.ranking.filter(x=>x.me).length===1&&r.ranking.find(x=>x.me).name==='あ');
r=post({action:'getRanking',playerId:'a'});t('id を 名乗るだけでは me は 付かない',r.ok&&r.ranking.every(x=>x.me===false));
r=post({action:'getRanking',playerId:'a',playerKey:K('keyB')});t('合言葉が ちがえば me は 付かない',r.ok&&r.ranking.every(x=>x.me===false));
// 式の 入りこみ：名前・クラス・コースに 式を 入れても、文字として（先頭に ' を 付けて）入る
post(P('f','=IMPORTRANGE("x","A1")',5,'keyF'));let fr=sheets.Players.rows.find(r=>r[0]==='f');
t('名前の 式は 先頭に \' を 付けて 文字として 入る',fr&&fr[1]==="'=IMPORTRANGE(\"x\",\"A1\")");
post(Object.assign(P('g','+1',5,'keyG'),{}));const gp=P('g','-x',6,'keyG');gp.player.klass='@SUM(A1)';gp.player.course='=1+1';post(gp);let gr=sheets.Players.rows.find(r=>r[0]==='g');
t('+ - @ = で 始まる 文字も 文字として 入る',gr&&gr[1]==="'-x"&&gr[2]==="'@SUM(A1)"&&gr[17]==="'=1+1");
const np=P('n','な',7,'keyN');np.player.xp='=A1';np.player.level='abc';post(np);let nr=sheets.Players.rows.find(r=>r[0]==='n');
t('数の 項目に 文字を 送っても 0 に なる（式が 入らない）',nr&&nr[4]===0&&nr[3]===0);
r=post(P('=A1','x',1,'k'));t('id が 英数字でなければ ことわる',r.ok===false&&r.error==='bad id'&&!sheets.Players.rows.some(r=>r[0]==='=A1'));
t('長い 名前は 切る',(()=>{post(P('L','あ'.repeat(500),1,'keyL'));const lr=sheets.Players.rows.find(r=>r[0]==='L');return lr&&lr[1].length===40})());
// 同時の 送信：ロックを 取れなければ ことわり、取ったら 必ず 返す
lockState.held=true;r=post(P('a','あ',30,'keyA'));t('ほかの 送信が 処理中なら busy で ことわる（書かない）',r.ok===false&&r.error==='busy'&&xp('a')===20);lockState.held=false;
const before=lockState.releases;post(P('a','あ',31,'keyA'));t('送信の あとは ロックを 返す',lockState.releases===before+1&&lockState.held===false&&xp('a')===31);
post(P('a','わるい',1,'keyB'));t('ことわった ときも ロックを 返す',lockState.held===false);
// ご意見箱：式は 文字として 入る
post({action:'feedback',feedback:{name:'=HYPERLINK("http://x")',klass:'1A',text:'@x',place:'title'}});
const fb=sheets['ご意見箱'].rows[1];t('ご意見箱の 式も 文字として 入る',fb&&fb[1].startsWith("'=")&&fb[3]==="'@x");
r=post({action:'getRanking'});t('playerId なしでも 返る（me は 全部 false）',r.ok&&r.ranking.every(x=>x.me===false));
t('ランキングに 合言葉の ハッシュが 入らない',!/[0-9a-f]{64}/.test(JSON.stringify(r)));
t('合言葉が ちがう キーの API は ことわる',ctx.doPost({postData:{contents:JSON.stringify({apiKey:'x',action:'getRanking'})}}).ok===false);
console.log(out.join('\n'));process.exit(out.some(x=>x.startsWith('NG'))?1:0);
