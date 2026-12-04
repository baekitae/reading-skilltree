'use strict';
/* =========================================================
   독서 모임: 같은 책을 읽고 감상을 모으고,
   AI가 공통점·다른 관점·토론 질문으로 묶어 주는 곳
   ========================================================= */
const G={list:null,cur:null,data:null,unsub:null,busy:false,kind:'insight',t:null};
const GKIND={quote:'밑줄',insight:'감상',question:'질문'};
const groupsOn=()=>B.name==='supabase'&&!!(B.me&&B.me());
const nickPref=()=>{try{return localStorage.getItem('rst-nick')||''}catch(e){return ''}};
const setNick=v=>{try{localStorage.setItem('rst-nick',v)}catch(e){}};
const ago=t=>{const d=(Date.now()-new Date(t))/1000;if(d<60)return '방금';if(d<3600)return Math.floor(d/60)+'분 전';if(d<86400)return Math.floor(d/3600)+'시간 전';if(d<86400*7)return Math.floor(d/86400)+'일 전';return String(t).slice(0,10)};
const errMsg=e=>String(e&&(e.message||e.error_description)||e||'').replace(/^.*?:\s*/,'')||'잠시 후 다시 시도해 주세요.';

async function renderGroups(){
  const box=$('#groupView');if(!box)return;
  if(B.name!=='supabase'){box.innerHTML=`<h2>독서 모임</h2><div class="card gnote"><p>같은 책을 읽는 사람들과 감상을 나누고, AI가 <b>공통된 생각·서로 다른 관점·토론 질문</b>으로 묶어 주는 기능이에요.</p><p class="hint">여러 사람이 함께 쓰는 기능이라 로그인한 배포 사이트에서만 열려요. <a href="https://baekitae.github.io/reading-skilltree/#group" target="_blank" rel="noopener">배포 사이트에서 열기</a></p></div>`;return}
  if(!groupsOn()){box.innerHTML=`<h2>독서 모임</h2><div class="card gnote"><p>모임은 로그인해야 쓸 수 있어요. 위쪽에서 로그인 링크를 받아 주세요.</p></div>`;return}
  if(G.cur)return renderGroup();
  if(!G.list){box.innerHTML='<h2>독서 모임</h2><p class="hint">모임을 불러오는 중…</p>';try{G.list=await B.grp.list()}catch(e){box.innerHTML=`<h2>독서 모임</h2><p class="hint">모임을 불러오지 못했어요: ${esc(errMsg(e))}</p>`;return}}
  const nick=esc(nickPref());
  const bookOpts=S.books.map(b=>`<option value="${esc(b.id)}">${esc(b.title)}</option>`).join('');
  box.innerHTML=`<h2>독서 모임</h2>
  <p class="sub" style="margin-top:0">같은 책을 읽고 감상을 올리면, AI가 공통된 생각과 서로 다른 관점, 토론 질문으로 묶어 줘요. 마음에 드는 감상은 출처와 함께 내 숲으로 가져올 수 있어요.</p>
  <div class="gforms">
    <form class="card gform" id="gCreate"><h3>모임 만들기</h3>
      <label for="gcName">모임 이름</label><input id="gcName" maxlength="60" placeholder="예: 6학년 2반 아침 독서, 화요 북클럽" required>
      <label for="gcBook">함께 읽을 책</label><select id="gcBook">${bookOpts}<option value="__new"${S.books.length?'':' selected'}>직접 입력…</option></select>
      <div id="gcNew" class="grid2g"${S.books.length?' hidden':''}><input id="gcTitle" maxlength="120" placeholder="책 제목"><input id="gcAuthor" maxlength="60" placeholder="지은이"></div>
      <label for="gcNick">모임에서 쓸 내 별명</label><input id="gcNick" maxlength="20" value="${nick}" placeholder="예: 책벌레" required>
      <button class="btn wide">만들고 초대 코드 받기</button></form>
    <form class="card gform" id="gJoin"><h3>초대 코드로 참여</h3>
      <label for="gjCode">초대 코드 (6자리)</label><input id="gjCode" maxlength="6" placeholder="예: 5NTUDF" autocomplete="off" style="text-transform:uppercase;letter-spacing:3px" required>
      <label for="gjNick">모임에서 쓸 내 별명</label><input id="gjNick" maxlength="20" value="${nick}" placeholder="예: 책벌레" required>
      <button class="btn wide">참여하기</button>
      <p class="hint">학생과 함께라면 실명 대신 별명을 써 주세요. 모임 안에서는 별명만 보여요.</p></form>
  </div>
  <h3 class="shelfh" style="font-size:18px">내 모임</h3>
  ${G.list.length?`<div class="glist">${G.list.map((g,i)=>`<button class="gitem" data-gopen="${esc(g.id)}">${coverHTML({title:g.book_title,cover:g.cover},i)}<div><b>${esc(g.name)}</b><span>${esc(g.book_title)}${g.book_author?' · '+esc(g.book_author):''}</span><small>${g.myRole==='host'?'모임장 · ':''}${esc(g.myNick)}</small></div></button>`).join('')}</div>`:'<p class="empty">아직 참여한 모임이 없어요. 모임을 만들거나 초대 코드로 들어가 보세요.</p>'}`;
  const sel=$('#gcBook');sel.onchange=()=>{$('#gcNew').hidden=sel.value!=='__new'};
  $('#gCreate').onsubmit=async e=>{e.preventDefault();if(G.busy)return;
    const nick=$('#gcNick').value.trim(),name=$('#gcName').value.trim();let title,author,cover='';
    if(sel.value==='__new'){title=$('#gcTitle').value.trim();author=$('#gcAuthor').value.trim()}else{const b=S.books.find(x=>x.id===sel.value);title=b.title;author=b.author||'';cover=b.cover&&/^https?:/.test(b.cover)?b.cover:''}
    if(!name||!nick||!title){toast('모임 이름, 책 제목, 별명을 적어 주세요.');return}
    G.busy=true;try{const g=await B.grp.create({name,title,author,cover,nick});setNick(nick);G.list=null;toast(`모임을 만들었어요. 초대 코드는 ${g.code}예요.`);openGroup(g.id)}catch(err){toast('만들지 못했어요: '+errMsg(err))}finally{G.busy=false}};
  $('#gJoin').onsubmit=async e=>{e.preventDefault();if(G.busy)return;const code=$('#gjCode').value.trim().toUpperCase(),nick=$('#gjNick').value.trim();if(code.length<6||!nick){toast('6자리 코드와 별명을 적어 주세요.');return}
    G.busy=true;try{const g=await B.grp.join(code,nick);setNick(nick);G.list=null;toast(`‘${g.name}’ 모임에 들어왔어요.`);openGroup(g.id)}catch(err){toast(errMsg(err))}finally{G.busy=false}};
}

