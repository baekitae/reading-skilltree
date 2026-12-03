'use strict';
/* ---------- 코치 설정 (스타일 × 깊이) ---------- */
const CSTYLE={warm:['다정한','격려를 먼저 하고 부드럽게 묻는 코치'],plain:['담백한','군더더기 없이 핵심만 짚는 코치'],sharp:['날카로운','소크라테스처럼 "왜?"를 거듭 묻고 강한 반론을 던지는 코치']};
const CDEPTH={light:['가볍게','일상과 바로 연결되는 생각'],normal:['보통','책과 책, 생각과 생각을 엮기'],deep:['깊게','철학·학술 개념과 다른 사상가까지 끌어오기']};
const DORDER=['light','normal','deep'];
function coach(){const c=(S.tree&&S.tree.coach)||{};return {style:CSTYLE[c.style]?c.style:'warm',depth:CDEPTH[c.depth]?c.depth:'normal',dismissed:c.dismissed||''}}
function coachPrompt(){const c=coach();
  const st={warm:'말투: 따뜻하고 격려하는 말투. 잘한 점을 먼저 짚고, 질문은 부드럽게.',plain:'말투: 담백하고 간결하게. 칭찬이나 수식어 없이 핵심만.',sharp:'말투: 정중하지만 날카롭게. 전제를 의심하고 "왜 그렇게 생각하나요?"를 거듭 묻고, 가장 불편한 반론을 피하지 말 것.'}[c.style];
  const dp={light:'깊이: 가볍게. 쉬운 말로, 내일 생활에 바로 적용할 수 있는 수준의 질문.',normal:'깊이: 보통. 기록과 기록, 책과 책을 엮고 이유를 묻는 수준.',deep:'깊이: 깊게. 관련된 철학·심리학·경제학 등의 개념과 다른 사상가·학자의 관점을 끌어와 비교하고, 생각의 전제와 한계까지 따지는 수준.'}[c.depth];
  return `코치 설정 — ${st} ${dp} 어떤 말투든 가장 강한 반론과 빠진 연결은 숨기지 말고 반드시 알려 주세요.`}
async function setCoach(patch){const T=ensureTree();T.coach={...coach(),...patch};renderCoach();await saveTree()}
function renderCoach(){const c=coach();
  $('#cStyle').innerHTML=Object.entries(CSTYLE).map(([k,[t]])=>`<button type="button" data-cstyle="${k}" aria-pressed="${c.style===k}">${t}</button>`).join('');
  $('#cDepth').innerHTML=Object.entries(CDEPTH).map(([k,[t]])=>`<button type="button" data-cdepth="${k}" aria-pressed="${c.depth===k}">${t}</button>`).join('');
  $('#cDesc').textContent=`${CSTYLE[c.style][1]} · ${CDEPTH[c.depth][1]}. 어떤 스타일이든 가장 강한 반론과 빠진 연결은 꼭 알려 드려요.`;
  const M=model(S);const nodes=M.forests.flatMap(f=>f.branches.flatMap(b=>b.nodes));const hi=nodes.filter(n=>n.tier>=3).length,l4=nodes.filter(n=>n.tier>=4).length;
  const i=DORDER.indexOf(c.depth);const ready=!isDemo()&&i<2&&(i===0?(hi>=3||l4>=1):(hi>=6&&l4>=2));const next=DORDER[i+1];
  const up=$('#coachUp');up.hidden=!(ready&&c.dismissed!==next);
  if(!up.hidden)up.innerHTML=`<span>트리에 Lv3 이상이 ${hi}개, Lv4가 ${l4}개 자랐어요. <b>코치도 레벨업</b>해서 ‘${CDEPTH[next][0]}’ 깊이로 질문을 받아 볼까요?</span><span class="barbtns"><button class="btn" data-cup="${next}">레벨업</button><button class="btn ghost" data-cupno="${next}">지금은 그대로</button></span>`;
}
/* =========================================================
   글로 정리하기 → Lv4 통합 스킬
   ========================================================= */
