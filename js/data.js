'use strict';
/* =========================================================
   데이터 안전: 되돌리기, 고치기, 중복 감지, 내보내기·가져오기,
   연결 이유 피드백, AI에 보낼 관련 기록 고르기, 사용량
   ========================================================= */

/* ---------- 되돌리기 ---------- */
let PENDING=null;
function softDelete(label,apply,restore,commit){
  if(PENDING){clearTimeout(PENDING.t);const p=PENDING;PENDING=null;p.commit()}
  apply();render();
  const bar=$('#undo');bar.innerHTML=`<span>${esc(label)}</span><button class="btn ghost" id="undoBtn">되돌리기</button>`;bar.hidden=false;
  const done=()=>{bar.hidden=true;PENDING=null};
  PENDING={commit:async()=>{done();try{await commit()}catch(e){console.error(e)}},t:0};
  PENDING.t=setTimeout(()=>PENDING&&PENDING.commit(),7000);
  $('#undoBtn').onclick=()=>{clearTimeout(PENDING.t);done();restore();render();toast('되돌렸어요.')};
}
window.addEventListener('beforeunload',()=>{if(PENDING){clearTimeout(PENDING.t);PENDING.commit()}});
function cleanTreeOf(ids){if(!S.tree)return;const T=ensureTree();ids.forEach(id=>detach(T,id));const set=new Set(ids);T.links=T.links.filter(l=>!set.has(l.from)&&!set.has(l.to));
  T.forests.forEach(f=>{f.branches=f.branches.filter(b=>b.nodes.length)});T.forests=T.forests.filter(f=>f.branches.length)}
function deleteNote(id){
  const i=S.notes.findIndex(n=>n.id===id);if(i<0)return;const n=S.notes[i];$('#drawer').classList.remove('open');
  softDelete(`기록을 지웠어요: ${short(n.text,18)}`,()=>{S.notes.splice(i,1)},()=>{S.notes.splice(Math.min(i,S.notes.length),0,n)},async()=>{await B.del('note',id);cleanTreeOf([id]);await saveTree()});
}
function deleteBook(id){
  const b=S.books.find(x=>x.id===id);if(!b)return;const ns=S.notes.filter(n=>n.bookId===id);
  const go=()=>{const keepB=S.books.slice(),keepN=S.notes.slice();$('#drawer').classList.remove('open');
    softDelete(`『${short(b.title,14)}』${ns.length?` 과 기록 ${ns.length}개`:''}를 지웠어요.`,()=>{S.books=S.books.filter(x=>x.id!==id);S.notes=S.notes.filter(n=>n.bookId!==id)},()=>{S.books=keepB;S.notes=keepN},
      async()=>{for(const n of ns)await B.del('note',n.id);await B.del('book',id);if(ns.length){cleanTreeOf(ns.map(n=>n.id));await saveTree()}})};
  if(!ns.length){go();return}
  openModal(`<h2 class="h3">책과 기록을 함께 지울까요?</h2><p>『${esc(b.title)}』에 남긴 기록 <b>${ns.length}개</b>도 함께 지워져요. 7초 안에는 되돌릴 수 있어요.</p><div class="mrow"><button class="btn ghost" data-mclose>취소</button><button class="btn" id="delBookOk">함께 지우기</button></div>`);
  $('#delBookOk').onclick=()=>{closeModal();go()};
}

