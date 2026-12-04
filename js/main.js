'use strict';
/* =========================================================
   이벤트
   ========================================================= */
$('#kQ').onclick=()=>setKind('quote');$('#kI').onclick=()=>setKind('insight');
$('#save').onclick=async()=>{const t=$('#fText').value.trim();const bk=$('#fBook').value;
  if(!bk){toast('먼저 서재에 책을 꽂아 주세요.');$('#bTitle').focus();return}if(!t){$('#fText').focus();return}
  if(!(await askDup(t)))return;const loc=pageLoc($('#fPage').value);$('#fText').value='';$('#fPage').value='';rememberBook(bk);await addNote({bookId:bk,kind:UI.kind,text:t,loc});toast('기록했어요. ‘가지 잇기’로 숲에 끼워 넣어 보세요.')};
$('#openPaste').onclick=()=>openPaste();
$('#pagePhoto').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)pagePhoto(f)};
$('#bPhoto').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)bookPhoto(f)};
$('#bSearch').onclick=()=>coverSearch();
$('#bForm').onsubmit=async e=>{e.preventDefault();const title=$('#bTitle').value.trim();if(!title)return;let cover=UI.pendingCover||'';
  const f=$('#bCover').files[0];if(f){try{cover=await shrink(f)}catch(err){toast('표지 이미지를 읽지 못했어요.')}}
  const b={id:'b'+uid(),title:title.slice(0,100),author:$('#bAuthor').value.trim().slice(0,60),cover};S.books.push(b);e.target.reset();UI.pendingCover='';$('#coverResults').innerHTML='';render();$('#fBook').value=b.id;await saveBook(b);toast(`『${b.title}』을 서재에 꽂았어요.`)};
$('#grow').onclick=()=>grow(false);
$('#regrow').onclick=()=>{if(isDemo()){toast('예시 숲이에요.');return}openModal(`<h2 class="h3">처음부터 다시 묶을까요?</h2><p>지금까지 만든 숲과 가지, 직접 바꾼 이름과 위치가 모두 새로 정리돼요. 기록 자체는 지워지지 않아요.</p><div class="mrow"><button class="btn ghost" data-mclose>취소</button><button class="btn" id="regrowOk">다시 묶기</button></div>`);$('#regrowOk').onclick=()=>{closeModal();grow(true)}};
$('#sForm').onsubmit=e=>{e.preventDefault();search($('#sText').value)};
$('#readFile').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)openFile(f,null,null)};
$('#readStored').onchange=async e=>{const bk=S.books.find(b=>b.id===e.target.value);e.target.value='';if(!bk)return;try{const blob=await B.fetchFile(bk.file.ref);openFile(new File([blob],bk.file.name||('book.'+bk.file.kind),{type:blob.type}),bk.id,bk.file.ref)}catch(err){toast('저장된 파일을 열지 못했어요.')}};
$('#rBook').onchange=async e=>{R.bookId=e.target.value||null;const bk=S.books.find(b=>b.id===R.bookId);if(bk&&R.fileRef&&!bk.file){bk.file={kind:R.type,ref:R.fileRef};await saveBook(bk)}render()};
$('#rPrev').onclick=()=>{R.rendition?R.rendition.prev():pdfPage(R.num-1)};$('#rNext').onclick=()=>{R.rendition?R.rendition.next():pdfPage(R.num+1)};
$('#rClose').onclick=closeReader;
$('#selQuote').onclick=()=>saveSel(false);
$('#selInsight').onclick=()=>{if($('#selMemo').hidden){$('#selMemo').hidden=false;$('#selMemo').focus();$('#selInsight').textContent='메모 저장'}else saveSel(true)};
$('#selCancel').onclick=hideSel;
$('#modal').addEventListener('click',e=>{if(e.target.id==='modal'||e.target.closest('[data-mclose]'))closeModal()});

