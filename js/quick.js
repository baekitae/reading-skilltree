'use strict';
/* =========================================================
   빠른 기록: 화면 구석의 ＋ 기록 버튼 → 아래에서 올라오는 입력창
   ========================================================= */
const pageLoc=v=>{v=String(v||'').trim().replace(/쪽|p\.?/gi,'').trim().slice(0,12);return v?{type:'page',page:v}:undefined};
function lastBook(){let id='';try{id=localStorage.getItem('rst-lastbook')||''}catch(e){}
  const rs=S.books.filter(b=>b.status!=='done'&&b.status!=='want');
  if(S.books.some(b=>b.id===id))return id;
  const recent=S.notes.slice().sort((a,b)=>(b.date||'').localeCompare(a.date||'')).find(n=>rs.some(b=>b.id===n.bookId));
  return recent?recent.bookId:(rs[0]||S.books[0]||{}).id||''}
function rememberBook(id){try{localStorage.setItem('rst-lastbook',id)}catch(e){}}
let QK='insight';
function openQuick(){
  if(!S.books.length){toast('먼저 서재에 책을 한 권 꽂아 주세요.');$('#shelf').scrollIntoView({behavior:'smooth'});setTimeout(()=>$('#bTitle').focus(),400);return}
  const sel=lastBook();const groups=[['읽는 중',b=>b.status!=='done'&&b.status!=='want'],['읽을 책',b=>b.status==='want'],['다 읽은 책',b=>b.status==='done']];
  const opts=groups.map(([t,f])=>{const bs=S.books.filter(f);return bs.length?`<optgroup label="${t}">${bs.map(b=>`<option value="${esc(b.id)}"${b.id===sel?' selected':''}>${esc(b.title)}</option>`).join('')}</optgroup>`:''}).join('');
  $('#modal').classList.add('sheet');
  openModal(`<h2 class="h3" style="margin-bottom:4px">빠른 기록</h2>
    <div class="qrow"><select id="qBook" aria-label="읽은 책">${opts}</select><input id="qPage" inputmode="numeric" placeholder="쪽 (선택)" aria-label="쪽수 (선택)"></div>
    <div class="seg" role="group" aria-label="기록 종류" style="margin-top:10px"><button type="button" id="qkQ" aria-pressed="${QK==='quote'}">밑줄 그은 문장</button><button type="button" id="qkI" aria-pressed="${QK==='insight'}">나의 깨달음</button></div>
    <textarea id="qText" placeholder="${QK==='quote'?'책 속 문장을 옮겨 적어 보세요.':'떠오른 생각을 적어 보세요.'}" style="margin-top:10px"></textarea>
    <div class="mrow"><button class="btn ghost" data-mclose>닫기</button><button class="btn" id="qSave">기록하기</button></div>`);
  setTimeout(()=>$('#qText')&&$('#qText').focus(),50);
  const setK=k=>{QK=k;$('#qkQ').setAttribute('aria-pressed',k==='quote');$('#qkI').setAttribute('aria-pressed',k==='insight');$('#qText').placeholder=k==='quote'?'책 속 문장을 옮겨 적어 보세요.':'떠오른 생각을 적어 보세요.';$('#qText').focus()};
  $('#qkQ').onclick=()=>setK('quote');$('#qkI').onclick=()=>setK('insight');
  $('#qSave').onclick=async()=>{const t=$('#qText').value.trim();const bk=$('#qBook').value;if(!t){$('#qText').focus();return}
    const loc=pageLoc($('#qPage').value);closeModal();if(!(await askDup(t))){return}
    rememberBook(bk);await addNote({bookId:bk,kind:QK,text:t,loc});toast('기록했어요.')};
  $('#qText').onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();$('#qSave').click()}};
}
// 모달이 닫힐 때 시트 모양 해제
new MutationObserver(()=>{if($('#modal').hidden)$('#modal').classList.remove('sheet')}).observe($('#modal'),{attributes:true,attributeFilter:['hidden']});
$('#fab').onclick=openQuick;
// 오늘의 기록 칸이 보일 때는 버튼 숨기기
try{const io=new IntersectionObserver(es=>{$('#fab').classList.toggle('away',es[0].isIntersecting)},{threshold:0.3});io.observe($('.stage .card'))}catch(e){}
