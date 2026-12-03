'use strict';
/* =========================================================
   트리 모델
   ========================================================= */
function ensureTree(){if(!S.tree)S.tree={forests:[],links:[],suggestions:[]};S.tree.forests=S.tree.forests||[];S.tree.links=S.tree.links||[];S.tree.suggestions=S.tree.suggestions||[];S.tree.rejected=S.tree.rejected||[];
  for(const f of S.tree.forests){f.id=f.id||'f'+uid();f.branches=f.branches||[];for(const b of f.branches){b.id=b.id||'r'+uid();b.nodes=b.nodes||[]}}return S.tree}
function model(V){
  const ids=new Set(V.notes.map(n=>n.id));const place={};const forests=[];
  for(const f of (V.tree&&V.tree.forests)||[]){const brs=[];for(const b of f.branches||[]){const nodes=(b.nodes||[]).filter(n=>ids.has(n.id)&&!place[n.id]);nodes.forEach(n=>place[n.id]={f:f.id,b:b.id,node:n,fname:f.name,bname:b.name});if(nodes.length)brs.push({...b,nodes})}if(brs.length)forests.push({...f,branches:brs})}
  const fresh=V.notes.filter(n=>!place[n.id]);
  const seen=new Set();const links=[];
  const rej=new Set((V.tree&&V.tree.rejected)||[]);
  for(const l of (V.tree&&V.tree.links)||[]){if(!ids.has(l.from)||!ids.has(l.to)||l.from===l.to)continue;const k=[l.from,l.to].sort().join('|');if(seen.has(k)||rej.has(k))continue;seen.add(k);
    const a=place[l.from],c=place[l.to];const cross=a&&c&&a.f!==c.f;links.push({from:l.from,to:l.to,type:cross?'융합':(l.type==='융합'?'연결':l.type||'연결'),why:l.why||'',ok:!!l.ok})}
  return {forests,fresh,links,place};
}
const bookOf=(V,id)=>V.books.find(b=>b.id===id)||{title:'책 미지정',author:''};
const imgOK=s=>typeof s==='string'&&(s.startsWith('data:image/')||s.startsWith('https://')||s.startsWith('/_blob/'));
function coverHTML(b,i){return `<div class="cover" style="background:linear-gradient(160deg,${SPINE[Math.abs(i)%SPINE.length]},#0b1a13)">${esc(b.title)}${imgOK(b.cover)?`<img src="${esc(b.cover)}" alt="" loading="lazy">`:''}</div>`}

/* =========================================================
   그리기: 전체 지도 / 숲 / 연결 전
   ========================================================= */
/* ---------- 테마별 트리 색 ---------- */
function PAL(){
  if(typeof isDark==='function'&&!isDark())return {dark:false,stroke:'#2a3a32',fill:t=>['#cfe3d2','#cfe3d2','#e3e6b8','#f0c9b3','#f3d98f'][t],ring:()=>'#2a3a32',glyph:()=>'#2a3a32',badge:()=>'#1d2a24',badgeTxt:'#fbf8f1',
    label:'#1d2a24',labelFont:'Nanum Pen Script, cursive',labelSize:19,head:'#1d2a24',sub:'#6b665a',lane:'#2a3a32',laneOp:[.03,.05],same:'#2a3a32',sameOp:.8,sameW:2.2,cross:'#2a3a32',tension:'#b5552f',fuse:'#b5552f',dot:'#2a3a32',fuseDot:'#b5552f',
    isl:['#fbf8f1','#efe6d3'],islName:'#1d2a24',islStroke:()=>'#2a3a32',islText:t=>'#1d2a24',brs:'#6b665a',labelBg:'#fbf8f1',fresh:'#b5552f',empty:'#6b665a',glow:false};
  return {dark:true,stroke:null,fill:()=>'#0f2c20',ring:t=>TIER[t],glyph:t=>TIER[t],badge:t=>TIER[t],badgeTxt:'#0b1a13',
    label:'#e5f1e9',labelFont:'IBM Plex Sans KR, sans-serif',labelSize:13,head:'#e5f1e9',sub:'#7f9c8c',lane:'#ffffff',laneOp:[.025,.045],same:'#5fe0a0',sameOp:.75,sameW:3,cross:'#c3ec6a',tension:'#ff8a5c',fuse:GOLD,dot:'#c9ffe6',fuseDot:'#ffe3a3',
    isl:['#1f5a40','#0f2c20'],islName:'#fff',islStroke:t=>TIER[t],islText:t=>TIER[t],brs:'#93ab9d',labelBg:'#0c2219',fresh:'#ff8a5c',empty:'#a9c4b5',glow:true};
}
const reducedMotion=()=>window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
/* 지난번 그린 것과 비교해 새로 생긴 연결·노드만 자라나게 */
let DRAWN=null;
function diffDrawn(view,linkKeys,nodeIds){const prev=DRAWN&&DRAWN.view===view?DRAWN:null;DRAWN={view,links:new Set(linkKeys),nodes:new Set(nodeIds)};
  if(!prev||reducedMotion())return {links:new Set(),nodes:new Set()};return {links:new Set(linkKeys.filter(k=>!prev.links.has(k))),nodes:new Set(nodeIds.filter(k=>!prev.nodes.has(k)))}}
let sigN=0;
function signal(d,color,r,slow){if(reducedMotion()||sigN>=40)return '';sigN++;const dur=(slow?4.2:3)+((sigN*37)%17)/10;const b=((sigN*53)%30)/10;
  return `<circle r="${r}" fill="${color}" aria-hidden="true" opacity="0"><animateMotion dur="${dur}s" begin="${b}s" repeatCount="indefinite" path="${d}"/><animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.15;.8;1" dur="${dur}s" begin="${b}s" repeatCount="indefinite"/></circle>`}