const FORMAT={principle:'한 줄 원칙',essay:'짧은 에세이',blog:'블로그 글',letter:'미래의 나에게'};
const FMIN={principle:8,essay:150,blog:300,letter:100};
const W={format:'essay',ref:''};
function branchOptions(){const M=model(S);return M.forests.flatMap(f=>f.branches.map(b=>({v:f.id+'|'+b.id,t:`${f.name} › ${b.name}`,f,b})))}
function currentBranch(){const [fid,bid]=(W.ref||'').split('|');const M=model(S);const f=M.forests.find(x=>x.id===fid);const b=f&&f.branches.find(x=>x.id===bid);return b?{f,b}:null}
function renderWrite(){
  const opts=branchOptions();const sel=$('#wBranch');
  if(!opts.some(o=>o.v===W.ref))W.ref=opts[0]?opts[0].v:'';
  sel.innerHTML=opts.length?opts.map(o=>`<option value="${esc(o.v)}"${o.v===W.ref?' selected':''}>${esc(o.t)}</option>`).join(''):'<option value="">‘가지 잇기’로 가지를 먼저 만들어 주세요</option>';
  $('#wFormat').innerHTML=Object.entries(FORMAT).map(([k,t])=>`<button type="button" data-wformat="${k}" aria-pressed="${W.format===k}">${t}</button>`).join('');
  const cb=currentBranch();
  $('#wNotes').innerHTML=cb?cb.b.nodes.filter(n=>{const x=S.notes.find(z=>z.id===n.id);return x&&x.kind!=='essay'}).map(n=>{const x=S.notes.find(z=>z.id===n.id);return `<label><input type="checkbox" checked data-wnote="${esc(n.id)}"><span><b>Lv${n.tier} ${esc(n.title)}</b><br>${esc(short(x.text,60))}</span></label>`}).join('')||'<p class="hint">이 가지에는 아직 글만 있어요.</p>':'<p class="hint">기록을 남기고 가지를 이으면 여기서 고를 수 있어요.</p>';
  wCount();
}
function wCount(){const n=$('#wBody').value.trim().length;const min=FMIN[W.format];$('#wCount').textContent=`${n}자${n<min?` · ${FORMAT[W.format]}은 ${min}자 이상이면 저장할 수 있어요`:''}`}
function pickedNotes(){return [...$('#wNotes').querySelectorAll('input:checked')].map(c=>S.notes.find(n=>n.id===c.dataset.wnote)).filter(Boolean)}
function saveDraft(){try{localStorage.setItem('rst-draft',JSON.stringify({ref:W.ref,format:W.format,title:$('#wTitle').value,body:$('#wBody').value}))}catch(e){}}
function loadDraft(){try{const d=JSON.parse(localStorage.getItem('rst-draft')||'null');if(d){W.ref=d.ref||'';W.format=FORMAT[d.format]?d.format:'essay';$('#wTitle').value=d.title||'';$('#wBody').value=d.body||''}}catch(e){}}
function noteLines(list){return list.map(n=>`[${n.id}] (${n.kind==='quote'?'문장':'깨달음'}, 『${bookOf(S,n.bookId).title}』) ${n.src?'원문: “'+n.src+'” → ':''}${n.text}`).join('\n')}
async function wCoach(){
  if(isDemo()){toast('내 기록을 남긴 뒤 써 보세요.');return}
  const cb=currentBranch();if(!cb){toast('정리할 가지를 골라 주세요.');return}const ns=pickedNotes();if(!ns.length){toast('참고할 기록을 하나 이상 골라 주세요.');return}
  const g=$('#wGuide');g.innerHTML='<p class="hint">기록을 읽고 질문을 고르는 중…</p>';let r=null;
  if(B.canAI()){try{r=await B.ai(`한 사람이 책을 읽으며 「${cb.f.name} › ${cb.b.name}」 가지에 남긴 기록입니다. 이 사람이 이 생각들을 '${FORMAT[W.format]}' 형식의 글로 스스로 정리하려 합니다.
당신은 글쓰기 코치입니다. 글을 대신 써 주거나 예시 문장을 주지 마세요. 스스로 생각하게 만드는 질문과 뼈대만 주세요.
${coachPrompt()}
- questions: 이 기록들을 엮어 한 단계 높은 생각(자기만의 원칙)으로 가게 하는 질문 3개. 기록의 구체적인 내용을 짚을 것.
- outline: 글의 흐름 3~5단계. 각 단계마다 무엇을 생각해 볼지 한 문장, 쓸 만한 기록 id.
- angle: 아직 기록에 없는, 생각을 넓혀 줄 관점 하나(반대 관점이면 더 좋음).
JSON만 출력: {"questions":["",""],"outline":[{"step":"","ids":[""]}],"angle":""}
기록:
${noteLines(ns)}`,{tier:'default',feature:'coach'})}catch(e){console.error(e)}}
  if(!r||!Array.isArray(r.questions))r={questions:coach().depth==='deep'?['이 기록들이 공통으로 기대고 있는 전제는 무엇인가요? 그 전제가 틀렸다면?','이 생각과 정반대 입장에 선 사람은 어떤 근거를 댈까요?','이 생각을 하나의 원칙으로 세운다면, 어디까지 적용되고 어디서 멈춰야 할까요?']:coach().depth==='light'?['이 기록 중 가장 마음에 남은 건 무엇인가요?','이 생각이 떠오른 실제 순간이 있었나요?','내일 하루, 이 생각대로 해 볼 작은 행동 하나는?']:['이 기록들에 공통으로 흐르는 생각은 무엇인가요?','처음 기록했을 때와 지금, 생각이 어떻게 달라졌나요?','이 생각을 내일 하루에 적용한다면 무엇을 다르게 하게 될까요?'],outline:[{step:'처음 만난 문장이나 깨달음',ids:[]},{step:'그 생각이 깊어진 순간',ids:[]},{step:'나만의 원칙 한 문장',ids:[]}],angle:'',local:true};
  const ttl=id=>{const n=cb.b.nodes.find(x=>x.id===id);return n?n.title:''};
  g.innerHTML=`<h4>생각해 볼 질문</h4><ol>${r.questions.slice(0,4).map(q=>`<li>${esc(q)}</li>`).join('')}</ol>
    <h4>글의 뼈대</h4><ol>${(r.outline||[]).slice(0,6).map(o=>`<li>${esc(o.step)}${(o.ids||[]).filter(ttl).length?` <span class="cite">· ${(o.ids||[]).filter(ttl).map(id=>esc(ttl(id))).join(', ')}</span>`:''}</li>`).join('')}</ol>
    ${r.angle?`<h4>넓혀 볼 관점</h4><p style="margin:0">${esc(r.angle)}</p>`:''}${r.local?'<p class="hint">AI가 꺼져 있어 기본 질문을 보여 드려요.</p>':''}`;
}
async function wFeedback(){
  const body=$('#wBody').value.trim();if(body.length<FMIN[W.format]){toast(`조금 더 써 주세요 (${FMIN[W.format]}자 이상).`);$('#wBody').focus();return}
  if(!B.canAI()){toast('피드백은 AI가 켜져 있을 때 쓸 수 있어요.');return}
  const cb=currentBranch();const ns=pickedNotes();const f=$('#wFb');f.innerHTML='<p class="hint">글을 읽는 중…</p>';
  try{const r=await B.ai(`한 사람이 자신의 독서 기록을 바탕으로 '${FORMAT[W.format]}'을 썼습니다. 당신은 정직한 글쓰기 코치입니다. 글을 고쳐 쓰거나 대신 쓴 문장을 주지 마세요.
${coachPrompt()}
- good: 잘된 점 1~2문장 (구체적으로)
- missing: 글에 엮으면 더 깊어질 기록 (최대 2개, id와 이유)
- counter: 이 글의 생각에 대해 가장 강한 반론 한 가지
- polish: 다듬으면 좋을 부분 (최대 3개, quote는 글 속 문장을 그대로, tip은 어떻게 생각해 보면 좋을지)
- lv4: 여러 기록을 엮어 자기만의 원칙에 도달했으면 true
- reason: lv4 판단 이유 한 문장
JSON만 출력: {"good":"","missing":[{"id":"","why":""}],"counter":"","polish":[{"quote":"","tip":""}],"lv4":true,"reason":""}
가지: ${cb?cb.f.name+' › '+cb.b.name:''}
기록:
${noteLines(ns)}
제목: ${$('#wTitle').value}
글:
${body}`,{tier:'default',feature:'feedback'});
    const ttl=id=>{const n=S.notes.find(x=>x.id===id);return n?short(n.text,40):''};
    f.innerHTML=`<h4>잘된 점</h4><p style="margin:0">${esc(r.good||'')}</p>
      ${(r.missing||[]).filter(m=>ttl(m.id)).length?`<h4>함께 엮어 볼 기록</h4><ul>${r.missing.filter(m=>ttl(m.id)).map(m=>`<li><b>${esc(ttl(m.id))}</b> — ${esc(m.why)}</li>`).join('')}</ul>`:''}
      ${r.counter?`<h4>가장 강한 반론</h4><p style="margin:0">${esc(r.counter)}</p>`:''}
      ${(r.polish||[]).length?`<h4>다듬어 볼 곳</h4><ul>${r.polish.slice(0,3).map(p=>`<li>“${esc(p.quote)}” — ${esc(p.tip)}</li>`).join('')}</ul>`:''}
      <h4>Lv4 판정</h4><p style="margin:0">${r.lv4?'통합 스킬로 충분해요. ':'조금 더 엮어 보면 좋아요. '}${esc(r.reason||'')}</p>`;
  }catch(e){console.error(e);f.innerHTML='<p class="hint">피드백을 받지 못했어요. 다시 눌러 주세요.</p>'}
}
async function wSave(){
  if(isDemo()){toast('내 기록을 남긴 뒤 써 보세요.');return}
  const cb=currentBranch();if(!cb){toast('정리할 가지를 골라 주세요.');return}
  const title=$('#wTitle').value.trim();const body=$('#wBody').value.trim();
  if(!title){toast('제목을 적어 주세요.');$('#wTitle').focus();return}
  if(body.length<FMIN[W.format]){toast(`${FORMAT[W.format]}은 ${FMIN[W.format]}자 이상 써 주세요.`);$('#wBody').focus();return}
  const ns=pickedNotes();const cnt={};ns.forEach(n=>cnt[n.bookId]=(cnt[n.bookId]||0)+1);const bookId=Object.entries(cnt).sort((a,b)=>b[1]-a[1])[0]?.[0]||(S.books[0]||{}).id;
  const n={id:'n'+uid(),date:today(),bookId,kind:'essay',format:W.format,title:title.slice(0,60),text:body.slice(0,20000),sourceIds:ns.map(x=>x.id)};
  S.notes.push(n);const T=ensureTree();const br=findBranch(T,cb.f.id,cb.b.id);br.nodes.push({id:n.id,tier:4,title:short(title,12)});
  ns.forEach(x=>T.links.push({from:x.id,to:n.id,type:'발전'}));
  $('#wTitle').value='';$('#wBody').value='';$('#wFb').innerHTML='';$('#wGuide').innerHTML='';saveDraft();
  UI.view=cb.f.id;render();try{await saveNote(n);await saveTree()}catch(e){}
  openModal(`<div class="cheer"><b>Lv4 통합 스킬 달성</b><p>「${esc(cb.b.name)}」 가지에 <b>${esc(title)}</b>이(가) 새겨졌어요.</p></div><div class="mrow"><button class="btn ghost" data-mclose>닫기</button><button class="btn" data-card-note="${esc(n.id)}">공유 카드 만들기</button></div>`);
}