async function openGroup(gid){
  if(G.unsub){G.unsub();G.unsub=null}
  G.cur=gid;G.data=null;$('#groupView').innerHTML='<p class="hint">모임을 여는 중…</p>';
  try{G.data=await B.grp.load(gid)}catch(e){G.cur=null;toast('모임을 열지 못했어요: '+errMsg(e));return renderGroups()}
  G.unsub=B.grp.subscribe(gid,()=>{clearTimeout(G.t);G.t=setTimeout(refreshGroup,500)});
  renderGroup();window.scrollTo({top:0});
}
async function refreshGroup(){if(!G.cur)return;try{const d=await B.grp.load(G.cur);const keep=$('#gpText')?$('#gpText').value:'';G.data=d;renderGroup();if(keep&&$('#gpText'))$('#gpText').value=keep}catch(e){}}
function closeGroup(){if(G.unsub){G.unsub();G.unsub=null}G.cur=null;G.data=null;G.list=null;renderGroups()}

function groupBook(g){return S.books.find(b=>norm(b.title)===norm(g.book_title))}
function nickOf(uidv){const m=G.data.members.find(x=>x.user_id===uidv);return m?m.nickname:'떠난 회원'}

function renderGroup(){
  const D=G.data;if(!D)return;const g=D.group,me=B.me();
  const host=D.members.some(m=>m.user_id===me&&m.role==='host');
  const likeN={},liked=new Set();for(const l of D.likes){likeN[l.post_id]=(likeN[l.post_id]||0)+1;if(l.user_id===me)liked.add(l.post_id)}
  const mine=groupBook(g);const myNotes=mine?S.notes.filter(n=>n.bookId===mine.id&&n.kind!=='essay'):[];
  const posts=[...D.posts].reverse();
  $('#groupView').innerHTML=`<button class="btn ghost" id="gBack">‹ 내 모임</button>
  <div class="ghead">${coverHTML({title:g.book_title,cover:g.cover},0)}<div>
    <h2 style="margin:0">${esc(g.name)}</h2><p class="hint" style="margin:4px 0 0">${esc(g.book_title)}${g.book_author?' · '+esc(g.book_author):''}</p>
    <div class="gcode">초대 코드 <b>${esc(g.code)}</b><button class="btn ghost" id="gCopy">복사</button></div>
    <div class="chips">${D.members.map(m=>`<span class="gchip${m.user_id===me?' mine':''}">${esc(m.nickname)}${m.role==='host'?' ★':''}</span>`).join('')}</div></div></div>

  <section class="gmap card" id="gMap">${mapHTML(g,D)}</section>

  <form class="card gcompose" id="gPost">
    <div class="seg seg3" role="group" aria-label="올릴 종류">${Object.entries(GKIND).map(([k,v])=>`<button type="button" data-gk="${k}" aria-pressed="${G.kind===k}">${v}</button>`).join('')}</div>
    <textarea id="gpText" maxlength="2000" rows="3" placeholder="${G.kind==='quote'?'마음에 남은 문장을 옮겨 적어요':G.kind==='question'?'함께 이야기해 보고 싶은 질문':'읽으며 든 생각이나 느낌'}"></textarea>
    <div class="grow"><input id="gpPage" maxlength="12" inputmode="numeric" placeholder="쪽 (선택)" aria-label="쪽"><button class="btn">올리기</button>${myNotes.length?`<button type="button" class="btn ghost" id="gFromMine">내 기록에서 가져오기 (${myNotes.length})</button>`:''}</div>
  </form>

  <h3 class="shelfh" style="font-size:18px">감상 ${D.posts.length}</h3>
  ${posts.length?`<div class="gfeed">${posts.map(p=>`<article class="gpost k-${esc(p.kind)}" id="gp-${esc(p.id)}">
    <header><b>${esc(nickOf(p.user_id))}</b><span class="kind ${p.kind==='quote'?'q':''}">${GKIND[p.kind]||'감상'}</span>${p.page?`<span class="hint">${esc(p.page)}쪽</span>`:''}<time>${esc(ago(p.created_at))}</time></header>
    <p>${esc(p.text)}</p>
    <footer><button class="btn ghost${liked.has(p.id)?' on':''}" data-glike="${esc(p.id)}" aria-pressed="${liked.has(p.id)}">공감 ${likeN[p.id]||0}</button>
    <button class="btn ghost" data-gtake="${esc(p.id)}">내 숲으로</button>
    ${p.user_id===me||host?`<button class="btn ghost" data-gdel="${esc(p.id)}">지우기</button>`:''}</footer></article>`).join('')}</div>`:'<p class="empty">첫 감상을 올려 보세요. 세 명 이상 올리면 생각 지도를 만들 수 있어요.</p>'}

  <div class="quick" style="margin-top:28px">${g.owner===me?'<button class="btn ghost" id="gRemove">모임 없애기</button>':'<button class="btn ghost" id="gLeave">모임 나가기</button>'}</div>`;

  $('#gBack').onclick=closeGroup;
  $('#gCopy').onclick=async()=>{try{await navigator.clipboard.writeText(g.code);toast('초대 코드를 복사했어요.')}catch(e){toast('초대 코드: '+g.code)}};
  document.querySelectorAll('[data-gk]').forEach(b=>b.onclick=()=>{G.kind=b.dataset.gk;document.querySelectorAll('[data-gk]').forEach(x=>x.setAttribute('aria-pressed',x===b));$('#gpText').placeholder=G.kind==='quote'?'마음에 남은 문장을 옮겨 적어요':G.kind==='question'?'함께 이야기해 보고 싶은 질문':'읽으며 든 생각이나 느낌';$('#gpText').focus()});
  $('#gPost').onsubmit=async e=>{e.preventDefault();const t=$('#gpText').value.trim();if(!t){$('#gpText').focus();return}if(G.busy)return;G.busy=true;
    try{await B.grp.post(g.id,{kind:G.kind,text:t,page:$('#gpPage').value.trim()});$('#gpText').value='';$('#gpPage').value='';await refreshGroup();toast('올렸어요.')}catch(err){toast('올리지 못했어요: '+errMsg(err))}finally{G.busy=false}};
  const fm=$('#gFromMine');if(fm)fm.onclick=()=>pickMine(g,myNotes);
  const sb=$('#gSum');if(sb)sb.onclick=()=>summarizeGroup();
  const lv=$('#gLeave');if(lv)lv.onclick=async()=>{if(!confirmInline(lv,'정말 나갈까요? 내가 올린 감상은 남아요.'))return;try{await B.grp.leave(g.id);toast('모임에서 나왔어요.');closeGroup()}catch(err){toast(errMsg(err))}};
  const rm=$('#gRemove');if(rm)rm.onclick=async()=>{if(!confirmInline(rm,'모임과 모든 감상이 지워져요. 한 번 더 누르면 없애요.'))return;try{await B.grp.remove(g.id);toast('모임을 없앴어요.');closeGroup()}catch(err){toast(errMsg(err))}};
  requestAnimationFrame(animateMap);
}