/* ---------- 기록 내용 고치기 ---------- */
function startTextEdit(id){
  const n=S.notes.find(x=>x.id===id);if(!n)return;const box=$('#tbox');if(!box)return;
  box.innerHTML=`${n.kind==='essay'?`<label for="teTitle">제목</label><input id="teTitle" value="${esc(n.title||'')}" maxlength="60">`:''}
    <label for="teText">내용</label><textarea id="teText" style="min-height:${n.kind==='essay'?260:120}px">${esc(n.text)}</textarea>
    ${n.kind!=='essay'?`<label for="tePage">쪽 (선택)</label><input id="tePage" inputmode="numeric" value="${esc(n.loc&&n.loc.type==='page'?n.loc.page:'')}"${n.loc&&n.loc.type!=='page'?' disabled placeholder="전자책 위치로 저장됨"':''}>`:''}
    ${n.src!==undefined&&n.src!==''?`<label for="teSrc">원문 문장</label><textarea id="teSrc" style="min-height:70px">${esc(n.src||'')}</textarea>`:''}
    <div class="quick"><button class="btn" data-tsave="${esc(id)}">고친 내용 저장</button><button class="btn ghost" data-open="${esc(id)}">취소</button></div>`;
  $('#teText').focus();
}
async function saveTextEdit(id){
  const n=S.notes.find(x=>x.id===id);if(!n)return;const t=$('#teText').value.trim();if(!t){toast('내용이 비었어요.');return}
  n.text=t.slice(0,n.kind==='essay'?20000:3000);if($('#teTitle'))n.title=$('#teTitle').value.trim().slice(0,60)||n.title;if($('#teSrc'))n.src=$('#teSrc').value.trim().slice(0,1500);const pe=$('#tePage');if(pe&&!pe.disabled){const l=pageLoc(pe.value);if(l)n.loc=l;else if(n.loc&&n.loc.type==='page')delete n.loc}
  n.edited=today();render();openNote(id);await saveNote(n);toast('고쳤어요.');
}

/* ---------- 책 자세히: 고치기·지우기 ---------- */
function openBook(id){
  const b=S.books.find(x=>x.id===id)||view().books.find(x=>x.id===id);if(!b)return;const demo=isDemo();
  const ns=view().notes.filter(n=>n.bookId===id);const i=view().books.indexOf(b);
  $('#drawer').innerHTML=`<button class="btn ghost close" data-close>닫기</button><span class="kind">책</span>
    <div class="meta" style="align-items:flex-start">${coverHTML(b,i)}<div><h2 style="margin:0">${esc(b.title)}</h2><p class="hint" style="margin:4px 0 0">${esc(b.author||'')} · 기록 ${ns.length}개${b.doneDate?' · '+esc(b.doneDate)+' 완독':''}</p>${b.quest?`<span class="qtype ${esc(b.quest.type)}">${esc(b.quest.type)} 퀘스트${b.quest.done?' · 완료':''}</span>`:''}</div></div>
    <div class="quick" style="margin-top:0"><button class="btn ghost" data-bfilter="${esc(id)}">트리에서 이 책 기록 보기</button>${!demo&&b.status!=='done'?`<button class="btn" data-bdone="${esc(id)}">다 읽음</button>`:''}</div>
    ${demo?'':`<h3 style="font-size:16px;margin:22px 0 0">책 정보 고치기</h3>
    <label for="ebTitle">제목</label><input id="ebTitle" value="${esc(b.title)}" maxlength="100">
    <label for="ebAuthor">지은이</label><input id="ebAuthor" value="${esc(b.author||'')}" maxlength="60">
    <label for="ebStatus">상태</label><select id="ebStatus"><option value="reading"${b.status!=='want'&&b.status!=='done'?' selected':''}>읽는 중</option><option value="done"${b.status==='done'?' selected':''}>다 읽음</option><option value="want"${b.status==='want'?' selected':''}>읽을 책</option></select>
    <label for="ebCover">표지 바꾸기</label><input id="ebCover" type="file" accept="image/*">
    <button class="btn wide" data-bsave="${esc(id)}">저장</button>
    <button class="btn ghost" style="margin-top:14px" data-bdel="${esc(id)}">이 책 지우기</button>`}`;
  $('#drawer').classList.add('open');
}
async function saveBookEdit(id){
  const b=S.books.find(x=>x.id===id);if(!b)return;const t=$('#ebTitle').value.trim();if(!t){toast('제목을 적어 주세요.');return}
  b.title=t.slice(0,100);b.author=$('#ebAuthor').value.trim().slice(0,60);b.status=$('#ebStatus').value;if(b.status==='done'&&!b.doneDate)b.doneDate=today();if(b.status!=='done')delete b.doneDate;
  const f=$('#ebCover').files[0];if(f){try{b.cover=await shrink(f)}catch(e){toast('표지 이미지를 읽지 못했어요.')}}
  render();openBook(id);await saveBook(b);toast('책 정보를 고쳤어요.');
}