/* =========================================================
   다음 책 퀘스트
   ========================================================= */
function renderQuests(){
  const Q=(S.tree&&S.tree.quests)||null;const box=$('#quests');
  if(isDemo()){box.innerHTML='<p class="empty">기록이 쌓이면 내 트리에 맞는 책을 골라 드려요.</p>';return}
  if(!Q||!Q.items||!Q.items.length){box.innerHTML='<p class="empty">‘퀘스트 받기’를 누르면 지금 트리에 꼭 맞는 다음 책을 골라 드려요.</p>';return}
  box.innerHTML=Q.items.map((q,i)=>`<div class="quest">${coverHTML({title:q.title,cover:q.cover},i)}<div><span class="qtype ${esc(q.type)}">${esc(q.type)}${q.opposing?' · 반대 관점':''}</span><h3>${esc(q.title)}</h3><div class="by">${esc(q.author||'')}${q.publisher?' · '+esc(q.publisher):''}</div>
    <p>${esc(q.reason)}</p>${q.verified?'':'<p class="unv">AI 추천이라 실제 책 정보는 서점에서 한 번 확인해 주세요.</p>'}</div>
    <div class="acts"><button class="btn" data-qadd="${i}">읽을 책에 담기</button><button class="btn ghost" data-qskip="${i}">관심 없음</button></div></div>`).join('')+`<p class="hint" style="grid-column:1/-1">${esc(Q.date)}에 받은 퀘스트예요.</p>`;
}
async function getQuests(){
  if(isDemo()){toast('내 기록을 남긴 뒤 받아 보세요.');return}
  if(!B.canAI()){toast('퀘스트는 AI가 켜져 있을 때 받을 수 있어요.');return}
  const M=model(S);if(!M.forests.length){toast('먼저 ‘가지 잇기’로 숲을 만들어 주세요.');return}
  const btn=$('#qGet');btn.disabled=true;btn.textContent='책을 고르는 중…';
  try{
    const struct=M.forests.map(f=>`숲 「${f.name}」: `+f.branches.map(b=>`「${b.name}」(${b.nodes.length}개, 최고 Lv${Math.max(...b.nodes.map(n=>n.tier))})${b.summary?' - '+b.summary:''}`).join(' / ')).join('\n');
    const fz=M.links.filter(l=>l.type==='융합').length;
    const r=await B.ai(`한 사람의 독서 스킬트리입니다. 이 사람에게 다음에 읽을 책을 퀘스트로 추천하세요.
- "강화" 2권: 기록이 적거나 레벨이 낮은 가지를 더 깊게 만들 책.
- "개척" 2권: 지금 숲들과 이어지면서 새 숲을 열거나 두 숲 사이에 융합을 만들 책.
- "도전" 2권: 레벨이 높은 가지에서 한 단계 더 높은 사고로 이끌 책(원전·고전·더 깊은 책). 그중 1권 이상은 이 사람의 생각과 반대되는 관점의 책(opposing: true).
${coach().depth==='deep'?'이 사람은 깊이 읽기를 원하니 도전 퀘스트는 원전·학술적 고전 위주로.':coach().depth==='light'?'이 사람은 가볍게 읽기를 원하니 도전 퀘스트도 너무 어렵지 않은 교양서 수준으로.':''}
반드시 실제로 출간된 책만, 한국어로 읽을 수 있는 책(번역본 포함)으로 고르세요. 제목은 한국어판 제목 그대로. 이미 읽은 책은 빼세요.
reason은 이 사람의 어느 숲·가지와 어떻게 이어지는지 2문장, 그 사람에게 말하듯.
JSON만 출력: {"quests":[{"type":"강화","title":"","author":"","forest":"","branch":"","reason":"","opposing":false}]}
트리(융합 ${fz}개):
${struct}
이미 읽은/담은 책: ${S.books.map(b=>b.title).join(', ')}`,{tier:'default',feature:'quests'});
    let items=(r&&r.quests||[]).filter(q=>q&&q.title&&['강화','개척','도전'].includes(q.type)).slice(0,8).map(q=>({type:q.type,title:String(q.title).slice(0,80),author:String(q.author||'').slice(0,60),forest:String(q.forest||''),branch:String(q.branch||''),reason:String(q.reason||'').slice(0,300),opposing:!!q.opposing,verified:false,cover:''}));
    const have=new Set(S.books.map(b=>norm(b.title)));items=items.filter(q=>!have.has(norm(q.title)));
    if(B.coverSearch){const out=[];for(const q of items){try{const xs=await B.coverSearch(q.title+' '+q.author);const t=norm(q.title).slice(0,8);const m=xs.find(x=>norm(x.title).includes(t)||t.includes(norm(x.title).slice(0,8)))||null;
        if(m){out.push({...q,verified:true,title:m.title||q.title,author:(m.authors||[]).join(', ')||q.author,publisher:m.publisher||'',isbn:m.isbn||'',cover:imgOK(m.thumbnail)?m.thumbnail:''})}}catch(e){out.push(q)}}items=out}
    if(!items.length){toast('알맞은 책을 찾지 못했어요. 다시 눌러 주세요.');return}
    ensureTree().quests={date:today(),items};renderQuests();await saveTree();toast(`퀘스트 ${items.length}개가 도착했어요.`);
  }catch(e){console.error(e);toast('퀘스트를 받지 못했어요. 다시 눌러 주세요.')}finally{btn.disabled=false;btn.textContent='퀘스트 받기'}
}
async function questAdd(i){const Q=S.tree.quests;const q=Q.items[i];if(!q)return;
  const b={id:'b'+uid(),title:q.title,author:q.author,cover:q.cover||'',status:'want',quest:{type:q.type,reason:q.reason,forest:q.forest,branch:q.branch,opposing:q.opposing,date:today()}};
  S.books.push(b);Q.items.splice(i,1);render();await saveBook(b);await saveTree();toast(`『${b.title}』을 읽을 책에 담았어요.`)}
