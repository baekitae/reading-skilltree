'use strict';
/* =========================================================
   읽기: EPUB / PDF
   ========================================================= */
const R={type:null,bookId:null,fileRef:null,book:null,rendition:null,doc:null,num:1,sel:null};
const LIB={jszip:'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js',epub:'https://cdn.jsdelivr.net/npm/epubjs@0.3.93/dist/epub.min.js',pdf:'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',pdfw:'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'};
async function openFile(file,bookId,ref){
  const name=file.name||'';const isPdf=/\.pdf$/i.test(name)||file.type==='application/pdf';
  closeReader();$('#reader').hidden=false;$('#rView').innerHTML='<p class="hint" style="padding:20px">책을 여는 중… (처음 한 번은 조금 걸려요)</p>';$('#readerBand').scrollIntoView({behavior:'smooth'});
  try{const ab=await file.arrayBuffer();isPdf?await openPdf(ab,name,bookId):await openEpub(ab,name,bookId);
    if(!ref&&R.bookId){const bk=S.books.find(b=>b.id===R.bookId);if(bk&&!(bk.file&&bk.file.ref)){try{ref=await B.upload(file,name);if(ref){bk.file={kind:isPdf?'pdf':'epub',ref,name};render();await saveBook(bk);toast('책 파일을 저장했어요. 다음엔 ‘저장된 책 열기’로 이어 읽어요.')}}catch(e){}}}
    R.fileRef=ref||null;
  }catch(e){console.error(e);$('#rView').innerHTML='<p class="hint" style="padding:20px">이 파일을 열지 못했어요. 복제 방지(DRM)가 걸린 파일이면 열 수 없어요.</p>'}
}
async function bookFor(title,author,bookId,coverBlob){
  if(bookId)return bookId;const m=S.books.find(b=>norm(b.title)===norm(title));if(m)return m.id;
  const b={id:'b'+uid(),title:String(title||'제목 없는 책').slice(0,100),author:String(author||'').slice(0,60),cover:''};
  if(coverBlob){try{b.cover=await shrink(coverBlob)}catch(e){}}
  S.books.push(b);await saveBook(b);toast(`『${b.title}』을 서재에 꽂았어요.`);return b.id;
}
async function openEpub(ab,name,bookId){
  await loadScript(LIB.jszip);await loadScript(LIB.epub);
  const book=ePub(ab);R.book=book;R.type='epub';
  const md=await book.loaded.metadata.catch(()=>({}));let cover=null;
  try{const u=await book.coverUrl();if(u)cover=await (await fetch(u)).blob()}catch(e){}
  R.bookId=await bookFor(md.title||name.replace(/\.epub$/i,''),md.creator,bookId,cover);render();
  $('#rView').innerHTML='';
  const rd=book.renderTo($('#rView'),{width:'100%',height:'100%',flow:'paginated',spread:'none',allowScriptedContent:false});R.rendition=rd;
  rd.themes.default({'::selection':{background:'rgba(95,224,160,.45)'},'.rst-hl':{fill:'#ffd27a','fill-opacity':'.35'}});
  rd.on('relocated',loc=>{const d=loc&&loc.start&&loc.start.displayed;$('#rPos').textContent=d?`${d.page} / ${d.total}`:''});
  rd.on('selected',(cfi,contents)=>{let t='';try{t=contents.window.getSelection().toString()}catch(e){}if(t&&t.trim().length>1)showSel(t,{type:'epub',cfi});else book.getRange(cfi).then(r=>{const x=r&&r.toString();if(x&&x.trim().length>1)showSel(x,{type:'epub',cfi})}).catch(()=>{})});
  await rd.display();markEpub();
}
function markEpub(){if(!R.rendition)return;for(const n of S.notes)if(n.bookId===R.bookId&&n.loc&&n.loc.cfi){try{R.rendition.annotations.highlight(n.loc.cfi,{id:n.id},()=>openNote(n.id),'rst-hl')}catch(e){}}}
async function openPdf(ab,name,bookId){
  await loadScript(LIB.pdf);try{await loadScript(LIB.pdfw)}catch(e){}
  pdfjsLib.GlobalWorkerOptions.workerSrc=LIB.pdfw;
  const doc=await pdfjsLib.getDocument({data:new Uint8Array(ab),isEvalSupported:false}).promise;R.doc=doc;R.type='pdf';
  let title=name.replace(/\.pdf$/i,'');try{const m=await doc.getMetadata();if(m&&m.info&&m.info.Title&&m.info.Title.trim().length>1)title=m.info.Title.trim()}catch(e){}
  R.bookId=await bookFor(title,'',bookId,null);render();await pdfPage(1);
}
async function pdfPage(n){
  if(!R.doc)return;n=Math.max(1,Math.min(R.doc.numPages,n));R.num=n;const page=await R.doc.getPage(n);
  const base=page.getViewport({scale:1});const scale=Math.min(2,Math.max(0.5,($('#rView').clientWidth-32)/base.width));const vp=page.getViewport({scale});
  const wrap=document.createElement('div');wrap.className='pdfpage';wrap.style.width=vp.width+'px';wrap.style.height=vp.height+'px';
  const c=document.createElement('canvas');const dpr=window.devicePixelRatio||1;c.width=Math.floor(vp.width*dpr);c.height=Math.floor(vp.height*dpr);c.style.width=vp.width+'px';c.style.height=vp.height+'px';
  const tl=document.createElement('div');tl.className='textLayer';tl.style.setProperty('--scale-factor',scale);
  wrap.append(c,tl);$('#rView').innerHTML='';$('#rView').appendChild(wrap);$('#rView').scrollTop=0;
  await page.render({canvasContext:c.getContext('2d'),viewport:vp,transform:dpr!==1?[dpr,0,0,dpr,0,0]:null}).promise;
  try{const tc=await page.getTextContent();const task=pdfjsLib.renderTextLayer({textContentSource:tc,container:tl,viewport:vp,textDivs:[]});if(task&&task.promise)await task.promise}catch(e){console.error(e)}
  const cnt=S.notes.filter(x=>x.bookId===R.bookId&&x.loc&&x.loc.type==='pdf'&&+x.loc.page===n).length;
  $('#rPos').textContent=`${n} / ${R.doc.numPages}쪽${cnt?` · 기록 ${cnt}`:''}`;
}
function closeReader(){try{R.book&&R.book.destroy()}catch(e){}try{R.doc&&R.doc.destroy()}catch(e){}Object.assign(R,{type:null,book:null,rendition:null,doc:null,sel:null,fileRef:null});$('#selBar').hidden=true;$('#rView').innerHTML='';$('#reader').hidden=true}
function showSel(text,loc){R.sel={text:String(text).replace(/\s+/g,' ').trim().slice(0,1500),loc};$('#selText').textContent='“'+R.sel.text+'”';$('#selBar').hidden=false;$('#selMemo').hidden=true;$('#selMemo').value='';$('#selInsight').textContent='깨달음 메모'}
function hideSel(){R.sel=null;$('#selBar').hidden=true;try{window.getSelection().removeAllRanges()}catch(e){}try{R.rendition&&R.rendition.getContents().forEach(c=>c.window.getSelection().removeAllRanges())}catch(e){}}
async function saveSel(withMemo){
  if(!R.sel)return;if(!R.bookId){toast('위에서 어느 책인지 골라 주세요.');return}
  const {text,loc}=R.sel;if(!withMemo&&!(await askDup(text)))return;const L=loc.type==='pdf'?{type:'pdf',page:loc.page}:loc;
  if(withMemo){const m=$('#selMemo').value.trim();if(!m){$('#selMemo').focus();return}const n=await addNote({bookId:R.bookId,kind:'insight',text:m,src:text,loc:L});if(L.cfi)try{R.rendition.annotations.highlight(L.cfi,{id:n.id},()=>openNote(n.id),'rst-hl')}catch(e){}toast('깨달음을 저장했어요.')}
  else{const n=await addNote({bookId:R.bookId,kind:'quote',text,loc:L});if(L.cfi)try{R.rendition.annotations.highlight(L.cfi,{id:n.id},()=>openNote(n.id),'rst-hl')}catch(e){}toast('밑줄을 저장했어요.')}
  hideSel();if(R.type==='pdf')pdfPage(R.num);
}
async function gotoNote(id){
  const n=S.notes.find(x=>x.id===id);if(!n||!n.loc)return;$('#drawer').classList.remove('open');
  const want=n.loc.cfi?'epub':'pdf';
  if(R.bookId!==n.bookId||R.type!==want){const bk=S.books.find(b=>b.id===n.bookId);if(!(bk&&bk.file&&bk.file.ref)){toast('‘읽기’에서 이 책 파일을 다시 열어 주세요.');$('#readerBand').scrollIntoView({behavior:'smooth'});return}
    try{const blob=await B.fetchFile(bk.file.ref);await openFile(new File([blob],bk.file.name||('book.'+bk.file.kind),{type:blob.type}),bk.id,bk.file.ref)}catch(e){toast('저장된 파일을 열지 못했어요.');return}}
  $('#readerBand').scrollIntoView({behavior:'smooth'});
  if(n.loc.cfi&&R.rendition)R.rendition.display(n.loc.cfi);else if(n.loc.page&&R.doc)pdfPage(+n.loc.page);
}
let selT=null;
document.addEventListener('selectionchange',()=>{if(R.type!=='pdf')return;clearTimeout(selT);selT=setTimeout(()=>{const s=window.getSelection();if(!s||!s.rangeCount)return;const t=s.toString();if(t.trim().length>1&&$('#rView').contains(s.anchorNode))showSel(t,{type:'pdf',page:R.num})},450)});