/* ---------- 중복 감지 ---------- */
const plain=t=>String(t||'').replace(/[^가-힣a-zA-Z0-9]/g,'').toLowerCase();
function findDup(text,exceptId){const p=plain(text);if(p.length<4)return null;const bg=bigr(text);let best=null,bs=0;
  for(const n of S.notes){if(n.id===exceptId||n.kind==='essay')continue;if(plain(n.text)===p)return n;const s=sim(bg,bigr(n.text));if(s>bs){bs=s;best=n}}
  return bs>=0.8?best:null}
function askDup(text){const d=findDup(text);if(!d)return Promise.resolve(true);
  return new Promise(res=>{openModal(`<h2 class="h3">비슷한 기록이 이미 있어요</h2><p class="src" style="border-left:3px solid var(--accent);padding-left:12px;font-family:'Gowun Batang',serif">${esc(d.text)}</p><p class="hint">『${esc(bookOf(S,d.bookId).title)}』 · ${esc(d.date||'')}</p><div class="mrow"><button class="btn ghost" id="dupNo">저장 안 하기</button><button class="btn ghost" id="dupSee">있는 기록 보기</button><button class="btn" id="dupYes">그래도 저장</button></div>`);
    $('#dupNo').onclick=()=>{closeModal();res(false)};$('#dupYes').onclick=()=>{closeModal();res(true)};$('#dupSee').onclick=()=>{closeModal();openNote(d.id);res(false)};
    $('#modal').addEventListener('click',function h(e){if(e.target.id==='modal'){$('#modal').removeEventListener('click',h);res(false)}})})}

/* ---------- 연결 이유 피드백 ---------- */
const pairKey=(a,b)=>[a,b].sort().join('|');
function rejectedSet(){return new Set((S.tree&&S.tree.rejected)||[])}
async function linkFeedback(a,b,ok){
  if(isDemo()){toast('예시 숲은 바꿀 수 없어요.');return}const T=ensureTree();const k=pairKey(a,b);
  if(ok){T.links.forEach(l=>{if(pairKey(l.from,l.to)===k)l.ok=true});toast('이 연결을 확정했어요. 다시 정리해도 남아요.')}
  else{T.links=T.links.filter(l=>pairKey(l.from,l.to)!==k);T.rejected=[...new Set([...(T.rejected||[]),k])].slice(-500);toast('연결을 끊었어요. 앞으로 다시 잇지 않을게요.')}
  render();openNote(a);await saveTree();
}
function rejectedText(ids){const rs=[...rejectedSet()].filter(k=>{const [a,b]=k.split('|');return !ids||ids.has(a)||ids.has(b)});return rs.length?`\n다음 쌍은 사용자가 '연결 아님'이라고 했으니 절대 잇지 마세요: ${rs.slice(0,80).join(', ')}`:''}

/* ---------- AI에 보낼 관련 기록만 고르기 ---------- */
function topSimilar(text,pool,k){const q=bigr(text);return pool.map(n=>[n,sim(q,bigr(n.text+' '+(n.title||'')))]).sort((a,b)=>b[1]-a[1]).slice(0,k).filter(x=>x[1]>0).map(x=>x[0])}
function contextFor(fresh,placed,per=6,cap=60){const out=new Map();for(const f of fresh)for(const n of topSimilar(f.text,placed,per))out.set(n.id,n);return [...out.values()].slice(0,cap)}