/** 브라우저 확인 창 대신: 첫 클릭은 경고, 4초 안에 다시 누르면 실행 */
function confirmInline(btn,msg){if(btn.dataset.armed==='1')return true;btn.dataset.armed='1';const t=btn.textContent;btn.textContent='한 번 더 누르면 진행';toast(msg);setTimeout(()=>{btn.dataset.armed='';btn.textContent=t},4000);return false}

/* ---------- 생각 지도 ---------- */
function mapHTML(g,D){
  const s=g.summary,n=D.posts.length;const canAI=B.canAI&&B.canAI();
  const btn=`<button class="btn${s?' ghost':''}" id="gSum"${n<2?' disabled':''}>${s?'새 감상까지 다시 묶기':'AI로 생각 지도 만들기'}</button>`;
  if(!s)return `<div class="head-row"><h3>생각 지도</h3>${btn}</div><p class="hint" style="margin:6px 0 0">${n<2?'감상이 두 개 이상 모이면 만들 수 있어요.':'모인 감상을 공통된 생각, 서로 다른 관점, 토론 질문으로 묶어 드려요.'}${canAI?'':' (AI는 허용된 계정에서만 돌아가요)'}</p>`;
  const ref=ids=>(ids||[]).map(id=>D.posts.find(p=>p.id===id)).filter(Boolean).map(p=>`<a href="#gp-${esc(p.id)}" data-gjump="${esc(p.id)}">${esc(nickOf(p.user_id))}</a>`).join('');
  const stale=n>(s.count||0)?`<span class="hint">· 그 뒤로 새 감상 ${n-(s.count||0)}개</span>`:'';
  return `<div class="head-row"><h3>생각 지도 <small class="hint">${esc(ago(g.summarized_at))} ${stale}</small></h3>${btn}</div>
  ${radialSVG(g,s)}
  <div class="gcols">
    <div class="gcol c1"><h4>함께한 생각</h4><ul>${(s.common||[]).map(c=>`<li>${esc(c.text)}<span class="who">${ref(c.posts)}</span></li>`).join('')||'<li class="hint">아직 없어요</li>'}</ul></div>
    <div class="gcol c2"><h4>서로 다른 관점</h4><ul>${(s.different||[]).map(d=>`<li><b>${esc(d.topic)}</b>${(d.views||[]).map(v=>`<div class="view">${esc(v.text)}<span class="who">${ref(v.posts)}</span></div>`).join('')}</li>`).join('')||'<li class="hint">아직 없어요</li>'}</ul></div>
    <div class="gcol c3"><h4>토론 질문</h4><ol>${(s.questions||[]).map(q=>`<li>${esc(q)}</li>`).join('')}</ol></div>
  </div>
  ${s.highlight&&s.highlight.post&&D.posts.some(p=>p.id===s.highlight.post)?`<p class="ghl">눈여겨볼 감상: <a href="#gp-${esc(s.highlight.post)}" data-gjump="${esc(s.highlight.post)}">${esc(nickOf(D.posts.find(p=>p.id===s.highlight.post).user_id))}님</a> — ${esc(s.highlight.why||'')}</p>`:''}`;
}
function radialSVG(g,s){
  const items=[...(s.common||[]).map(c=>({t:c.text,c:'var(--leaf)'})),...(s.different||[]).map(d=>({t:d.topic,c:'var(--accent)'})),...(s.questions||[]).map(q=>({t:q,c:'var(--gq)'}))].slice(0,12);
  if(!items.length)return '';const W=640,H=300,cx=W/2,cy=H/2;
  const out=items.map((it,i)=>{const a=-Math.PI/2+i*2*Math.PI/items.length;const rx=250,ry=110;const x=cx+Math.cos(a)*rx,y=cy+Math.sin(a)*ry;
    return `<path class="gline" d="M${cx},${cy} Q${(cx+x)/2+Math.sin(a)*20},${(cy+y)/2-Math.cos(a)*20} ${x},${y}" stroke="${it.c}" style="animation-delay:${i*0.08}s"/><g class="gdot" style="animation-delay:${0.6+i*0.08}s"><circle cx="${x}" cy="${y}" r="7" fill="${it.c}"/><text x="${x}" y="${y+(y<cy?-13:22)}" text-anchor="middle">${esc(short(it.t,14))}</text></g>`}).join('');
  return `<svg class="gradial" viewBox="0 0 ${W} ${H}" role="img" aria-label="모임 생각 지도">${out}<circle cx="${cx}" cy="${cy}" r="34" class="gcore"/><text x="${cx}" y="${cy+5}" text-anchor="middle" class="gcoret">${esc(short(g.book_title,7))}</text></svg>`;
}
function animateMap(){document.querySelectorAll('.gline').forEach(p=>{try{const L=p.getTotalLength();p.style.strokeDasharray=L;p.style.strokeDashoffset=L;p.classList.add('go')}catch(e){}})}

