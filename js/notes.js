'use strict';
/* =========================================================
   기록 자세히 (서랍)
   ========================================================= */
function openNote(id){
  const V=view();const n=V.notes.find(x=>x.id===id);if(!n)return;const M=model(V);const P=M.place[id];const canEdit=!isDemo();
  const bi=V.books.findIndex(b=>b.id===n.bookId);const b=bookOf(V,n.bookId);
  const rel=M.links.filter(l=>l.from===id||l.to===id).map(l=>{const o=l.from===id?l.to:l.from;const on=V.notes.find(x=>x.id===o);const op=M.place[o];
    const dir=l.type==='발전'?(l.from===id?'→ 이어서 발전':'← 여기서 출발'):l.type==='긴장'?'↔ 다른 관점':l.type==='융합'?`↔ 융합 · ${op?op.fname:''} 숲`:'↔ 비슷한 생각';
    const k=esc(l.from+'|'+l.to);const fb=isDemo()||l.auto?'':l.ok?'<span class="ok">✓ 확정한 연결</span>':`<span class="fb"><button class="btn ghost" data-lok="${k}">맞아요</button><button class="btn ghost" data-lno="${k}">아니에요</button></span>`;
    return on?`<li><button data-open="${esc(o)}"><b class="${l.type==='융합'?'fz':''}">${esc(dir)}</b><br>${esc(on.text)}${l.why?`<span class="why">왜 이어졌나: ${esc(l.why)}</span>`:''}</button>${fb}</li>`:''}).join('');
  const T=S.tree||{forests:[]};
  const locOpts=T.forests.flatMap(f=>f.branches.map(br=>`<option value="${esc(f.id+'|'+br.id)}"${P&&P.b===br.id?' selected':''}>${esc(f.name)} › ${esc(br.name)}</option>`)).join('');
  $('#drawer').innerHTML=`<button class="btn ghost close" data-close>닫기</button>
    <span class="kind ${n.kind==='quote'?'q':''}">${n.kind==='quote'?'밑줄 그은 문장':n.kind==='essay'?'나의 글 · '+(FORMAT[n.format]||'글'):n.summary?'책 한 줄 정리':n.group?'모임에서 얻은 깨달음':'나의 깨달음'}</span>
    ${P?`<h2 style="margin-top:10px">${esc(P.node.title)} <small style="font-size:15px;color:var(--leaf)">Lv${P.node.tier}</small></h2><p class="hint">${esc(P.fname)} › ${esc(P.bname)}</p>`:'<p class="hint" style="margin-top:12px">아직 연결 전</p>'}
    ${n.src?`<p class="src">“${esc(n.src)}”${n.group?`<br><small>— ${esc(n.group.nick)}, ‘${esc(n.group.name)}’ 모임</small>`:''}</p>`:''}
    <div id="tbox">${n.kind==='essay'?`<h3 class="serif" style="font-size:20px;margin:10px 0 0">${esc(n.title||'')}</h3><div class="essay">${esc(n.text)}</div>`:`<p class="quote">${esc(n.text)}</p>`}</div>
    <div class="quick" style="margin-top:0">${canEdit?`<button class="btn ghost" data-tedit="${esc(id)}">내용 고치기</button>`:''}<button class="btn ghost" data-card-note="${esc(id)}">공유 카드 만들기</button></div>
    <div class="meta">${coverHTML(b,Math.max(0,bi))}<div><b>${esc(b.title)}</b><br><span class="hint" style="margin:0">${esc(b.author||'')} · ${esc(n.date||'')}${n.loc&&n.loc.page?' · '+esc(n.loc.page)+'쪽':''}</span></div></div>
    ${n.loc&&(n.loc.cfi||n.loc.type==='pdf')?`<button class="btn ghost" data-goto="${esc(id)}">책에서 이 위치 열기</button>`:''}
    <h3 style="font-size:16px;margin:22px 0 0">이어진 생각</h3>${rel?`<ul class="rel">${rel}</ul>`:'<p class="empty">아직 연결된 기록이 없어요.</p>'}
    ${canEdit?`<h3 style="font-size:16px;margin:24px 0 0">자리와 레벨 바꾸기</h3>
    <label for="eLoc">숲 › 가지</label><select id="eLoc">${P?'':'<option value="">선택하세요</option>'}${locOpts}<option value="__new">새 숲·가지 만들기…</option></select>
    <div id="eNew" hidden class="grid2"><div><label for="eF">숲 이름</label><input id="eF" list="eFl"><datalist id="eFl">${T.forests.map(f=>`<option value="${esc(f.name)}">`).join('')}</datalist></div><div><label for="eB">가지 이름</label><input id="eB"></div></div>
    <div class="grid2"><div><label for="eTitle">스킬 이름</label><input id="eTitle" maxlength="20" value="${esc(P?P.node.title:short(n.text,10))}"></div>
    <div><label for="eTier">레벨</label><select id="eTier">${[1,2,3,4].map(t=>`<option value="${t}"${(P?P.node.tier:1)===t?' selected':''}>Lv${t}</option>`).join('')}</select></div></div>
    <button class="btn wide" data-edit="${esc(id)}">저장</button>
    <button class="btn ghost" style="margin-top:14px" data-ndel="${esc(id)}">이 기록 지우기</button>`:''}`;
  $('#drawer').classList.add('open');
  const el=$('#eLoc');if(el)el.onchange=()=>{$('#eNew').hidden=el.value!=='__new'};
}
async function saveEdit(id){
  const v=$('#eLoc').value;const patch={title:$('#eTitle').value.trim().slice(0,20)||'스킬',tier:+$('#eTier').value};const T=ensureTree();
  if(v==='__new'){const fn=$('#eF').value.trim(),bn=$('#eB').value.trim();if(!fn||!bn){toast('숲과 가지 이름을 적어 주세요.');return}
    let f=T.forests.find(x=>norm(x.name)===norm(fn));if(!f){f={id:'f'+uid(),name:fn.slice(0,24),branches:[]};T.forests.push(f)}
    let b=f.branches.find(x=>norm(x.name)===norm(bn));if(!b){b={id:'r'+uid(),name:bn.slice(0,24),summary:'',nodes:[]};f.branches.push(b)}
    await moveNote(id,f.id,b.id,patch)}
  else if(v){const [fid,bid]=v.split('|');await moveNote(id,fid,bid,patch)}else{toast('자리를 골라 주세요.');return}
  toast('저장했어요.');openNote(id);
}