async function questSkip(i){const Q=S.tree.quests;Q.items.splice(i,1);renderQuests();await saveTree()}
function renderWish(){
  const ws=S.books.filter(b=>b.status==='want');
  $('#wishWrap').innerHTML=ws.length?`<h3 class="shelfh">읽을 책 (퀘스트)</h3><div class="shelfgrid">${ws.map((b,i)=>`<button class="book" data-wish="${esc(b.id)}">${coverHTML(b,i+3)}<div class="t">${esc(b.title)}</div><div class="a">${esc(b.author||'')}</div>${b.quest?`<span class="qtype ${esc(b.quest.type)}">${esc(b.quest.type)} 퀘스트</span>`:''}</button>`).join('')}</div><p class="hint">책을 누르면 기록하기에 그 책이 골라져요. 첫 기록을 남기면 퀘스트가 완료돼요.</p>`:'';
}
async function questProgress(n){const b=S.books.find(x=>x.id===n.bookId);if(!b||b.status!=='want')return;b.status='reading';b.quest=b.quest?{...b.quest,done:today()}:b.quest;await saveBook(b);
  openModal(`<div class="cheer"><b>퀘스트 완료</b><p>『${esc(b.title)}』의 첫 기록이 남았어요.${b.quest?` ${esc(b.quest.type)} 퀘스트를 달성했어요.`:''}<br>‘가지 잇기’를 누르면 트리에 자리를 잡아요.</p></div><div class="mrow"><button class="btn" data-mclose>좋아요</button></div>`)}