/* ---------- 파일 저장 ---------- */
async function saveFile(blob,name){
  if(B.download){try{await B.download(blob,name);toast(`${name}을(를) 저장했어요.`)}catch(e){toast('저장이 취소되었어요.')}return}
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast(`${name}을(를) 저장했어요.`)}

/* ---------- 내보내기 ---------- */
const KIND={quote:'밑줄 그은 문장',insight:'깨달음',essay:'글'};
function exportMarkdown(){
  const V=S,M=model(V);const L=[`# 독서 스킬트리`,``,`내보낸 날: ${today()} · 책 ${V.books.length}권 · 기록 ${V.notes.length}개 · 숲 ${M.forests.length}개`,``];
  const line=n=>{const b=bookOf(V,n.bookId);return n.kind==='essay'?`#### ¶ ${n.title||'글'} (${FORMAT[n.format]||'글'}, ${n.date})\n\n${n.text}\n\n— 『${b.title}』`:`- ${n.kind==='quote'?'“'+n.text+'”':n.text}${n.src?` (원문: “${n.src}”)`:''} — 『${b.title}』${n.loc&&n.loc.page?' '+n.loc.page+'쪽':''}, ${n.date}`};
  for(const f of M.forests){L.push(`## ${f.name}`,'');for(const br of f.branches){L.push(`### ${br.name}`,'');if(br.summary)L.push(`> ${br.summary}`,'');
    for(const t of [1,2,3,4]){const ns=br.nodes.filter(x=>x.tier===t);if(!ns.length)continue;L.push(`**Lv${t}**`,'');ns.forEach(x=>{const n=V.notes.find(z=>z.id===x.id);if(n)L.push(`${n.kind==='essay'?'':'- **'+x.title+'** '}${line(n).replace(/^- /,'')}`)});L.push('')}}}
  if(M.fresh.length){L.push('## 아직 연결 전','');M.fresh.forEach(n=>L.push(line(n)));L.push('')}
  const fz=M.links.filter(l=>l.type==='융합');if(fz.length){L.push('## 융합 연결','');fz.forEach(l=>{const a=V.notes.find(n=>n.id===l.from),b=V.notes.find(n=>n.id===l.to);L.push(`- ${short(a.text,30)} ↔ ${short(b.text,30)}${l.why?` — ${l.why}`:''}`)});L.push('')}
  L.push('## 서재','');V.books.forEach(b=>L.push(`- 『${b.title}』 ${b.author||''}${b.status==='want'?' (읽을 책)':''}`));
  saveFile(new Blob([L.join('\n')],{type:'text/markdown'}),`독서스킬트리-${today()}.md`);
}
const csvCell=v=>{v=String(v??'');return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
function exportCSV(){
  const M=model(S);const rows=[['날짜','책','지은이','쪽','종류','숲','가지','레벨','스킬 이름','내용','원문','글 제목','id']];
  S.notes.forEach(n=>{const b=bookOf(S,n.bookId),p=M.place[n.id];rows.push([n.date,b.title,b.author||'',n.loc&&n.loc.page?n.loc.page:'',KIND[n.kind]||n.kind,p?p.fname:'',p?p.bname:'',p?p.node.tier:'',p?p.node.title:'',n.text,n.src||'',n.title||'',n.id])});
  saveFile(new Blob(['﻿'+rows.map(r=>r.map(csvCell).join(',')).join('\r\n')],{type:'text/csv'}),`독서스킬트리-${today()}.csv`);
}
function exportJSON(){saveFile(new Blob([JSON.stringify({app:'reading-skilltree',version:2,exported:new Date().toISOString(),books:S.books,notes:S.notes,tree:S.tree},null,1)],{type:'application/json'}),`독서스킬트리-백업-${today()}.json`)}

/* ---------- 가져오기 ---------- */
function parseCSV(t){const rows=[];let r=[],c='',q=false;t=t.replace(/^﻿/,'');for(let i=0;i<t.length;i++){const ch=t[i];if(q){if(ch==='"'){if(t[i+1]==='"'){c+='"';i++}else q=false}else c+=ch}else if(ch==='"')q=true;else if(ch===','){r.push(c);c=''}else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&t[i+1]==='\n')i++;r.push(c);rows.push(r);r=[];c=''}else c+=ch}if(c||r.length){r.push(c);rows.push(r)}return rows.filter(x=>x.some(v=>v.trim()))}
async function importFile(file){
  if(isDemo()&&!S.books.length){/* 빈 서재에서도 가져오기 허용 */}
  let books=[],notes=[],tree=null;const txt=await file.text();
  try{
    if(/\.json$/i.test(file.name)){const d=JSON.parse(txt);if(!Array.isArray(d.notes))throw new Error('notes');books=d.books||[];notes=d.notes;tree=d.tree||null}
    else{const rows=parseCSV(txt);const h=rows.shift().map(x=>x.trim());const col=(...ks)=>h.findIndex(x=>ks.includes(x));
      const ci={text:col('내용','text','문장','깨달음'),book:col('책','book','title','제목'),author:col('지은이','author','저자'),kind:col('종류','kind'),date:col('날짜','date'),src:col('원문','src')};
      if(ci.text<0)throw new Error('내용 열이 없어요');const byTitle={};
      for(const r of rows){const t=(r[ci.text]||'').trim();if(!t)continue;const bt=(ci.book>=0?r[ci.book]:'').trim()||'가져온 기록';
        let b=byTitle[norm(bt)]||S.books.find(x=>norm(x.title)===norm(bt));if(!b){b={id:'b'+uid(),title:bt.slice(0,100),author:ci.author>=0?(r[ci.author]||'').slice(0,60):'',cover:''};books.push(b)}byTitle[norm(bt)]=b;
        const k=ci.kind>=0?(r[ci.kind]||''):'';notes.push({id:'n'+uid(),bookId:b.id,kind:/문장|quote/.test(k)?'quote':/글|essay/.test(k)?'essay':'insight',text:t.slice(0,3000),src:ci.src>=0?(r[ci.src]||''):'',date:ci.date>=0&&/^\d{4}-\d{2}-\d{2}/.test(r[ci.date]||'')?r[ci.date].slice(0,10):today()})}}
  }catch(e){toast('파일을 읽지 못했어요. 독서 스킬트리 백업(JSON)이나 CSV인지 확인해 주세요.');return}
  const haveB=new Set(S.books.map(b=>b.id)),haveN=new Set(S.notes.map(n=>n.id));
  const nb=books.filter(b=>b&&b.id&&!haveB.has(b.id)),nn=notes.filter(n=>n&&n.id&&n.text&&!haveN.has(n.id));
  const dups=nn.filter(n=>findDup(n.text)).length;
  openModal(`<h2 class="h3">가져오기</h2><p>책 <b>${nb.length}권</b>, 기록 <b>${nn.length}개</b>를 더할게요.${dups?` 그중 ${dups}개는 이미 있는 기록과 비슷해요.`:''} 지금 있는 기록은 그대로 두고 더하기만 해요.</p>
    ${dups?'<label class="cand" style="font-family:inherit"><input type="checkbox" id="impSkipDup" checked><span>비슷한 기록은 건너뛰기</span></label>':''}
    <div class="mrow"><button class="btn ghost" data-mclose>취소</button><button class="btn" id="impOk">가져오기</button></div>`);
  $('#impOk').onclick=async()=>{const skip=$('#impSkipDup')&&$('#impSkipDup').checked;const add=skip?nn.filter(n=>!findDup(n.text)):nn;closeModal();
    S.books.push(...nb);S.notes.push(...add);if(tree&&(!S.tree||!S.tree.forests||!S.tree.forests.length)){S.tree=tree;ensureTree()}render();
    for(const b of nb)await saveBook(b);for(const n of add)await saveNote(n);if(S.tree)await saveTree();
    toast(`책 ${nb.length}권, 기록 ${add.length}개를 가져왔어요.${S.tree&&tree?'':' ‘가지 잇기’로 숲에 넣어 주세요.'}`)};
}