function drawTree(){
  const V=view(),M=model(V),svg=$('#tree');const W0=Math.max(320,$('#treeWrap').clientWidth);const P=PAL();sigN=0;
  const valid=UI.view==='map'||(UI.view==='fresh'&&M.fresh.length)||M.forests.some(f=>f.id===UI.view);if(!valid)UI.view='map';
  const hi=hiSet(V,M);
  LAY=null;
  if(!M.forests.length&&!M.fresh.length){svg.setAttribute('width',W0);svg.setAttribute('height',440);svg.removeAttribute('viewBox');svg.innerHTML=`<text x="32" y="80" fill="${P.empty}" font-size="15">아직 기록이 없어요. 첫 문장을 남겨 보세요.</text>`;return}
  if(UI.view==='map')return drawMap(svg,M,V,W0,hi,P);
  if(UI.view==='fresh')return drawFresh(svg,M,V,W0,hi,P);
  drawForest(svg,M,V,W0,hi,M.forests.find(f=>f.id===UI.view),P);
}
function setSize(svg,W,H){const z=UI.zoom||1;svg.setAttribute('width',Math.round(W*z));svg.setAttribute('height',Math.round(H*z));svg.setAttribute('viewBox',`0 0 ${W} ${H}`)}
/* 강조할 기록: 검색 결과·책 필터·트리 찾기·기간을 모두 겹쳐서 */
function hiSet(V,M){
  let set=UI.highlight?new Set(UI.highlight):(UI.filterBook?new Set(V.notes.filter(n=>n.bookId===UI.filterBook).map(n=>n.id)):null);
  const and=xs=>{const s2=new Set(xs);set=set?new Set([...set].filter(x=>s2.has(x))):s2};
  const q=(UI.treeQ||'').trim().toLowerCase();
  if(q)and(V.notes.filter(n=>{const p=M.place[n.id];return (n.text+' '+(n.title||'')+' '+(n.src||'')+' '+(p?p.node.title+' '+p.bname+' '+p.fname:'')+' '+bookOf(V,n.bookId).title).toLowerCase().includes(q)}).map(n=>n.id));
  if(UI.period){const lim=new Date(Date.now()-UI.period*864e5);const ls=lim.getFullYear()+'-'+String(lim.getMonth()+1).padStart(2,'0')+'-'+String(lim.getDate()).padStart(2,'0');and(V.notes.filter(n=>(n.date||'')>=ls).map(n=>n.id))}
  return set;
}
function drawMap(svg,M,V,W,hi,P){
  const isl=M.forests.map(f=>{const nodes=f.branches.flatMap(b=>b.nodes);return {id:f.id,name:f.name,count:nodes.length,max:Math.max(...nodes.map(n=>n.tier)),brs:f.branches.map(b=>b.name),ids:new Set(nodes.map(n=>n.id))}});
  if(M.fresh.length)isl.push({id:'fresh',name:'연결 전',count:M.fresh.length,max:1,brs:['가지 잇기를 기다리는 기록'],ids:new Set(M.fresh.map(n=>n.id)),fresh:true});
  const cols=Math.max(1,Math.min(isl.length,Math.floor(W/250)));const cw=W/cols,ch=290;const rows=Math.ceil(isl.length/cols);
  isl.forEach((s,i)=>{const r=Math.floor(i/cols),c=i%cols;const inRow=Math.min(cols,isl.length-r*cols);const off=(W-inRow*cw)/2;s.x=off+cw*(c+.5);s.y=ch*r+150;s.r=52+Math.min(36,s.count*3)});
  const H=Math.max(440,rows*ch+40);setSize(svg,W,H);
  let g=`<defs><radialGradient id="ig" cx="40%" cy="35%"><stop offset="0" stop-color="${P.isl[0]}"/><stop offset="1" stop-color="${P.isl[1]}"/></radialGradient></defs>`;
  const pair={};for(const l of M.links)if(l.type==='융합'){const a=M.place[l.from].f,c=M.place[l.to].f;const k=[a,c].sort().join('|');pair[k]=(pair[k]||0)+1}
  const nd=diffDrawn('map',Object.keys(pair),isl.map(s=>s.id));
  let lab='';let pi=0;
  for(const k in pair){const [a,c]=k.split('|');const A=isl.find(s=>s.id===a),C=isl.find(s=>s.id===c);if(!A||!C)continue;
    const dx=C.x-A.x,dy=C.y-A.y,dist=Math.hypot(dx,dy)||1;const sign=Math.abs(dy)<1?-Math.sign(dx||1):(pi++%2?1:-1);const kk=(Math.abs(dy)<1?50+dist*0.3:40+dist*0.16)*sign;
    const qx=(A.x+C.x)/2-dy/dist*kk,qy=(A.y+C.y)/2+dx/dist*kk;const mx=(A.x+2*qx+C.x)/4,my=(A.y+2*qy+C.y)/4;const d=`M${A.x},${A.y} Q${qx},${qy} ${C.x},${C.y}`;
    g+=`<path class="${nd.links.has(k)?'fade-in':''}" d="${d}" fill="none" stroke="${P.fuse}" stroke-width="${Math.min(8,2+pair[k])}" stroke-dasharray="2 8" stroke-linecap="round" opacity=".8"/>`+signal(d,P.fuseDot,4,true);
    lab+=`<g transform="translate(${mx},${my})"><rect x="-34" y="-13" width="68" height="26" rx="13" fill="${P.labelBg}" stroke="${P.fuse}"/><text y="5" text-anchor="middle" fill="${P.fuse}" font-size="12" font-weight="700">융합 ${pair[k]}</text></g>`}
  for(const s of isl){const t=Math.min(4,s.max);const col=s.fresh?P.fresh:P.islStroke(t);const tc=s.fresh?P.fresh:P.islText(t);const dim=hi&&![...s.ids].some(id=>hi.has(id));
    g+=`<g class="island${dim?' dim':''}" data-forest="${esc(s.id)}" tabindex="0" role="button" aria-label="${esc(s.name)} 숲 열기" transform="translate(${s.x},${s.y})"><g class="${nd.nodes.has(s.id)?'pop-in':''}">
      <circle r="${s.r+14}" fill="${P.dark?col:P.fill(t)}" opacity="${P.dark?.07:.55}"/><circle class="isl" r="${s.r}" fill="url(#ig)" stroke="${col}" stroke-width="2.5" ${s.fresh?'stroke-dasharray="6 6"':''}/>
      <text y="-4" text-anchor="middle" fill="${P.islName}" font-family="Gowun Batang,serif" font-weight="700" font-size="18">${esc(short(s.name,8))}</text>
      <text y="18" text-anchor="middle" fill="${tc}" font-size="12.5" font-weight="700">${s.count}개${s.fresh?'':' · 최고 Lv'+s.max}</text>
      ${s.brs.slice(0,3).map((b,j)=>`<text y="${s.r+24+j*17}" text-anchor="middle" fill="${P.brs}" font-size="12.5">${esc(short(b,13))}</text>`).join('')}${s.brs.length>3?`<text y="${s.r+24+3*17}" text-anchor="middle" fill="${P.brs}" font-size="12">외 ${s.brs.length-3}개 가지</text>`:''}</g></g>`}
  svg.innerHTML=g+lab;
}
function nodeSVG(V,M,id,x,y,tier,title,dim,P,isNew){
  const n=V.notes.find(z=>z.id===id);const t=Math.min(4,Math.max(1,tier));const ring=P.ring(t),gl=P.glyph(t);
  const fz=M.links.filter(l=>l.type==='융합'&&(l.from===id||l.to===id)).map(l=>M.place[l.from===id?l.to:l.from].fname);
  return `<g class="node${dim?' dim':''}" data-id="${esc(id)}" tabindex="0" role="button" aria-label="${esc(title)} 레벨 ${tier}" transform="translate(${x},${y})"><g class="${isNew?'pop-in':''}">
    ${fz.length?`<circle class="${P.glow?'breathe':''}" r="31" fill="none" stroke="${P.fuse}" stroke-width="2" stroke-dasharray="3 4"/>`:P.dark?`<circle r="30" fill="${ring}" opacity=".12"/>`:''}
    ${isNew&&!reducedMotion()?`<circle r="23" fill="none" stroke="${ring}" stroke-width="2" opacity="0"><animate attributeName="r" values="23;48" dur=".9s" begin=".95s" fill="freeze"/><animate attributeName="opacity" values=".9;0" dur=".9s" begin=".95s" fill="freeze"/></circle>`:''}
    <circle class="ring" r="23" fill="${P.fill(t)}" stroke="${ring}" stroke-width="${P.dark?2.5:2}"/>
    <text y="7" text-anchor="middle" fill="${gl}" font-family="Gowun Batang,serif" font-size="${n&&n.kind==='quote'?26:n&&n.kind==='essay'?22:18}" font-weight="700">${n&&n.kind==='quote'?'“':n&&n.kind==='essay'?'¶':'✦'}</text>
    <circle cx="17" cy="-17" r="9" fill="${P.badge(t)}"/><text x="17" y="-13" text-anchor="middle" font-size="11" font-weight="700" fill="${P.badgeTxt}">${tier}</text>
    <text y="${P.dark?46:47}" text-anchor="middle" fill="${P.label}" font-family="${P.labelFont}" font-size="${P.labelSize}" font-weight="${P.dark?500:400}">${esc(short(title))}</text>
    ${fz.length?`<text y="${P.dark?62:69}" text-anchor="middle" fill="${P.fuse}" font-size="11.5">↔ ${esc(short([...new Set(fz)].join('·'),10))}</text>`:''}</g></g>`;
}
function drawForest(svg,M,V,W0,hi,f,P){
  const col=UI.collapsed||(UI.collapsed=new Set());const nOpen=f.branches.filter(b=>!col.has(b.id)).length||1;const nCol=f.branches.length-f.branches.filter(b=>!col.has(b.id)).length;
  const colW=Math.max(210,Math.floor((W0-40-nCol*130)/nOpen));const pos={};let maxY=0;let xAcc=20;
  f.branches.forEach((b,i)=>{const w=col.has(b.id)?130:colW;b.x0=xAcc;b.w=w;xAcc+=w;const cx=b.x0+w/2;let y=116;b.cx=cx;if(col.has(b.id)){maxY=Math.max(maxY,200);return}
    const tiers=[...new Set(b.nodes.map(n=>n.tier))].sort((a,c)=>a-c);
    for(const t of tiers){const row=b.nodes.filter(n=>n.tier===t);for(let k=0;k<row.length;k+=2){const pr=row.slice(k,k+2);pr.forEach((n,j)=>{pos[n.id]={x:cx+(pr.length===2?(j?56:-56):0),y,n,b:i}});y+=112}}
    maxY=Math.max(maxY,y)});
  const W=xAcc+20,H=Math.max(440,maxY+10);setSize(svg,W,H);
  LAY={forestId:f.id,bounds:f.branches.map(b=>({id:b.id,x0:b.x0,x1:b.x0+b.w,col:col.has(b.id)}))};
  const links=M.links.filter(l=>pos[l.from]&&pos[l.to]);
  f.branches.forEach(b=>{if(col.has(b.id))return;const has=new Set(links.filter(l=>pos[l.from].b===pos[l.to].b).map(l=>l.to));const minT=Math.min(...b.nodes.map(x=>x.tier));
    b.nodes.forEach(n=>{if(has.has(n.id)||n.tier===minT)return;const prev=b.nodes.filter(x=>x.tier<n.tier).sort((a,c)=>c.tier-a.tier)[0];if(prev)links.push({from:prev.id,to:n.id,type:'발전'})})});
  const fzIds=new Set(M.links.filter(l=>l.type==='융합').flatMap(l=>[l.from,l.to]));
  const nd=diffDrawn('f:'+f.id,links.map(l=>pairKey(l.from,l.to)),Object.keys(pos));
  let g='';
  f.branches.forEach((b,i)=>{const c=col.has(b.id);g+=`<rect x="${b.x0+6}" y="12" width="${b.w-12}" height="${H-22}" rx="16" fill="${P.lane}" opacity="${P.laneOp[i%2]}"/>
    <g class="bhead" data-bcol="${esc(b.id)}" role="button" tabindex="0" aria-label="${esc(b.name)} 가지 ${c?'펼치기':'접기'}"><rect x="${b.x0+10}" y="22" width="${b.w-20}" height="56" fill="transparent"/>
    <text x="${b.cx}" y="46" text-anchor="middle" fill="${P.head}" font-family="Gowun Batang,serif" font-weight="700" font-size="${c?14:17}">${esc(short(b.name,c?6:12))}</text>
    <text x="${b.cx}" y="68" text-anchor="middle" fill="${P.sub}" font-size="12">${c?'▸ 펼치기 · '+b.nodes.length+'개':b.nodes.length+'개 · 최고 Lv'+Math.max(...b.nodes.map(n=>n.tier))+' ▾'}</text></g>`});
  let sig='';
  for(const l of links){const a=pos[l.from],c=pos[l.to];const same=a.b===c.b;const my=(a.y+c.y)/2;const up=c.y<a.y?[c,a]:[a,c];
    const lo=fzIds.has(up[0].n.id)?70:54;const d=same?`M${up[0].x},${up[0].y+lo} C${up[0].x},${my+lo/2} ${up[1].x},${my+lo/2} ${up[1].x},${up[1].y-34}`:`M${a.x},${a.y} C${(a.x+c.x)/2},${Math.min(a.y,c.y)-50} ${(a.x+c.x)/2},${Math.min(a.y,c.y)-50} ${c.x},${c.y}`;
    const dim=hi&&!(hi.has(l.from)&&hi.has(l.to));const isNew=nd.links.has(pairKey(l.from,l.to));
    const stroke=l.type==='긴장'?P.tension:same?P.same:P.cross;
    g+=`<path class="${isNew?(same?'grow-in':'fade-in'):''}" ${isNew&&same?'pathLength="1"':''} d="${d}" fill="none" stroke="${stroke}" stroke-width="${same?P.sameW:1.6}" stroke-dasharray="${same?'':'5 6'}" stroke-linecap="round" opacity="${dim?0.1:same?P.sameOp:0.5}"/>`;
    if(!dim)sig+=signal(d,same?P.dot:P.fuseDot,same?2.8:3.2,!same)}
  for(const id in pos){const p=pos[id];g+=nodeSVG(V,M,id,p.x,p.y,p.n.tier,p.n.title,hi&&!hi.has(id),P,nd.nodes.has(id))}
  svg.innerHTML=g.replace(/(<g class="node)/,sig+'$1');
}
function drawFresh(svg,M,V,W,hi,P){
  const per=Math.max(1,Math.floor((W-40)/130));const rows=Math.ceil(M.fresh.length/per);const H=Math.max(440,110+rows*120);setSize(svg,W,H);
  const nd=diffDrawn('fresh',[],M.fresh.map(n=>n.id));
  let g=`<text x="24" y="44" fill="${P.fresh}" font-family="Gowun Batang,serif" font-weight="700" font-size="17">아직 연결 전인 기록</text><text x="24" y="68" fill="${P.sub}" font-size="13">‘가지 잇기’를 누르거나, 노드를 눌러 직접 자리를 정해 주세요.</text>`;
  M.fresh.forEach((n,i)=>{const r=Math.floor(i/per),c=i%per;g+=nodeSVG(V,M,n.id,24+65+c*130,130+r*120,1,short(n.text),hi&&!hi.has(n.id),P,nd.nodes.has(n.id))});
  svg.innerHTML=g;
}

/* ---------- 화면 전체 ---------- */
function render(){
  const V=view(),M=model(V);$('#demo').hidden=!isDemo();
  const fz=M.links.filter(l=>l.type==='융합').length;
  $('#stats').innerHTML=`<span class="chip">책 <b>${V.books.length}</b>권</span><span class="chip">기록 <b>${V.notes.length}</b>개</span><span class="chip">숲 <b>${M.forests.length}</b>개</span><span class="chip">융합 <b>${fz}</b>개</span>`;
  const opts=S.books.length?S.books.map(b=>`<option value="${esc(b.id)}">${esc(b.title)}</option>`).join(''):'<option value="">먼저 아래 서재에 책을 꽂아 주세요</option>';
  for(const id of ['#fBook','#rBook']){const sel=$(id);const cur=sel.value;sel.innerHTML=(id==='#rBook'?'<option value="">어느 책인가요?</option>':'')+opts;if(S.books.some(b=>b.id===cur))sel.value=cur}
  if(R.bookId)$('#rBook').value=R.bookId;
  const stored=S.books.filter(b=>b.file&&b.file.ref);$('#readStored').hidden=!stored.length;
  $('#readStored').innerHTML='<option value="">저장된 책 열기…</option>'+stored.map(b=>`<option value="${esc(b.id)}">${esc(b.title)} (${b.file.kind.toUpperCase()})</option>`).join('');
  if(!M.forests.some(f=>f.id===UI.view)&&!(UI.view==='fresh'&&M.fresh.length))UI.view='map';
  $('#tabs').innerHTML=[['map','전체 지도'],...M.forests.map(f=>[f.id,`${f.name} ${f.branches.reduce((s,b)=>s+b.nodes.length,0)}`]),...(M.fresh.length?[['fresh',`연결 전 ${M.fresh.length}`]]:[])]
    .map(([id,t])=>`<button role="tab" data-view="${esc(id)}" aria-selected="${UI.view===id}" class="${id==='fresh'?'fresh':''}">${esc(t)}</button>`).join('');
  const upd=S.tree&&S.tree.updated?` · 마지막 정리 ${esc(S.tree.updated)}`:'';
  const aiNote=B.canAI()?'':' · AI 연결이 꺼져 있어 키워드로 묶어요';
  $('#status').innerHTML=isDemo()?'섬(숲)을 눌러 들어가고, 노드를 눌러 기록을 펼쳐 보세요. 금빛 고리는 다른 숲과 이어진 융합 스킬이에요.':M.fresh.length?`<b>새 기록 ${M.fresh.length}개</b>가 연결을 기다려요${upd}${aiNote}`:`모든 기록이 숲에 이어져 있어요${upd}${aiNote}`;
  renderSuggest(M);drawTree();
  renderShelf();
  renderForestList(M);
  $('#topics').innerHTML=M.forests.flatMap(f=>f.branches.map(b=>b.name)).slice(0,12).map(n=>`<button type="button" data-topic="${esc(n)}">${esc(n)}</button>`).join('');
  $('#coverHint').textContent=B.coverSearch?'':'제목으로 표지 찾기는 배포판(카카오 책 검색)에서 켜져요.';
  $('#bSearch').hidden=!B.coverSearch;$('#bPhoto').parentElement.hidden=!B.canImages();$('#pagePhoto').parentElement.hidden=!B.canImages();
  renderFeatures();
}
function renderForestList(M){
  const R2=UI.renaming;
  const nm=(key,text,tag)=>R2===key?`<span class="rename-in"><input id="renameIn" value="${esc(text)}" aria-label="새 이름"><button class="btn" data-rename-save="${esc(key)}">저장</button></span>`:`<button class="rename" data-rename="${esc(key)}"${isDemo()?' disabled':''}>${tag==='h'?`<h3>${esc(text)}</h3>`:`<b>${esc(text)}</b>`}</button>`;
  $('#forestList').innerHTML=M.forests.length?`<div class="forests">${M.forests.map(f=>`<div class="forest">${nm('f:'+f.id,f.name,'h')}${f.branches.map(b=>`<div class="branch">${nm('b:'+f.id+':'+b.id,b.name,'b')} <span class="hint">${b.nodes.length}개 · 최고 Lv${Math.max(...b.nodes.map(n=>n.tier))}</span><p>${esc(b.summary||'')}</p></div>`).join('')}</div>`).join('')}</div>`:'<p class="empty">‘가지 잇기’를 누르면 숲과 가지가 생겨요.</p>';
  const inp=$('#renameIn');if(inp){inp.focus();inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();doRename(R2,inp.value)}if(e.key==='Escape'){UI.renaming=null;render()}}}
}
function renderSuggest(M){
  const sg=(S.tree&&S.tree.suggestions||[]).filter(s=>M.forests.some(f=>f.id===s.forestId&&f.branches.some(b=>b.id===s.branchId)));
  $('#suggest').innerHTML=isDemo()?'':sg.map(s=>{const f=M.forests.find(x=>x.id===s.forestId),b=f.branches.find(x=>x.id===s.branchId);
    return `<div class="row"><span>「${esc(b.name)}」 가지가 커졌어요. ${esc(s.reason||'')} → ${s.parts.map(p=>`「${esc(p.name)}」`).join(' / ')}로 나눌까요?</span><span class="barbtns"><button class="btn" data-split="${esc(s.id)}">나누기</button><button class="btn ghost" data-nosplit="${esc(s.id)}">그대로 두기</button></span></div>`}).join('');
}