/* =========================================================
   다시 만나는 깨달음
   ========================================================= */
let rvSkip=0;
function daysAgo(d){const a=new Date(d+'T00:00:00'),b=new Date(today()+'T00:00:00');return Math.round((b-a)/864e5)}
function renderRevisit(){
  const el=$('#revisit');if(isDemo()){el.hidden=true;return}
  let pool=S.notes.filter(n=>n.kind!=='essay'&&n.revisit!==today()&&n.date&&daysAgo(n.date)>=14);
  if(!pool.length&&S.notes.length>=5)pool=S.notes.filter(n=>n.kind!=='essay'&&n.revisit!==today()&&n.date!==today());
  if(!pool.length){el.hidden=true;return}
  let h=0;for(const c of today())h=(h*31+c.charCodeAt(0))>>>0;const n=pool[(h+rvSkip)%pool.length];
  el.hidden=false;const ago=daysAgo(n.date);
  el.innerHTML=`<div class="revisit"><p><small>다시 만나는 깨달음 · ${ago>0?ago+'일 전':'오늘'} · 『${esc(bookOf(S,n.bookId).title)}』</small>${esc(n.text)}</p>
    <div class="barbtns"><button class="btn ghost" data-rvkeep="${esc(n.id)}">지금도 같은 생각</button><button class="btn" data-rvchange="${esc(n.id)}">생각이 바뀌었어요</button><button class="btn ghost" data-rvnext aria-label="다른 기록 보기">다른 기록</button></div></div>`;
}
async function rvKeep(id){const n=S.notes.find(x=>x.id===id);if(!n)return;n.revisit=today();n.kept=(n.kept||0)+1;renderRevisit();await saveNote(n);toast(n.kept>1?`${n.kept}번째로 다시 확인한 생각이에요. 단단해지고 있어요.`:'오늘도 같은 생각이에요. 기록해 둘게요.')}
function rvChange(id){const n=S.notes.find(x=>x.id===id);if(!n)return;
  openModal(`<h2 class="h3">생각이 어떻게 바뀌었나요?</h2><p class="src" style="border-left:3px solid var(--accent);padding-left:12px;color:var(--mute);font-family:'Gowun Batang',serif">${esc(n.text)}</p><label for="rvText">지금의 생각</label><textarea id="rvText"></textarea><div class="mrow"><button class="btn ghost" data-mclose>취소</button><button class="btn" id="rvSave">새 깨달음으로 저장</button></div>`);
  $('#rvSave').onclick=async()=>{const t=$('#rvText').value.trim();if(!t){$('#rvText').focus();return}closeModal();n.revisit=today();await saveNote(n);
    const nn=await addNote({bookId:n.bookId,kind:'insight',text:t,src:n.text});ensureTree().links.push({from:n.id,to:nn.id,type:'발전'});render();await saveTree();toast('바뀐 생각을 이어 두었어요. ‘가지 잇기’로 자리를 잡아 주세요.')}}