async function summarizeGroup(){
  const D=G.data,g=D.group;if(D.posts.length<2||G.busy)return;
  if(!(B.canAI&&B.canAI())){toast('AI를 쓸 수 없는 계정이에요.');return}
  const btn=$('#gSum');G.busy=true;btn.disabled=true;btn.textContent='감상을 읽고 묶는 중…';
  const posts=D.posts.slice(-200);const key=posts.map((p,i)=>['p'+(i+1),p]);
  const lines=key.map(([k,p])=>`[${k}] ${nickOf(p.user_id)} (${GKIND[p.kind]}${p.page?', '+p.page+'쪽':''}): ${p.text.replace(/\s+/g,' ').slice(0,600)}`).join('\n');
  const prompt=`독서 모임 "${g.name}"이 『${g.book_title}』${g.book_author?'('+g.book_author+')':''}을 읽고 남긴 감상들이에요.
${lines}

이 감상들을 모임 진행자가 바로 쓸 수 있게 묶어 주세요. 규칙:
- 감상에 없는 내용을 지어내지 말고, 각 항목에 근거가 된 감상 번호(p1 같은)를 posts 배열에 넣어요.
- common: 여러 사람이 함께한 생각 2~4개. 각각 한 문장.
- different: 사람마다 갈린 지점 1~3개. topic은 짧은 쟁점 이름, views는 서로 다른 입장 2~3개(각 한 문장, 근거 posts).
- questions: 모임에서 바로 던질 수 있는 열린 토론 질문 3개. 감상 속 갈림길에서 나온 질문으로.
- highlight: 다른 사람에게 새로운 시각을 줄 만한 감상 하나와 그 이유 한 문장.
- 이름 대신 별명만 쓰고, 쉬운 우리말로.
JSON만 답하세요: {"common":[{"text":"","posts":["p1"]}],"different":[{"topic":"","views":[{"text":"","posts":["p2"]}]}],"questions":["",""],"highlight":{"post":"p3","why":""}}`;
  try{
    const r=await B.ai(prompt,{feature:'group-summary'});const M=Object.fromEntries(key.map(([k,p])=>[k,p.id]));const map=a=>(Array.isArray(a)?a:[]).map(x=>M[String(x).trim()]).filter(Boolean);
    const s={count:D.posts.length,
      common:(r.common||[]).slice(0,5).map(c=>({text:String(c.text||'').slice(0,200),posts:map(c.posts)})).filter(c=>c.text),
      different:(r.different||[]).slice(0,4).map(d=>({topic:String(d.topic||'').slice(0,60),views:(d.views||[]).slice(0,4).map(v=>({text:String(v.text||'').slice(0,200),posts:map(v.posts)})).filter(v=>v.text)})).filter(d=>d.topic),
      questions:(r.questions||[]).slice(0,5).map(q=>String(q).slice(0,200)).filter(Boolean),
      highlight:r.highlight&&M[String(r.highlight.post||'').trim()]?{post:M[String(r.highlight.post).trim()],why:String(r.highlight.why||'').slice(0,200)}:null};
    await B.grp.setSummary(g.id,s);g.summary=s;g.summarized_at=new Date().toISOString();renderGroup();toast('생각 지도를 만들었어요.');
  }catch(e){toast('생각 지도를 만들지 못했어요: '+errMsg(e));btn.disabled=false;btn.textContent='AI로 생각 지도 만들기'}finally{G.busy=false}
}