/* =========================================================
   편집: 옮기기, 이름 바꾸기, 나누기
   ========================================================= */
function detach(T,id){for(const f of T.forests)for(const b of f.branches){const i=b.nodes.findIndex(n=>n.id===id);if(i>=0)return b.nodes.splice(i,1)[0]}return null}
function findBranch(T,fid,bid){const f=T.forests.find(x=>x.id===fid);return f&&f.branches.find(x=>x.id===bid)}
async function moveNote(id,fid,bid,patch={}){
  if(isDemo()){toast('예시 숲은 바꿀 수 없어요.');drawTree();return}
  const T=ensureTree();const old=detach(T,id);const n=S.notes.find(x=>x.id===id);
  const node={id,tier:old?old.tier:1,title:old?old.title:short(n&&n.text,10),...patch};
  const br=findBranch(T,fid,bid);if(!br){render();return}br.nodes.push(node);
  T.forests.forEach(f=>{f.branches=f.branches.filter(b=>b.nodes.length||b.id===bid)});T.forests=T.forests.filter(f=>f.branches.length);
  render();await saveTree();
}
async function doRename(key,val){
  val=String(val||'').trim().slice(0,24);UI.renaming=null;if(!val){render();return}
  const T=ensureTree();const [k,fid,bid]=key.split(':');const f=T.forests.find(x=>x.id===fid);
  if(k==='f'&&f)f.name=val;else if(k==='b'){const b=findBranch(T,fid,bid);if(b)b.name=val}
  render();await saveTree();toast('이름을 바꿨어요.');
}
async function applySplit(sid){
  const T=ensureTree();const s=T.suggestions.find(x=>x.id===sid);if(!s)return;const f=T.forests.find(x=>x.id===s.forestId);const b=findBranch(T,s.forestId,s.branchId);
  if(f&&b){const parts=s.parts.map(p=>({id:'r'+uid(),name:String(p.name).slice(0,24),summary:p.summary||'',nodes:b.nodes.filter(n=>(p.ids||[]).includes(n.id))}));
    const used=new Set(parts.flatMap(p=>p.nodes.map(n=>n.id)));parts[0].nodes.push(...b.nodes.filter(n=>!used.has(n.id)));
    f.branches.splice(f.branches.indexOf(b),1,...parts.filter(p=>p.nodes.length))}
  T.suggestions=T.suggestions.filter(x=>x.id!==sid);render();await saveTree();toast('가지를 나눴어요.');
}