/* =========================================================
   이번 달 성장 리포트
   ========================================================= */
let RP=null;
const curMonth=()=>RP||(isDemo()?'2026-11':monthKey(today()));
function monthKey(d){return String(d||'').slice(0,7)}
function shiftMonth(k,n){let [y,m]=k.split('-').map(Number);m+=n;while(m<1){m+=12;y--}while(m>12){m-=12;y++}return y+'-'+String(m).padStart(2,'0')}
function reportData(k){
  const V=view();const M=model(V);const ns=V.notes.filter(n=>monthKey(n.date)===k);const ids=new Set(ns.map(n=>n.id));
  const first={};V.notes.forEach(n=>{const p=M.place[n.id];if(p&&(!first[p.f]||n.date<first[p.f]))first[p.f]=n.date});
  const newF=M.forests.filter(f=>monthKey(first[f.id])===k);
  const lvl=ns.filter(n=>M.place[n.id]&&M.place[n.id].node.tier>=3);
  const fz=M.links.filter(l=>l.type==='융합'&&(ids.has(l.from)||ids.has(l.to)));
  const essays=ns.filter(n=>n.kind==='essay');
  const weeks=[0,0,0,0,0];ns.forEach(n=>{const d=+String(n.date).slice(8,10);weeks[Math.min(4,Math.floor((d-1)/7))]++});
  const done=V.books.filter(b=>b.status==='done'&&monthKey(b.doneDate)===k).length;
  return {k,ns,books:new Set(ns.map(n=>n.bookId)).size,done,newF,lvl,fz,essays,weeks,M,V};
}
function renderReport(){
  const k=curMonth();const D=reportData(k);const [y,m]=k.split('-');$('#rpTitle').textContent=`${y}년 ${+m}월 성장`;
  const kp=[['기록',D.ns.length],['완독',D.done],['기록한 책',D.books],['새 숲',D.newF.length],['Lv3 이상',D.lvl.length],['융합',D.fz.length],['글',D.essays.length]];
  $('#rpKpis').innerHTML=kp.map(([t,v])=>`<div class="kpi"><b>${v}</b><span>${t}</span></div>`).join('');
  const mx=Math.max(1,...D.weeks);
  $('#rpBody').innerHTML=D.ns.length?`<div class="weeks">${D.weeks.map((w,i)=>i===4&&!w?'':`<div class="wk"><span>${i+1}주차</span><i style="width:${w/mx*100}%"></i><em>${w}</em></div>`).join('')}</div>
    ${D.newF.length?`<p class="hint" style="font-size:15px">새로 열린 숲: ${D.newF.map(f=>`<b>${esc(f.name)}</b>`).join(', ')}</p>`:''}
    ${D.essays.length?`<p class="hint" style="font-size:15px">이번 달 Lv4 글: ${D.essays.map(n=>`<button class="rename" data-open="${esc(n.id)}">${esc(n.title)}</button>`).join(', ')}</p>`:''}`:'<p class="empty">이 달에는 기록이 없어요.</p>';
  $('#rpAIText').textContent='';
}
async function rpAI(){
  if(isDemo()){toast('내 기록이 쌓이면 돌아볼 수 있어요.');return}if(!B.canAI()){toast('AI가 켜져 있을 때 쓸 수 있어요.');return}
  const D=reportData(curMonth());if(!D.ns.length){toast('이 달에는 기록이 없어요.');return}$('#rpAIText').textContent='한 달을 돌아보는 중…';
  try{const r=await B.ai(`한 사람이 ${curMonth()} 한 달 동안 책을 읽으며 남긴 기록입니다. 이 사람에게 말하듯 4~5문장으로 한 달을 돌아봐 주세요: 어떤 생각이 자랐는지, 서로 다른 분야가 어디서 만났는지, 다음 달에 이어 가면 좋을 질문 하나. 칭찬만 하지 말고 정직하게.
${coachPrompt()}
JSON만 출력: {"text":""}
기록:
${notesText(S,D.ns,400)}`,{tier:'quick',feature:'report'});$('#rpAIText').textContent=String(r&&r.text||'')}catch(e){$('#rpAIText').textContent='돌아보기를 받지 못했어요.'}
}

/* =========================================================
   공유 카드 (이미지)
   ========================================================= */