document.addEventListener('click',async e=>{
  const t=e.target.closest('[data-open],[data-close],[data-del],[data-book],[data-topic],[data-clear],[data-view],[data-forest],[data-rename],[data-rename-save],[data-split],[data-nosplit],[data-edit],[data-goto],[data-cover]');if(!t)return;const d=t.dataset;
  if(d.open)openNote(d.open);
  else if('close' in d)$('#drawer').classList.remove('open');
  else if(d.del)deleteNote(d.del);
  else if(d.book)openBook(d.book);
  else if(d.topic){$('#sText').value=d.topic;search(d.topic)}
  else if('clear' in d){UI.highlight=null;drawTree();t.remove()}
  else if(d.view){UI.view=d.view;render()}
  else if(d.forest){UI.view=d.forest;render()}
  else if(d.renameSave){doRename(d.renameSave,$('#renameIn').value)}
  else if(d.rename){UI.renaming=d.rename;render()}
  else if(d.split)applySplit(d.split);
  else if(d.nosplit){ensureTree().suggestions=S.tree.suggestions.filter(x=>x.id!==d.nosplit);render();await saveTree()}
  else if(d.edit)saveEdit(d.edit);
  else if(d.goto)gotoNote(d.goto);
  else if(d.cover){const xs=JSON.parse($('#coverResults').dataset.items||'[]');const x=xs[+d.cover];if(x){$('#bTitle').value=x.title||'';$('#bAuthor').value=(x.authors||[]).join(', ');if(imgOK(x.thumbnail))UI.pendingCover=x.thumbnail;$('#coverResults').querySelectorAll('button').forEach(b=>b.style.opacity=b===t?1:.35);toast('골랐어요. 책 꽂기를 눌러 주세요.')}}
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){$('#drawer').classList.remove('open');if(!$('#modal').hidden)closeModal()}
  const g=e.target.closest&&e.target.closest('.node,.island');if(g&&(e.key==='Enter'||e.key===' ')){e.preventDefault();g.dataset.id?openNote(g.dataset.id):(UI.view=g.dataset.forest,render())}
  if(R.type&&!e.target.closest('input,textarea,select')&&$('#reader').contains(document.activeElement)){if(e.key==='ArrowLeft')$('#rPrev').click();if(e.key==='ArrowRight')$('#rNext').click()}});

/* 노드 끌어서 다른 가지로 옮기기 */
let drag=null;const svg=$('#tree');
svg.addEventListener('pointerdown',e=>{const g=e.target.closest('.node');if(!g)return;drag={g,id:g.dataset.id,x0:e.clientX,y0:e.clientY,moved:false,base:g.getAttribute('transform'),pid:e.pointerId}});
svg.addEventListener('pointermove',e=>{if(!drag||UI.view==='fresh'||UI.view==='map'||isDemo())return;const z=UI.zoom||1;const dx=(e.clientX-drag.x0)/z,dy=(e.clientY-drag.y0)/z;if(!drag.moved&&Math.hypot(dx,dy)<8)return;
  if(!drag.moved){drag.moved=true;try{svg.setPointerCapture(drag.pid)}catch(err){}drag.g.classList.add('dragging');svg.appendChild(drag.g)}drag.g.setAttribute('transform',`${drag.base} translate(${dx},${dy})`)});
svg.addEventListener('pointerup',e=>{if(!drag)return;const d=drag;drag=null;if(!d.moved){openNote(d.id);return}
  const x=(e.clientX-svg.getBoundingClientRect().left)/(UI.zoom||1);const bd=(LAY&&LAY.bounds||[]).find(b=>x>=b.x0&&x<b.x1&&!b.col);const bid=bd&&bd.id;const P=model(S).place[d.id];
  if(bid&&P&&bid!==P.b){moveNote(d.id,LAY.forestId,bid);toast('다른 가지로 옮겼어요.')}else drawTree()});
svg.addEventListener('pointercancel',()=>{if(drag&&drag.moved)drawTree();drag=null});
const ro=new ResizeObserver(()=>{clearTimeout(ro.t);ro.t=setTimeout(drawTree,80)});ro.observe($('#treeWrap'));