/* =========================================================
   AI: 가지 잇기 (전체 / 새 기록만)
   ========================================================= */
function notesText(V,list,max=1500){const M=model(V);return (list||V.notes).map(n=>{const p=M.place[n.id];return `[${n.id}] (${n.kind==='quote'?'문장':n.kind==='essay'?'글(Lv4 통합)':'깨달음'}, 『${bookOf(V,n.bookId).title}』, ${n.date}${p?`, 현재 위치: ${p.fname} › ${p.bname} Lv${p.node.tier}`:''}) ${n.kind==='essay'?'제목: '+n.title+' / ':''}${n.src?'원문: “'+n.src+'” → ':''}${String(n.text).slice(0,n.kind==='essay'?Math.min(500,max):max)}`}).join('\n')}
const RULES=`규칙
- 숲(forest): 큰 분야(예: 주식, 바이브 코딩, 심리학, 교육). 이름은 8자 이내 한국어.
- 가지(branch): 숲 안의 세부 주제. 이름은 10자 이내. 한 가지에 비슷한 생각이 모이게.
- tier: 1=처음 만난 문장·인상, 2=이해가 깊어짐, 3=삶·일에 적용, 4=여러 생각을 통합한 자기만의 원칙.
- title: 12자 이내의 스킬 이름.
- links type: "발전"(from의 생각이 to로 자라남, 같은 가지), "연결"(같은 숲의 다른 가지끼리 통함), "긴장"(서로 다른 관점), "융합"(서로 다른 숲의 생각이 이어짐 — 가장 값진 연결이니 진짜로 통하는 것만).
- links why: 두 기록이 왜 이어지는지 25자 이내 한국어 한 구절 (예: "통제 가능한 것에 집중").
- summary: 이 가지에서 생각이 어떻게 자라왔는지 2문장 이내, 기록한 사람에게 말하듯.
- 글(Lv4 통합)은 그 사람이 직접 쓴 정리 글이니 항상 tier 4로, 지금 위치한 가지에 그대로 두세요.`;
async function grow(full){
  if(isDemo()){toast('예시 숲이에요. 내 기록을 남긴 뒤 눌러 주세요.');return}
  const M=model(S);const incremental=!full&&S.tree&&M.forests.length;
  if(incremental&&!M.fresh.length){toast('새 기록이 없어요. 전체를 다시 묶으려면 ‘처음부터 다시’를 눌러 주세요.');return}
  const btn=$('#grow');btn.disabled=true;$('#regrow').disabled=true;btn.textContent='가지 잇는 중…';
  try{
    if(B.canAI()){try{incremental?await growIncrementalAI(M):await growFullAI();}catch(e){console.error(e);toast('AI 정리에 실패해 키워드로 연결했어요.');incremental?growIncrementalLocal(M):growFullLocal()}}
    else incremental?growIncrementalLocal(M):growFullLocal();
    S.tree.updated=today();render();await saveTree();toast(incremental?'새 기록을 숲에 끼워 넣었어요.':'숲 전체를 새로 정리했어요.');
  }catch(e){console.error(e);toast('정리 중 문제가 생겼어요. 다시 눌러 주세요.')}finally{btn.disabled=false;$('#regrow').disabled=false;btn.textContent='가지 잇기'}
}
function cleanLinks(arr){const rej=rejectedSet();return (arr||[]).filter(l=>l&&l.from&&l.to&&!rej.has(pairKey(String(l.from),String(l.to)))).map(l=>({from:String(l.from),to:String(l.to),type:['발전','연결','긴장','융합'].includes(l.type)?l.type:'연결',why:String(l.why||'').slice(0,60)}))}
function keepTreeMeta(old){const o=old||{};return {coach:o.coach,quests:o.quests,rejected:o.rejected||[],rev:o.rev,okLinks:(o.links||[]).filter(l=>l.ok)}}
function restoreMeta(T,m){const ids=new Set(S.notes.map(n=>n.id));if(m.coach)T.coach=m.coach;if(m.quests)T.quests=m.quests;T.rejected=m.rejected;if(m.rev!==undefined)T.rev=m.rev;
  const have=new Set(T.links.map(l=>pairKey(l.from,l.to)));for(const l of m.okLinks)if(ids.has(l.from)&&ids.has(l.to)&&!have.has(pairKey(l.from,l.to)))T.links.push(l);T.links.forEach(l=>{if(m.okLinks.some(o=>pairKey(o.from,o.to)===pairKey(l.from,l.to)))l.ok=true})}