/* ---------- 내 기록 → 모임 ---------- */
function pickMine(g,notes){
  openModal(`<h2 style="margin-top:0">내 기록에서 가져오기</h2><p class="hint">『${esc(g.book_title)}』에 남긴 내 기록이에요. 모임에 올릴 것을 골라 주세요.</p>
  <div class="picklist">${notes.map(n=>`<label><input type="checkbox" value="${esc(n.id)}"><span><small>${n.kind==='quote'?'밑줄':'깨달음'}${n.loc&&n.loc.page?' · '+esc(n.loc.page)+'쪽':''}</small>${esc(n.text)}</span></label>`).join('')}</div>
  <div class="quick"><button class="btn" id="pmGo">올리기</button><button class="btn ghost" data-mclose>닫기</button></div>`);
  $('#pmGo').onclick=async()=>{const ids=[...document.querySelectorAll('.picklist input:checked')].map(x=>x.value);if(!ids.length){toast('하나 이상 골라 주세요.');return}
    $('#pmGo').disabled=true;let ok=0;for(const id of ids){const n=notes.find(x=>x.id===id);try{await B.grp.post(g.id,{kind:n.kind==='quote'?'quote':'insight',text:n.text.slice(0,2000),page:n.loc&&n.loc.page?String(n.loc.page):''});ok++}catch(e){toast('일부를 올리지 못했어요: '+errMsg(e));break}}
    closeModal();await refreshGroup();if(ok)toast(`${ok}개를 모임에 올렸어요.`)};
}