/* PWA · 공유받기 (배포판) */
try{if('serviceWorker' in navigator&&location.protocol==='https:'&&CFG.supabaseUrl)navigator.serviceWorker.register('sw.js').catch(()=>{})}catch(e){}

/* 시작 */
let handled=false;
setKind('insight');render();
B.init(d=>{S={books:d.books||[],notes:d.notes||[],tree:d.tree||null};if(S.tree&&!S.tree.forests&&Array.isArray(S.tree.branches)){S.tree={forests:[{id:'f'+uid(),name:'내 숲',branches:S.tree.branches}],links:S.tree.links||[],updated:S.tree.updated};}if(S.tree)ensureTree();render();if(curTab==='group')renderGroups();
  if(!handled){handled=true;try{const q=new URLSearchParams(location.search);const text=[q.get('text'),q.get('url')&&!/^https?:/.test(q.get('url'))?q.get('url'):''].filter(Boolean).join('\n');if(text){openPaste(text,q.get('title')||'');history.replaceState(null,'',location.pathname)}}catch(e){}}}).catch(e=>{console.error(e);toast('저장소를 여는 중 문제가 생겼어요.')});

/* ---------- 트리 탐색: 접기·찾기·기간·확대·끌어서 이동 ---------- */
document.addEventListener('click',e=>{const h=e.target.closest('[data-bcol]');if(!h)return;const id=h.dataset.bcol;const c=UI.collapsed||(UI.collapsed=new Set());c.has(id)?c.delete(id):c.add(id);drawTree()});
document.addEventListener('keydown',e=>{const h=e.target.closest&&e.target.closest('[data-bcol]');if(h&&(e.key==='Enter'||e.key===' ')){e.preventDefault();h.dispatchEvent(new MouseEvent('click',{bubbles:true}))}});
$('#treeQ').oninput=e=>{UI.treeQ=e.target.value;clearTimeout(e.target.t);e.target.t=setTimeout(()=>{const q=UI.treeQ.trim();if(q&&UI.view!=='map'){const M=model(view());const hs=hiSet(view(),M);if(hs&&hs.size&&![...hs].some(id=>M.place[id]&&M.place[id].f===UI.view)){UI.view='map'}}drawTree()},200)};
$('#treePeriod').onchange=e=>{UI.period=+e.target.value||0;drawTree()};
function setZoom(z){UI.zoom=Math.min(2,Math.max(0.4,Math.round(z*10)/10));$('#zReset').textContent=Math.round(UI.zoom*100)+'%';drawTree()}
$('#zIn').onclick=()=>setZoom((UI.zoom||1)+0.2);$('#zOut').onclick=()=>setZoom((UI.zoom||1)-0.2);$('#zReset').onclick=()=>setZoom(1);
$('#treeWrap').addEventListener('wheel',e=>{if(!e.ctrlKey)return;e.preventDefault();setZoom((UI.zoom||1)*(e.deltaY<0?1.1:0.9))},{passive:false});
let pan=null;
svg.addEventListener('pointerdown',e=>{if(e.target.closest('.node,.island,.bhead'))return;pan={x:e.clientX,y:e.clientY,sl:$('#treeWrap').scrollLeft,moved:false,pid:e.pointerId}});
svg.addEventListener('pointermove',e=>{if(!pan)return;const dx=e.clientX-pan.x,dy=e.clientY-pan.y;if(!pan.moved&&Math.hypot(dx,dy)<6)return;if(!pan.moved){pan.moved=true;$('#treeWrap').classList.add('panning');try{svg.setPointerCapture(pan.pid)}catch(err){}}$('#treeWrap').scrollLeft=pan.sl-dx;if(e.pointerType==='mouse')window.scrollBy(0,-(e.movementY||0))});
const endPan=()=>{if(pan){$('#treeWrap').classList.remove('panning');pan=null}};svg.addEventListener('pointerup',endPan);svg.addEventListener('pointercancel',endPan);
