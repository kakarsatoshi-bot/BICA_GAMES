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
 SpreadsheetApp:{getActiveSpreadsheet:()=>({getSheetByName:n=>sheets[n]||null,insertSheet:n=>(sheets[n]=mkSheet(n))})},
 Utilities:{DigestAlgorithm:{SHA_256:1},Charset:{UTF_8:1},computeDigest:(a,s)=>[...crypto.createHash('sha256').update(s,'utf8').digest()].map(b=>b>127?b-256:b)}};
vm.createContext(ctx);vm.runInContext(fs.readFileSync(require('path').join(__dirname,'..','gas','mos_quest_backend.gs'),'utf8'),ctx);
const post=o=>ctx.doPost({postData:{contents:JSON.stringify(Object.assign({apiKey:'K'},o))}});
const P=(id,name,xp,key)=>({action:'sync',player:Object.assign({id,name,klass:'1A',level:1,xp,rank:'x',stars:0,questsCleared:0,answered:0,correct:0,accuracy:0,bossWins:0,finalClear:0,examExcel:0,examWord:0},key?{key}:{})});
const out=[];const t=(n,ok)=>out.push((ok?'OK  ':'NG  ')+n);
// 古い シート（keyHash の 列が 無い）に 既存の 行が ある 状態から 始める
sheets.Players=mkSheet('Players');sheets.Players.appendRow(["id","name","klass","level","xp","rank","stars","questsCleared","answered","correct","accuracy","bossWins","finalClear","examExcel","examWord","updatedAt","examFe","course","examFeB","avatar","jobLv"]);
sheets.Players.appendRow(["old1","ふるい","1A",3,100,"x",0,0,0,0,0,0,0,0,0,new Date(),0,"","","",0]);
const xp=id=>{const d=sheets.Players.getDataRange().getValues();const r=d.find(r=>r[0]===id);return r&&r[4]};
t('新しい 生徒が 合言葉つきで 登録できる',post(P('a','あ',10,'keyA')).ok===true&&xp('a')===10);
t('同じ 合言葉なら 上書きできる',post(P('a','あ',20,'keyA')).ok===true&&xp('a')===20);
let r=post(P('a','わるい',9999,'keyB'));t('ちがう 合言葉の 上書きは ことわる',r.ok===false&&r.error==='key mismatch'&&xp('a')===20);
r=post(P('a','わるい',9999));t('合言葉なしの 上書きも ことわる',r.ok===false&&xp('a')===20);
t('古い 行（合言葉なし）は、古い 版（合言葉なし）で 上書きできる',post(P('old1','ふるい',110)).ok===true&&xp('old1')===110);
t('古い 行は、新しい 版が 合言葉を 送ると おぼえる',post(P('old1','ふるい',120,'keyOld')).ok===true&&xp('old1')===120);
r=post(P('old1','わるい',9999,'other'));t('おぼえた あとは、ちがう 合言葉を ことわる',r.ok===false&&xp('old1')===120);
r=post(P('old1','わるい',9999));t('おぼえた あとは、合言葉なしも ことわる',r.ok===false&&xp('old1')===120);
const hdr=sheets.Players.rows[0];t('見出しに keyHash が 足される（既存の 列の 順は そのまま）',hdr[21]==='keyHash'&&hdr[0]==='id'&&hdr[20]==='jobLv');
t('シートに 合言葉そのものは 無い',!JSON.stringify(sheets.Players.rows).includes('keyA')&&/^[0-9a-f]{64}$/.test(sheets.Players.rows.find(r=>r[0]==='a')[21]));
r=post({action:'getRanking',playerId:'a'});
t('ランキングに id が 入らない',r.ok&&r.ranking.length===2&&r.ranking.every(x=>!('id' in x))&&!JSON.stringify(r).includes('old1'));
t('自分の 行にだけ me が 付く',r.ranking.filter(x=>x.me).length===1&&r.ranking.find(x=>x.me).name==='あ');
r=post({action:'getRanking'});t('playerId なしでも 返る（me は 全部 false）',r.ok&&r.ranking.every(x=>x.me===false));
t('ランキングに 合言葉の ハッシュが 入らない',!/[0-9a-f]{64}/.test(JSON.stringify(r)));
t('合言葉が ちがう キーの API は ことわる',ctx.doPost({postData:{contents:JSON.stringify({apiKey:'x',action:'getRanking'})}}).ok===false);
console.log(out.join('\n'));process.exit(out.some(x=>x.startsWith('NG'))?1:0);