/* =========================================================
   기록 추가: 직접 / 붙여넣기 / 사진
   ========================================================= */
async function addNote(n){n={id:'n'+uid(),date:today(),...n};n.text=String(n.text).slice(0,3000);S.notes.push(n);render();try{await saveNote(n)}catch(e){}try{await questProgress(n)}catch(e){}return n}
function setKind(k){UI.kind=k;$('#kQ').setAttribute('aria-pressed',k==='quote');$('#kI').setAttribute('aria-pressed',k==='insight');$('#fLabel').textContent=k==='quote'?'마음에 남은 문장':'깨달은 점';$('#fText').placeholder=k==='quote'?'책 속 문장을 그대로 옮겨 적어 보세요.':'책을 읽고 새로 알게 된 것, 바뀐 생각을 적어 보세요.'}
function bookSelect(id,sel){return `<select id="${id}">${S.books.map(b=>`<option value="${esc(b.id)}"${b.id===sel?' selected':''}>${esc(b.title)}</option>`).join('')}<option value="__new">새 책…</option></select><input id="${id}New" placeholder="새 책 제목" hidden style="margin-top:8px">`}
async function resolveBook(id){const v=$('#'+id).value;if(v!=='__new')return v;const t=$('#'+id+'New').value.trim();if(!t)return null;const b={id:'b'+uid(),title:t.slice(0,100),author:'',cover:''};S.books.push(b);await saveBook(b);return b.id}
function wireBookSelect(id){const s=$('#'+id);const f=()=>{$('#'+id+'New').hidden=s.value!=='__new'};s.onchange=f;f()}
function openModal(html){$('#mbox').innerHTML=html;$('#modal').hidden=false;const f=$('#mbox').querySelector('textarea,input,button');if(f)f.focus()}
function closeModal(){$('#modal').hidden=true;$('#mbox').innerHTML=''}
function splitPasted(t,mode){return String(t).split(mode==='line'?/\n+/:/\n\s*\n+/).map(s=>s.replace(/\s+/g,' ').trim().replace(/^["“'‘]+|["”'’]+$/g,'').trim()).filter(s=>s.length>1&&!/^https?:\/\//i.test(s))}
function openPaste(text='',titleHint=''){
  const guess=titleHint?S.books.find(b=>norm(titleHint).includes(norm(b.title))||norm(b.title).includes(norm(titleHint))):null;
  openModal(`<h2 class="h3">밑줄 한꺼번에 붙여넣기</h2><p class="hint">교보eBook 등에서 밑줄 → 공유 → 복사한 문장을 붙여넣으면 하나씩 나눠 저장해요.</p>
    <label for="pBook">어느 책인가요?</label>${bookSelect('pBook',guess?guess.id:(S.books[0]||{}).id)}
    <label for="pText">붙여넣기</label><textarea id="pText" placeholder="문장과 문장 사이를 빈 줄로 띄워 주세요.">${esc(text)}</textarea>
    <div class="seg" role="group" aria-label="나누는 방법" style="margin-top:10px"><button type="button" id="pmB" aria-pressed="true">빈 줄로 나누기</button><button type="button" id="pmL" aria-pressed="false">줄마다 나누기</button></div>
    <div class="cands" id="pCands"></div>
    <div class="mrow"><button class="btn ghost" data-mclose>취소</button><button class="btn" id="pSave">선택한 문장 저장</button></div>`);
  if(titleHint&&!guess){$('#pBook').value='__new';$('#pBookNew').value=titleHint}
  wireBookSelect('pBook');let mode='blank';
  const draw=()=>{const xs=splitPasted($('#pText').value,mode);$('#pCands').innerHTML=xs.length?xs.map((s,i)=>{const d=findDup(s);return `<label class="cand${d?' dup':''}"><input type="checkbox" ${d?'':'checked'} data-i="${i}"><span>${d?'<span class="dupl">이미 비슷한 기록이 있어요</span>':''}${esc(s)}</span></label>`}).join(''):'<p class="hint">붙여넣으면 여기에 문장이 나뉘어 보여요.</p>';$('#pCands').dataset.items=JSON.stringify(xs)};
  $('#pText').oninput=draw;$('#pmB').onclick=()=>{mode='blank';$('#pmB').setAttribute('aria-pressed',true);$('#pmL').setAttribute('aria-pressed',false);draw()};$('#pmL').onclick=()=>{mode='line';$('#pmL').setAttribute('aria-pressed',true);$('#pmB').setAttribute('aria-pressed',false);draw()};draw();
  $('#pSave').onclick=async()=>{const xs=JSON.parse($('#pCands').dataset.items||'[]');const pick=[...$('#pCands').querySelectorAll('input:checked')].map(c=>xs[+c.dataset.i]);if(!pick.length){toast('저장할 문장을 골라 주세요.');return}
    const bk=await resolveBook('pBook');if(!bk){toast('책을 골라 주세요.');return}closeModal();for(const t of pick)await addNote({bookId:bk,kind:'quote',text:t});toast(`문장 ${pick.length}개를 저장했어요.`)};
}
async function pagePhoto(file){
  if(!B.canImages()){toast('사진 인식은 AI가 켜져 있을 때 쓸 수 있어요.');return}
  toast('밑줄 친 문장을 찾는 중…');let r;
  try{const blob=await shrink(file,1600,1600,true);r=await B.ai(`이 사진은 사람이 읽고 있는 책의 한 페이지입니다. 펜·연필·형광펜으로 밑줄을 긋거나 표시(동그라미, 괄호, 형광)한 문장만 찾아 페이지에 인쇄된 그대로 옮겨 적으세요. 표시가 없으면 빈 배열로 두세요.
JSON만 출력: {"sentences":["..."],"page":"보이면 쪽 번호, 없으면 빈 문자열"}`,{images:[blob],tier:'default',feature:'page-photo'})}catch(e){console.error(e);toast('사진을 읽지 못했어요. 다시 찍어 주세요.');return}
  const xs=(r&&r.sentences||[]).map(String).filter(s=>s.trim());
  openModal(`<h2 class="h3">사진에서 찾은 밑줄</h2>${xs.length?'<p class="hint">틀린 글자는 고쳐서 저장하세요.</p>':'<p class="hint">밑줄 표시를 찾지 못했어요. 문장을 직접 적어도 돼요.</p>'}
    <label for="phBook">어느 책인가요?</label>${bookSelect('phBook',$('#fBook').value)}
    <div class="cands">${(xs.length?xs:['']).map((s,i)=>{const d=s&&findDup(s);return `<label class="cand${d?' dup':''}"><input type="checkbox" ${d?'':'checked'} data-i="${i}"><span style="flex:1">${d?'<span class="dupl">이미 비슷한 기록이 있어요</span>':''}<textarea data-t="${i}" style="min-height:70px">${esc(s)}</textarea></span></label>`}).join('')}</div>
    <div class="mrow"><button class="btn ghost" data-mclose>취소</button><button class="btn" id="phSave">저장</button></div>`);
  wireBookSelect('phBook');const page=String(r&&r.page||'').slice(0,10);
  $('#phSave').onclick=async()=>{const pick=[...$('#mbox').querySelectorAll('.cand')].filter(c=>c.querySelector('input').checked).map(c=>c.querySelector('textarea').value.trim()).filter(Boolean);if(!pick.length){toast('저장할 문장이 없어요.');return}
    const bk=await resolveBook('phBook');if(!bk){toast('책을 골라 주세요.');return}closeModal();for(const t of pick)await addNote({bookId:bk,kind:'quote',text:t,loc:page?{type:'page',page}:undefined});toast(`문장 ${pick.length}개를 저장했어요.`)};
}

/* ---------- 서재: 책 등록 / 표지 ---------- */
async function bookPhoto(file){
  try{UI.pendingCover=await shrink(file)}catch(e){toast('사진을 읽지 못했어요.');return}
  $('#coverResults').innerHTML=`<div><img src="${esc(UI.pendingCover)}" alt="찍은 표지"><p class="hint">찍은 표지</p></div>`;
  if(!B.canImages()){toast('제목과 지은이를 적고 책 꽂기를 눌러 주세요.');return}
  toast('표지에서 제목을 읽는 중…');
  try{const blob=await shrink(file,900,1200,true);const r=await B.ai(`이 사진은 책 표지입니다. 제목과 지은이를 읽어 주세요. 부제는 빼고, 읽을 수 없으면 빈 문자열.
JSON만 출력: {"title":"","author":""}`,{images:[blob],tier:'quick',feature:'book-photo'});
    if(r&&r.title){$('#bTitle').value=String(r.title).slice(0,100);$('#bAuthor').value=String(r.author||'').slice(0,60);toast('제목을 읽었어요. 확인하고 책 꽂기를 눌러 주세요.');if(B.coverSearch)coverSearch(r.title)}
    else toast('제목을 읽지 못했어요. 직접 적어 주세요.')}catch(e){toast('제목을 읽지 못했어요. 직접 적어 주세요.')}
}
async function coverSearch(q){
  q=String(q||$('#bTitle').value).trim();if(!q){toast('제목을 먼저 적어 주세요.');$('#bTitle').focus();return}
  if(!B.coverSearch)return;$('#coverResults').innerHTML='<p class="hint">찾는 중…</p>';
  try{const xs=await B.coverSearch(q);$('#coverResults').innerHTML=xs.length?xs.slice(0,8).map((x,i)=>`<button type="button" data-cover="${i}">${imgOK(x.thumbnail)?`<img src="${esc(x.thumbnail)}" alt="">`:'<img alt="">'}<b>${esc(short(x.title,18))}</b><br><span class="hint">${esc(short((x.authors||[]).join(', '),14))} · ${esc(x.publisher||'')}</span></button>`).join(''):'<p class="hint">검색 결과가 없어요.</p>';
    $('#coverResults').dataset.items=JSON.stringify(xs.slice(0,8))}catch(e){$('#coverResults').innerHTML='<p class="hint">표지 검색에 실패했어요.</p>'}
}

