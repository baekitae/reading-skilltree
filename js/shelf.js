'use strict';
/* =========================================================
   서재: 읽는 중 / 다 읽은 책장(연도별 책등) / 다 읽음 처리
   ========================================================= */
const SPINE_FOREST=['#2f8f63','#b9533a','#3b5fa8','#a8812a','#7a4a9a','#2f7f8f','#8a3b5e','#5f7a2a'];
const isDone=b=>b.status==='done',isWant=b=>b.status==='want',isReading=b=>!isDone(b)&&!isWant(b);
function doneYear(b,V){if(b.doneDate)return b.doneDate.slice(0,4);const ds=V.notes.filter(n=>n.bookId===b.id).map(n=>n.date||'').sort();return (ds.pop()||'').slice(0,4)||'연도 미상'}
function bookForestColor(b,V,M){const cnt={};V.notes.filter(n=>n.bookId===b.id).forEach(n=>{const p=M.place[n.id];if(p)cnt[p.f]=(cnt[p.f]||0)+1});
  const top=Object.entries(cnt).sort((a,c)=>c[1]-a[1])[0];if(!top)return '#4b5a52';const i=M.forests.findIndex(f=>f.id===top[0]);return {c:SPINE_FOREST[i%SPINE_FOREST.length],f:M.forests[i]}}

function renderReading(V){
  const rs=V.books.filter(isReading);
  $('#shelfGrid').innerHTML=rs.length?rs.map((b,i)=>{const n=V.notes.filter(x=>x.bookId===b.id).length;return `<div class="rbook"><button class="book" data-book="${esc(b.id)}" aria-pressed="${UI.filterBook===b.id}">${coverHTML(b,i)}<div class="t">${esc(b.title)}</div><div class="a">${esc(b.author||'')} · 기록 ${n}</div></button>
    <div class="racts"><button class="btn ghost" data-bwrite="${esc(b.id)}">기록하기</button>${b.file&&b.file.ref?`<button class="btn ghost" data-bread="${esc(b.id)}">이어 읽기</button>`:''}<button class="btn" data-bdone="${esc(b.id)}">다 읽음</button></div></div>`}).join(''):'<p class="empty">지금 읽는 책이 없어요. 위에서 책을 꽂거나 읽을 책에서 골라 보세요.</p>';
}
function renderDone(V){
  const M=model(V);const ds=V.books.filter(isDone);const el=$('#doneWrap');
  if(!ds.length){el.innerHTML='<h3 class="shelfh">다 읽은 책장</h3><p class="empty">다 읽은 책은 여기 책등으로 꽂혀요. 읽는 중인 책의 ‘다 읽음’을 눌러 보세요.</p>';return}
  const years={};ds.forEach(b=>{(years[doneYear(b,V)]=years[doneYear(b,V)]||[]).push(b)});
  const keys=Object.keys(years).sort((a,b)=>b.localeCompare(a));
  el.innerHTML=`<div class="head-row"><h3 class="shelfh">다 읽은 책장 <small>${ds.length}권</small></h3>${ds.length?`<button class="btn ghost" data-shelfcard="${esc(keys[0])}">${esc(keys[0])}년 책장 공유 카드</button>`:''}</div>`+
    keys.map(y=>{const bs=years[y].sort((a,c)=>(a.doneDate||'').localeCompare(c.doneDate||''));
      return `<div class="year"><div class="yhead"><b>${esc(y)}${/\d/.test(y)?'년':''}</b> · ${bs.length}권</div><div class="shelfrow">${bs.map((b,i)=>{const n=V.notes.filter(x=>x.bookId===b.id).length;const fc=bookForestColor(b,V,M);const col=typeof fc==='string'?fc:fc.c;
        const w=26+Math.min(34,n*3),h=150+((b.title.length*7+i*13)%40);
        return `<button class="spine" data-book="${esc(b.id)}" style="width:${w}px;height:${h}px;background:linear-gradient(90deg,${col},${col}dd 70%,#0003)" title="${esc(b.title)} · 기록 ${n}개${b.doneDate?' · '+esc(b.doneDate)+' 완독':''}${fc.f?' · '+esc(fc.f.name)+' 숲':''}"><span>${esc(short(b.title,14))}</span></button>`}).join('')}</div></div>`}).join('')+
    `<p class="hint">책등이 두꺼울수록 기록이 많은 책이고, 색은 그 책 기록이 가장 많이 들어간 숲이에요.</p>`;
}
function renderShelf(){const V=view();renderReading(V);renderDone(V)}

/* ---------- 다 읽음 ---------- */
function markDone(id){
  const b=S.books.find(x=>x.id===id);if(!b){toast('예시 책은 바꿀 수 없어요.');return}
  openModal(`<div class="cheer"><b>완독을 축하해요</b><p>『${esc(b.title)}』</p></div>
    <label for="dnDate">다 읽은 날</label><input id="dnDate" type="date" value="${today()}">
    <label for="dnLine">이 책을 한 문장으로 남긴다면?</label><textarea id="dnLine" placeholder="책을 덮는 지금 남는 한 문장 (비워 둬도 돼요)"></textarea>
    <p class="hint">적은 문장은 이 책의 마지막 깨달음으로 저장되고, ‘가지 잇기’ 때 트리에 들어가요.</p>
    <div class="mrow"><button class="btn ghost" data-mclose>취소</button><button class="btn" id="dnOk">책장에 꽂기</button></div>`);
  $('#dnOk').onclick=async()=>{const d=$('#dnDate').value||today();const line=$('#dnLine').value.trim();closeModal();
    b.status='done';b.doneDate=d;render();await saveBook(b);
    if(line)await addNote({bookId:b.id,kind:'insight',text:line,summary:true,date:d});
    toast(`『${short(b.title,14)}』을 다 읽은 책장에 꽂았어요.`);$('#doneWrap').scrollIntoView({behavior:'smooth',block:'center'})};
}