function wrapText(ctx,text,maxW){const out=[];for(const para of String(text).split('\n')){let line='';for(const ch of para){const t=line+ch;if(ctx.measureText(t).width>maxW&&line){out.push(line);line=ch.trim()?ch:''}else line=t}out.push(line)}return out}
async function makeCard(kind,id){
  try{await Promise.all([document.fonts.load('700 40px "Gowun Batang"'),document.fonts.load('400 30px "IBM Plex Sans KR"')])}catch(e){}
  const c=document.createElement('canvas');c.width=1080;c.height=1350;const x=c.getContext('2d');
  const SER='"Gowun Batang", serif',SAN='"IBM Plex Sans KR", sans-serif';
  const g=x.createLinearGradient(0,0,0,1350);g.addColorStop(0,'#0f2c20');g.addColorStop(1,'#0b1a13');x.fillStyle=g;x.fillRect(0,0,1080,1350);
  x.fillStyle='#ffffff10';for(let i=0;i<40;i++){x.beginPath();x.arc((i*263)%1080,(i*389)%1350,2+(i%3),0,7);x.fill()}
  const V=view(),M=model(V);
  x.textBaseline='alphabetic';
  if(kind==='note'){
    const n=V.notes.find(z=>z.id===id);if(!n)return;const P=M.place[id];const b=bookOf(V,n.bookId);
    x.fillStyle='#5fe0a0';x.font=`700 30px ${SAN}`;x.fillText(n.kind==='essay'?'Lv4 통합 스킬':P?`Lv${P.node.tier} 스킬`:'나의 깨달음',90,150);
    x.fillStyle='#fff';x.font=`700 60px ${SER}`;let y=240;
    for(const l of wrapText(x,n.kind==='essay'?n.title:(P?P.node.title:short(n.text,14)),900).slice(0,3)){x.fillText(l,90,y);y+=78}
    x.strokeStyle='#ffd27a';x.lineWidth=4;x.beginPath();x.moveTo(90,y-20);x.lineTo(210,y-20);x.stroke();y+=50;
    x.fillStyle='#e5f1e9';x.font=`400 40px ${SER}`;const body=n.kind==='essay'?n.text:n.text;const lines=wrapText(x,body,900);const maxL=Math.floor((1130-y)/64);
    lines.slice(0,maxL).forEach((l,i)=>{x.fillText(i===maxL-1&&lines.length>maxL?l.slice(0,-1)+'…':l,90,y);y+=64});
    x.fillStyle='#93ab9d';x.font=`400 28px ${SAN}`;x.fillText(`『${b.title}』${P?'  ·  '+P.fname+' › '+P.bname:''}`.slice(0,60),90,1200);
  }else if(kind==='report'){
    const D=reportData(curMonth());const [yy,mm]=curMonth().split('-');
    x.fillStyle='#5fe0a0';x.font=`700 30px ${SAN}`;x.fillText('이번 달 독서 성장',90,150);
    x.fillStyle='#fff';x.font=`700 84px ${SER}`;x.fillText(`${yy}년 ${+mm}월`,90,260);
    const kp=[['기록',D.ns.length],['완독',D.done],['기록한 책',D.books],['새 숲',D.newF.length],['Lv3 이상',D.lvl.length],['융합',D.fz.length],['글',D.essays.length]];
    kp.forEach(([t,v],i)=>{const cx=90+(i%2)*460,cy=340+Math.floor(i/2)*190;x.fillStyle='#ffffff0d';x.beginPath();x.roundRect(cx,cy,420,165,24);x.fill();x.fillStyle=['#5fe0a0','#ffd27a','#c3ec6a','#ff8a5c','#fff3d6','#ffd27a','#5fe0a0'][i];x.font=`700 80px ${SER}`;x.fillText(String(v),cx+36,cy+96);x.fillStyle='#93ab9d';x.font=`400 30px ${SAN}`;x.fillText(t,cx+36,cy+142)});
    if(D.newF.length){x.fillStyle='#e5f1e9';x.font=`400 34px ${SER}`;x.fillText(('새 숲: '+D.newF.map(f=>f.name).join(', ')).slice(0,34),90,1150)}
  }else{
    x.fillStyle='#5fe0a0';x.font=`700 30px ${SAN}`;x.fillText('나의 독서 숲',90,150);
    x.fillStyle='#fff';x.font=`700 72px ${SER}`;x.fillText(`숲 ${M.forests.length}개 · 기록 ${V.notes.length}개`,90,245);
    const fs=M.forests.slice(0,6);const cols=fs.length<=2?fs.length||1:fs.length<=4?2:3;const cw=900/cols,rows=Math.max(1,Math.ceil(fs.length/cols)),ch=800/rows;
    const pos={};fs.forEach((f,i)=>{const r=Math.floor(i/cols),cc=i%cols;pos[f.id]={x:90+cw*(cc+.5),y:320+ch*(r+.45),r:Math.min(cw*0.36,ch*0.3,170),f}});
    const pair={};M.links.filter(l=>l.type==='융합').forEach(l=>{const k=[M.place[l.from].f,M.place[l.to].f].sort().join('|');pair[k]=(pair[k]||0)+1});
    for(const k in pair){const [a,b]=k.split('|');if(!pos[a]||!pos[b])continue;x.strokeStyle='#ffd27a';x.setLineDash([4,14]);x.lineCap='round';x.lineWidth=Math.min(12,4+pair[k]*2);x.beginPath();x.moveTo(pos[a].x,pos[a].y);x.quadraticCurveTo((pos[a].x+pos[b].x)/2,(pos[a].y+pos[b].y)/2-90,pos[b].x,pos[b].y);x.stroke()}
    x.setLineDash([]);
    for(const id in pos){const p=pos[id];const nodes=p.f.branches.flatMap(b=>b.nodes);const mt=Math.max(...nodes.map(n=>n.tier));const col=TIER[Math.min(4,mt)];
      x.fillStyle=col+'22';x.beginPath();x.arc(p.x,p.y,p.r+22,0,7);x.fill();const rg=x.createRadialGradient(p.x-p.r*.3,p.y-p.r*.3,4,p.x,p.y,p.r);rg.addColorStop(0,'#1f5a40');rg.addColorStop(1,'#0f2c20');x.fillStyle=rg;x.beginPath();x.arc(p.x,p.y,p.r,0,7);x.fill();x.strokeStyle=col;x.lineWidth=5;x.stroke();
      x.textAlign='center';x.fillStyle='#fff';x.font=`700 ${Math.round(p.r*.32)}px ${SER}`;x.fillText(short(p.f.name,6),p.x,p.y+4);x.fillStyle=col;x.font=`700 ${Math.round(p.r*.2)}px ${SAN}`;x.fillText(`${nodes.length}개 · Lv${mt}`,p.x,p.y+p.r*.42);x.fillStyle='#93ab9d';x.font=`400 ${Math.round(Math.max(22,p.r*.16))}px ${SAN}`;p.f.branches.slice(0,2).forEach((b,j)=>x.fillText(short(b.name,10),p.x,p.y+p.r+46+j*34));x.textAlign='left'}
    const fz=M.links.filter(l=>l.type==='융합').length;x.fillStyle='#ffd27a';x.font=`700 34px ${SAN}`;x.fillText(`융합 스킬 ${fz}개`,90,1200);
  }
  x.fillStyle='#5fe0a0';x.font=`700 30px ${SER}`;x.fillText('독서 스킬트리',90,1290);x.fillStyle='#6f8a7b';x.font=`400 26px ${SAN}`;x.textAlign='right';x.fillText(today(),990,1290);x.textAlign='left';
  c.toBlob(async blob=>{const url=URL.createObjectURL(blob);const name=`스킬트리-${kind}-${today()}.png`;CARD={blob,name};
    openModal(`<h2 class="h3">공유 카드</h2><img class="cardimg" src="${url}" alt="공유 카드 미리보기"><div class="mrow"><button class="btn ghost" data-mclose>닫기</button>${navigator.canShare&&navigator.canShare({files:[new File([blob],name,{type:'image/png'})]})?'<button class="btn ghost" id="cardShare">공유하기</button>':''}<button class="btn" id="cardSave">이미지 저장</button></div>`);
    $('#cardSave').onclick=saveCard;const sh=$('#cardShare');if(sh)sh.onclick=async()=>{try{await navigator.share({files:[new File([CARD.blob],CARD.name,{type:'image/png'})],title:'독서 스킬트리'})}catch(e){}};
  },'image/png');
}
let CARD=null;
async function saveCard(){if(!CARD)return;
  if(B.download){try{await B.download(CARD.blob,CARD.name);toast('이미지를 저장했어요.');return}catch(e){toast('저장이 취소되었어요.');return}}
  const a=document.createElement('a');a.href=URL.createObjectURL(CARD.blob);a.download=CARD.name;document.body.appendChild(a);a.click();a.remove();toast('이미지를 저장했어요.')}