async function growFullAI(){
  const r=await B.ai(`당신은 한 사람의 독서 기록을 게임 스킬트리(숲 → 가지 → 스킬)로 정리합니다. 아래 기록은 그가 책에서 밑줄 그은 문장과 스스로 얻은 깨달음입니다.
모든 기록 id를 정확히 한 번씩 어느 숲의 어느 가지에 넣으세요. 숲은 1~6개, 숲마다 가지 1~5개.
${RULES}
JSON만 출력: {"forests":[{"name":"","branches":[{"name":"","summary":"","nodes":[{"id":"","tier":1,"title":""}]}]}],"links":[{"from":"","to":"","type":"발전","why":""}]}${rejectedText()}
기록:
${notesText(S,null,S.notes.length>80?220:1500)}`,{feature:'grow-full'});
  if(!r||!Array.isArray(r.forests))throw new Error('bad');
  const meta=keepTreeMeta(S.tree);const ids=new Set(S.notes.map(n=>n.id));const used=new Set();
  S.tree={forests:r.forests.map(f=>({id:'f'+uid(),name:String(f.name||'숲').slice(0,24),branches:(f.branches||[]).map(b=>({id:'r'+uid(),name:String(b.name||'가지').slice(0,24),summary:String(b.summary||'').slice(0,300),
    nodes:(b.nodes||[]).filter(n=>ids.has(String(n.id))&&!used.has(String(n.id))&&used.add(String(n.id))).map(n=>({id:String(n.id),tier:Math.min(4,Math.max(1,parseInt(n.tier)||1)),title:String(n.title||'').slice(0,20)}))}))})),
    links:cleanLinks(r.links),suggestions:[]};
  ensureTree();restoreMeta(S.tree,meta);
}
async function growIncrementalAI(M){
  const struct=M.forests.map(f=>`숲 「${f.name}」\n`+f.branches.map(b=>`  가지 「${b.name}」 (${b.nodes.length}개): ${b.summary||''}\n`+b.nodes.map(n=>`    - [${n.id}] Lv${n.tier} ${n.title}`).join('\n')).join('\n')).join('\n');
  const r=await B.ai(`당신은 한 사람의 독서 스킬트리(숲 → 가지 → 스킬)를 관리합니다. 이미 있는 숲과 가지는 그대로 두고, 새 기록만 가장 알맞은 자리에 끼워 넣으세요.
- 기존 숲·가지에 맞으면 그 이름을 정확히 그대로 쓰세요. 정말 새로운 분야나 주제일 때만 새 숲·가지 이름을 만드세요.
- tier는 같은 가지 안의 기존 기록과 비교해 정하세요.
- 새 기록과 기존 기록 사이의 links도 찾으세요(id로).
- 새 기록이 들어간 가지는 summaries로 요약을 새로 써 주세요.
- 어떤 가지가 8개 이상으로 커져 주제가 둘 이상으로 갈리면 splits로 나누기를 제안하세요(없으면 빈 배열).
${RULES}
현재 트리:
${struct}

새 기록과 가까운 기존 기록(참고):
${notesText(S,contextFor(M.fresh,S.notes.filter(n=>M.place[n.id])),400)}${rejectedText(new Set(M.fresh.map(n=>n.id)))}

새 기록:
${notesText(S,M.fresh)}
JSON만 출력: {"placements":[{"id":"","forest":"","branch":"","tier":1,"title":""}],"links":[{"from":"","to":"","type":"발전","why":""}],"summaries":[{"forest":"","branch":"","summary":""}],"splits":[{"forest":"","branch":"","reason":"","parts":[{"name":"","ids":[""]}]}]}`,{feature:'grow-inc'});
  if(!r||!Array.isArray(r.placements))throw new Error('bad');
  const T=ensureTree();const fresh=new Set(M.fresh.map(n=>n.id));
  const getF=name=>{let f=T.forests.find(x=>norm(x.name)===norm(name));if(!f){f={id:'f'+uid(),name:String(name||'새 숲').slice(0,24),branches:[]};T.forests.push(f)}return f};
  const getB=(f,name)=>{let b=f.branches.find(x=>norm(x.name)===norm(name));if(!b){b={id:'r'+uid(),name:String(name||'새 가지').slice(0,24),summary:'',nodes:[]};f.branches.push(b)}return b};
  for(const p of r.placements){const id=String(p.id);if(!fresh.has(id))continue;fresh.delete(id);detach(T,id);const f=getF(p.forest);getB(f,p.branch).nodes.push({id,tier:Math.min(4,Math.max(1,parseInt(p.tier)||1)),title:String(p.title||'').slice(0,20)||short(S.notes.find(n=>n.id===id).text,10)})}
  for(const s of r.summaries||[]){const f=T.forests.find(x=>norm(x.name)===norm(s.forest));const b=f&&f.branches.find(x=>norm(x.name)===norm(s.branch));if(b&&s.summary)b.summary=String(s.summary).slice(0,300)}
  T.links.push(...cleanLinks(r.links));
  for(const s of r.splits||[]){const f=T.forests.find(x=>norm(x.name)===norm(s.forest));const b=f&&f.branches.find(x=>norm(x.name)===norm(s.branch));if(b&&Array.isArray(s.parts)&&s.parts.length>1)T.suggestions.push({id:'s'+uid(),forestId:f.id,branchId:b.id,reason:String(s.reason||'').slice(0,120),parts:s.parts.map(p=>({name:String(p.name||'가지').slice(0,24),ids:(p.ids||[]).map(String)}))})}
  T.forests=T.forests.filter(f=>f.branches.some(b=>b.nodes.length));
}
function topWord(texts){const cnt={};texts.forEach(t=>String(t).split(/\s+/).forEach(w=>{w=w.replace(/[^가-힣a-zA-Z]/g,'').replace(/(으로|에서|이다|하다|은|는|이|가|을|를|의|에|도|와|과|로)$/,'');if(w.length>=2)cnt[w]=(cnt[w]||0)+1}));return Object.entries(cnt).sort((a,b)=>b[1]-a[1])[0]?.[0]||'생각'}
function growFullLocal(){
  const ns=S.notes.slice().sort((a,b)=>(a.date||'').localeCompare(b.date||''));const bg=ns.map(n=>bigr(n.text));const par=ns.map((_,i)=>i);const f=i=>par[i]===i?i:(par[i]=f(par[i]));
  for(let i=0;i<ns.length;i++)for(let j=i+1;j<ns.length;j++)if(sim(bg[i],bg[j])>0.1)par[f(i)]=f(j);
  const groups={};ns.forEach((n,i)=>(groups[f(i)]=groups[f(i)]||[]).push(i));const links=[];
  const branches=Object.values(groups).map(g=>{g.forEach((i,k)=>{if(k){let best=g[0],bs=-1;for(const j of g.slice(0,k)){const s=sim(bg[i],bg[j]);if(s>bs){bs=s;best=j}}links.push({from:ns[best].id,to:ns[i].id,type:'발전'})}});
    return {id:'r'+uid(),name:topWord(g.map(i=>ns[i].text)),summary:'겹치는 표현이 있는 기록을 묶었어요.',nodes:g.map((i,k)=>({id:ns[i].id,tier:Math.min(4,1+Math.floor(k*4/g.length)),title:short(ns[i].text,10)}))}});
  const byBook={};branches.forEach(b=>{const bk=S.notes.find(n=>n.id===b.nodes[0].id).bookId;(byBook[bk]=byBook[bk]||[]).push(b)});
  const meta=keepTreeMeta(S.tree);S.tree={forests:Object.entries(byBook).map(([bk,brs])=>({id:'f'+uid(),name:short(bookOf(S,bk).title,8),branches:brs})),links,suggestions:[]};ensureTree();restoreMeta(S.tree,meta);
}
function growIncrementalLocal(M){
  const T=ensureTree();const place={};for(const id in M.place)place[id]={f:M.place[id].f,b:M.place[id].b,tier:M.place[id].node.tier};const placed=S.notes.filter(n=>place[n.id]);
  for(const n of M.fresh){const nb=bigr(n.text);let best=null,bs=0;for(const p of placed){const s=sim(nb,bigr(p.text));if(s>bs){bs=s;best=p}}
    let node;
    if(best&&bs>0.06){const P=place[best.id];node={id:n.id,tier:Math.min(4,P.tier+1),title:short(n.text,10)};findBranch(T,P.f,P.b).nodes.push(node);place[n.id]={f:P.f,b:P.b,tier:node.tier};T.links.push({from:best.id,to:n.id,type:'발전'})}
    else{let f=T.forests.find(x=>x.name==='새 영역');if(!f){f={id:'f'+uid(),name:'새 영역',branches:[]};T.forests.push(f)}const br={id:'r'+uid(),name:topWord([n.text]),summary:'',nodes:[{id:n.id,tier:1,title:short(n.text,10)}]};f.branches.push(br);place[n.id]={f:f.id,b:br.id,tier:1}}
    placed.push(n)}
}