/* ---------- 올해 책장 공유 카드 ---------- */
async function shelfCard(year){
  try{await Promise.all([document.fonts.load('700 40px "Gowun Batang"'),document.fonts.load('400 30px "IBM Plex Sans KR"')])}catch(e){}
  const V=view(),M=model(V);const bs=V.books.filter(b=>isDone(b)&&doneYear(b,V)===year).sort((a,c)=>(a.doneDate||'').localeCompare(c.doneDate||''));
  const c=document.createElement('canvas');c.width=1080;c.height=1350;const x=c.getContext('2d');const SER='"Gowun Batang", serif',SAN='"IBM Plex Sans KR", sans-serif';
  const g=x.createLinearGradient(0,0,0,1350);g.addColorStop(0,'#0f2c20');g.addColorStop(1,'#0b1a13');x.fillStyle=g;x.fillRect(0,0,1080,1350);
  x.fillStyle='#5fe0a0';x.font=`700 30px ${SAN}`;x.fillText('올해 읽은 책장',90,150);
  x.fillStyle='#fff';x.font=`700 84px ${SER}`;x.fillText(`${year}년 ${bs.length}권`,90,255);
  const notes=V.notes.filter(n=>bs.some(b=>b.id===n.bookId)).length;x.fillStyle='#93ab9d';x.font=`400 32px ${SAN}`;x.fillText(`이 책들에서 남긴 기록 ${notes}개`,90,310);
  // 책장 선반에 책등 꽂기
  const shelfW=900,left=90;let row=0,xx=left;const rowsY=[700,1030];const maxRows=2;let shown=0;
  const wood=y=>{x.fillStyle='#6b4a2b';x.fillRect(left-20,y,shelfW+40,22);x.fillStyle='#00000040';x.fillRect(left-20,y+22,shelfW+40,8)};
  rowsY.forEach(wood);
  for(const b of bs){const n=V.notes.filter(z=>z.bookId===b.id).length;const w=34+Math.min(40,n*4);const h=230+((b.title.length*7+shown*13)%60);
    if(xx+w>left+shelfW){row++;xx=left;if(row>=maxRows)break}
    const fc=bookForestColor(b,V,M);const col=typeof fc==='string'?fc:fc.c;const y0=rowsY[row]-h;
    const sg=x.createLinearGradient(xx,0,xx+w,0);sg.addColorStop(0,col);sg.addColorStop(.7,col);sg.addColorStop(1,'#00000055');x.fillStyle=sg;x.fillRect(xx,y0,w,h);
    x.fillStyle='#ffffff30';x.fillRect(xx,y0+18,w,3);x.fillRect(xx,y0+h-24,w,3);
    x.save();x.translate(xx+w/2+8,y0+30);x.rotate(Math.PI/2);x.fillStyle='#fff';x.font=`700 ${Math.min(24,w-10)}px ${SER}`;x.fillText(short(b.title,Math.floor((h-60)/24)),0,0);x.restore();
    xx+=w+6;shown++}
  if(shown<bs.length){x.fillStyle='#93ab9d';x.font=`400 28px ${SAN}`;x.fillText(`외 ${bs.length-shown}권`,90,1110)}
  x.fillStyle='#5fe0a0';x.font=`700 30px ${SER}`;x.fillText('독서 스킬트리',90,1290);x.fillStyle='#6f8a7b';x.font=`400 26px ${SAN}`;x.textAlign='right';x.fillText(today(),990,1290);x.textAlign='left';
  c.toBlob(blob=>{const url=URL.createObjectURL(blob);CARD={blob,name:`스킬트리-책장-${year}.png`};
    openModal(`<h2 class="h3">공유 카드</h2><img class="cardimg" src="${url}" alt="${esc(year)}년 책장 카드 미리보기"><div class="mrow"><button class="btn ghost" data-mclose>닫기</button><button class="btn" id="cardSave">이미지 저장</button></div>`);
    $('#cardSave').onclick=saveCard},'image/png');
}

document.addEventListener('click',e=>{const t=e.target.closest('[data-bdone],[data-bwrite],[data-bread],[data-shelfcard]');if(!t)return;const d=t.dataset;
  if(d.bdone){$('#drawer').classList.remove('open');markDone(d.bdone)}
  else if(d.bwrite){$('#fBook').value=d.bwrite;setKind('insight');$('.stage').scrollIntoView({behavior:'smooth'});setTimeout(()=>$('#fText').focus(),400)}
  else if(d.bread){const bk=S.books.find(b=>b.id===d.bread);if(bk&&bk.file){B.fetchFile(bk.file.ref).then(blob=>openFile(new File([blob],bk.file.name||('book.'+bk.file.kind),{type:blob.type}),bk.id,bk.file.ref)).catch(()=>toast('저장된 파일을 열지 못했어요.'))}}
  else if(d.shelfcard)shelfCard(d.shelfcard)});