/* ---------- 묶어서 그리기 & 이벤트 ---------- */
function renderFeatures(){renderCoach();renderWrite();renderQuests();renderWish();renderRevisit();renderReport()}
$('#wBranch').onchange=e=>{W.ref=e.target.value;saveDraft();renderWrite()};
$('#wTitle').oninput=saveDraft;$('#wBody').oninput=()=>{wCount();clearTimeout(wCount.t);wCount.t=setTimeout(saveDraft,500)};
$('#wCoach').onclick=wCoach;$('#wFeedback').onclick=wFeedback;$('#wSave').onclick=wSave;
$('#qGet').onclick=getQuests;
$('#mapCard').onclick=()=>makeCard('map');$('#rpCard').onclick=()=>makeCard('report');
$('#rpPrev').onclick=()=>{RP=shiftMonth(curMonth(),-1);renderReport()};$('#rpNext').onclick=()=>{RP=shiftMonth(curMonth(),1);renderReport()};$('#rpAI').onclick=rpAI;
document.addEventListener('click',e=>{const c=e.target.closest('[data-cstyle],[data-cdepth],[data-cup],[data-cupno]');if(c){if(isDemo()){toast('내 기록을 남긴 뒤 바꿀 수 있어요.');return}const d=c.dataset;if(d.cstyle)setCoach({style:d.cstyle});else if(d.cdepth)setCoach({depth:d.cdepth});else if(d.cup){setCoach({depth:d.cup});toast(`코치가 ‘${CDEPTH[d.cup][0]}’ 깊이로 레벨업했어요.`)}else if(d.cupno)setCoach({dismissed:d.cupno});return}});
document.addEventListener('click',e=>{const t=e.target.closest('[data-wformat],[data-qadd],[data-qskip],[data-wish],[data-rvkeep],[data-rvchange],[data-rvnext],[data-card-note]');if(!t)return;const d=t.dataset;
  if(d.wformat){W.format=d.wformat;saveDraft();renderWrite()}
  else if(d.qadd)questAdd(+d.qadd);else if(d.qskip)questSkip(+d.qskip);
  else if(d.wish){$('#fBook').value=d.wish;setKind('insight');$('#fText').focus();$('.stage').scrollIntoView({behavior:'smooth'})}
  else if(d.rvkeep)rvKeep(d.rvkeep);else if(d.rvchange)rvChange(d.rvchange);else if('rvnext' in d){rvSkip++;renderRevisit()}
  else if(d.cardNote){closeModal();makeCard('note',d.cardNote)}});
loadDraft();