/* ---------- 사용량 ---------- */
const FEATURE_NAME={'grow-full':'처음부터 정리','grow-inc':'가지 잇기','search':'주제로 찾기','coach':'글쓰기 질문','feedback':'글 피드백','quests':'책 퀘스트','report':'한 달 돌아보기','book-photo':'표지 읽기','page-photo':'밑줄 사진'};
async function renderUsage(){
  const el=$('#usage');if(!el)return;
  if(B.name!=='supabase'){el.innerHTML=`<p class="hint">${B.name==='artifact'?'Claude 사이트에서는 AI 사용이 Claude 요금제 안에서 처리돼요.':'AI가 연결되지 않은 모드예요.'}</p>`;return}
  try{const rows=await B.usage();if(!rows.length){el.innerHTML='<p class="hint">이번 달 AI 사용 기록이 아직 없어요.</p>';return}
    const by={};let tin=0,tout=0;rows.forEach(r=>{const k=r.feature||'기타';by[k]=by[k]||{n:0,i:0,o:0};by[k].n++;by[k].i+=r.input_tokens||0;by[k].o+=r.output_tokens||0;tin+=r.input_tokens||0;tout+=r.output_tokens||0});
    const mx=Math.max(...Object.values(by).map(v=>v.i+v.o),1);
    el.innerHTML=`<p class="hint" style="font-size:15px">이번 달 AI 호출 <b>${rows.length}번</b> · 보낸 글자량(입력 토큰) ${tin.toLocaleString()} · 받은 양(출력 토큰) ${tout.toLocaleString()}</p><div class="weeks">${Object.entries(by).sort((a,b)=>(b[1].i+b[1].o)-(a[1].i+a[1].o)).map(([k,v])=>`<div class="wk" style="grid-template-columns:8em minmax(0,1fr) 5em"><span>${esc(FEATURE_NAME[k]||k)} ${v.n}번</span><i style="width:${(v.i+v.o)/mx*100}%"></i><em>${(v.i+v.o).toLocaleString()}</em></div>`).join('')}</div><p class="hint">정확한 요금은 Claude Console의 Spending & usage에서 확인하세요.</p>`}
  catch(e){el.innerHTML='<p class="hint">사용량을 불러오지 못했어요.</p>'}
}

/* ---------- 이벤트 ---------- */
document.addEventListener('click',e=>{const t=e.target.closest('[data-tedit],[data-tsave],[data-bsave],[data-bdel],[data-bfilter],[data-lok],[data-lno],[data-ndel]');if(!t)return;const d=t.dataset;
  if(d.tedit)startTextEdit(d.tedit);else if(d.tsave)saveTextEdit(d.tsave);
  else if(d.bsave)saveBookEdit(d.bsave);else if(d.bdel)deleteBook(d.bdel);
  else if(d.bfilter){$('#drawer').classList.remove('open');UI.filterBook=d.bfilter;UI.highlight=null;render();$('.board').scrollIntoView({behavior:'smooth',block:'center'})}
  else if(d.lok){const [a,b]=d.lok.split('|');linkFeedback(a,b,true)}else if(d.lno){const [a,b]=d.lno.split('|');linkFeedback(a,b,false)}
  else if(d.ndel)deleteNote(d.ndel)});
$('#exMd').onclick=()=>exportMarkdown();$('#exCsv').onclick=()=>exportCSV();$('#exJson').onclick=()=>exportJSON();
$('#imFile').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)importFile(f)};
$('#usageBtn').onclick=renderUsage;