/* ---------- 모임 감상 → 내 숲 ---------- */
function takePost(pid){
  const D=G.data,g=D.group,p=D.posts.find(x=>x.id===pid);if(!p)return;const who=nickOf(p.user_id);
  openModal(`<h2 style="margin-top:0">내 숲으로 가져오기</h2>
  <p class="src">“${esc(p.text)}”<br><small>— ${esc(who)}, ‘${esc(g.name)}’ 모임</small></p>
  <label for="tkText">이 감상을 읽고 생긴 내 생각</label><textarea id="tkText" rows="4" maxlength="3000" placeholder="그대로 공감했다면 왜 와닿았는지, 생각이 달랐다면 어떻게 다른지 적어 보세요."></textarea>
  <p class="hint">출처(별명·모임)와 함께 『${esc(g.book_title)}』의 깨달음으로 저장돼요. ‘가지 잇기’로 숲에 자리를 잡아 주세요.</p>
  <div class="quick"><button class="btn" id="tkGo">내 깨달음으로 저장</button><button class="btn ghost" data-mclose>닫기</button></div>`);
  $('#tkGo').onclick=async()=>{const t=$('#tkText').value.trim();if(!t){$('#tkText').focus();return}$('#tkGo').disabled=true;
    let b=groupBook(g);if(!b){b={id:'b'+uid(),title:g.book_title.slice(0,100),author:g.book_author||'',cover:g.cover||'',status:'reading'};S.books.push(b);await saveBook(b)}
    await addNote({bookId:b.id,kind:'insight',text:t,src:p.text,loc:p.page?{type:'page',page:p.page}:undefined,group:{id:g.id,name:g.name,nick:who,postId:p.id}});
    closeModal();toast('내 숲에 깨달음으로 저장했어요.')};
}

/* ---------- 이벤트 ---------- */
document.addEventListener('click',async e=>{
  const o=e.target.closest('[data-gopen]');if(o){openGroup(o.dataset.gopen);return}
  const j=e.target.closest('[data-gjump]');if(j){e.preventDefault();const el=document.getElementById('gp-'+j.dataset.gjump);if(el){el.scrollIntoView({behavior:'smooth',block:'center'});el.classList.remove('flash');void el.offsetWidth;el.classList.add('flash')}return}
  const l=e.target.closest('[data-glike]');if(l){const on=l.getAttribute('aria-pressed')!=='true';l.disabled=true;try{await B.grp.like(l.dataset.glike,on);await refreshGroup()}catch(err){toast(errMsg(err));l.disabled=false}return}
  const t=e.target.closest('[data-gtake]');if(t){takePost(t.dataset.gtake);return}
  const d=e.target.closest('[data-gdel]');if(d){if(!confirmInline(d,'한 번 더 누르면 이 감상을 지워요.'))return;try{await B.grp.delPost(d.dataset.gdel);await refreshGroup();toast('지웠어요.')}catch(err){toast(errMsg(err))}return}
  if(e.target.closest('[data-mclose]'))closeModal();
});
document.addEventListener('tabchange',e=>{if(e.detail==='group')renderGroups()});