/* ---------- 주제로 찾기 ---------- */
async function search(q){
  q=q.trim();if(!q)return;const V=view();const out=$('#answer');out.innerHTML='<p class="hint">기록을 살펴보는 중…</p>';let ans=null;
  if(B.canAI()&&!isDemo()){try{const r=await B.ai(`한 사람의 독서 기록 중에서 주제 「${q}」와 관련된 것을 숲을 가로질러 찾아 정리하세요. 기록에 없는 내용은 지어내지 마세요.
JSON만 출력: {"answer":"관련 기록을 바탕으로 이 주제에서 이 사람의 생각이 어떻게 흘러왔는지, 다른 분야의 생각이 어떻게 만나는지 2~4문장. 그 사람에게 말하듯","ids":["관련 기록 id, 생각이 발전한 순서대로"],"next":"이어서 생각해 볼 질문 하나"}
관련 기록이 없으면 ids는 빈 배열, answer에 그렇다고 쓰세요.
기록:
${notesText(V,V.notes.length>60?[...new Set([...topSimilar(q,V.notes,45),...V.notes.filter(n=>n.kind==='essay').slice(-10)])]:null,600)}`,{tier:'quick',feature:'search'});
    if(r&&r.answer)ans={answer:String(r.answer),ids:(r.ids||[]).map(String).filter(id=>V.notes.some(n=>n.id===id)),next:String(r.next||'')}}catch(e){console.error(e)}}
  if(!ans){const qb=bigr(q);const M=model(V);const sc=V.notes.map(n=>{const p=M.place[n.id];const extra=p?' '+p.fname+' '+p.bname+' '+p.node.title:'';return [n,sim(qb,bigr(n.text+extra))+((n.text+extra).includes(q)?1:0)]}).filter(x=>x[1]>0.03).sort((a,b)=>b[1]-a[1]);
    ans={answer:sc.length?`「${q}」와 겹치는 표현이 있는 기록 ${sc.length}개를 찾았어요.`:`「${q}」와 관련된 기록을 아직 찾지 못했어요.`,ids:sc.map(x=>x[0].id),next:''}}
  UI.highlight=ans.ids.length?ans.ids:null;drawTree();
  out.innerHTML=`<p class="lead">${esc(ans.answer)}</p>${ans.next?`<p class="hint" style="margin:-4px 0 16px">더 생각해 보기: ${esc(ans.next)}</p>`:''}
  <div class="notes">${ans.ids.map(id=>{const n=V.notes.find(x=>x.id===id);const p=model(V).place[id];return `<button class="note" data-open="${esc(id)}"><span class="kind ${n.kind==='quote'?'q':''}">${n.kind==='quote'?'문장':n.kind==='essay'?'글':'깨달음'}${p?' · '+esc(p.fname)+' › '+esc(p.bname):''}</span><p>${esc(n.text)}</p><small>『${esc(bookOf(V,n.bookId).title)}』 · ${esc(n.date)}</small></button>`}).join('')}</div>
  ${UI.highlight?'<button class="btn ghost" style="margin-top:14px" data-clear>트리 강조 해제</button>':''}`;
}

