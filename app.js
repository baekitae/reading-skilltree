{
'use strict';
/* =========================================================
   독서 스킬트리 — 숲 → 가지 → 스킬
   저장소: Claude 사이트(db) / Supabase(배포판) / 브라우저(local)
   ========================================================= */
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const short=(t,n=11)=>{t=String(t||'').replace(/\s+/g,' ').trim();return t.length>n+1?t.slice(0,n)+'…':t};
const norm=s=>String(s||'').replace(/\s+/g,'').toLowerCase();
const bigr=t=>{t=String(t).replace(/[^가-힣a-zA-Z0-9]/g,'').toLowerCase();const s=new Set();for(let i=0;i<t.length-1;i++)s.add(t.slice(i,i+2));return s};
const sim=(a,b)=>{let c=0;for(const x of a)if(b.has(x))c++;return c/(a.size+b.size-c||1)};
const CFG=window.RST_CONFIG||{};
const TIER=['#5fe0a0','#5fe0a0','#c3ec6a','#ff8a5c','#fff3d6'];
const SPINE=['#2f6b4f','#8a3b2a','#3b4f8a','#6b5a2f','#5a2f6b','#2f5f6b'];
const GOLD='#ffd27a';

/* ---------- 예시 데이터 (저장되지 않음) ---------- */
const DEMO={books:[{id:'d1',title:'명상록',author:'마르쿠스 아우렐리우스'},{id:'d2',title:'월든',author:'헨리 데이비드 소로'},{id:'d3',title:'논어',author:'공자'},{id:'d4',title:'생각에 관한 생각',author:'대니얼 카너먼'}],
notes:[
{id:'x1',bookId:'d1',kind:'insight',text:'내가 바꿀 수 없는 일에 화를 내는 건, 내 하루를 남에게 맡기는 일이다.',date:'2026-09-02'},
{id:'x2',bookId:'d1',kind:'insight',text:'아침에 오늘 만날 불편한 상황을 미리 떠올려 두면, 막상 닥쳤을 때 덜 흔들린다.',date:'2026-09-10'},
{id:'x3',bookId:'d3',kind:'insight',text:'남을 탓하기 전에 나를 먼저 돌아보면, 화가 질문으로 바뀐다.',date:'2026-10-01'},
{id:'x4',bookId:'d2',kind:'insight',text:'물건이 적을수록 내가 시간을 쓰는 곳이 선명해진다.',date:'2026-09-15'},
{id:'x6',bookId:'d2',kind:'insight',text:'하루 10분 혼자 있는 시간을 정해 두니 생각이 정리되고 수업 아이디어가 자란다.',date:'2026-11-02'},
{id:'s1',bookId:'d4',kind:'insight',text:'잃는 아픔이 얻는 기쁨보다 훨씬 크게 느껴진다는 걸 알고 나니, 내 손절이 늘 늦던 이유가 보였다.',date:'2026-10-20'},
{id:'s2',bookId:'d4',kind:'insight',text:'손절 기준을 매수 전에 적어 두면, 감정이 아니라 원칙이 매도를 결정한다.',date:'2026-11-05'},
{id:'s3',bookId:'d1',kind:'insight',text:'주가는 내가 통제할 수 없지만 비중과 기준은 통제할 수 있다. 명상록의 태도가 곧 투자 원칙이다.',date:'2026-11-25'},
{id:'x7',bookId:'d3',kind:'quote',text:'배우고 때때로 익히면 또한 기쁘지 아니한가.',date:'2026-09-20'},
{id:'x8',bookId:'d3',kind:'insight',text:'아이들이 다시 해 보며 웃는 순간이 ‘익히는 기쁨’이다. 반복은 지루함이 아니라 성장의 리듬이다.',date:'2026-10-12'},
{id:'x9',bookId:'d1',kind:'insight',text:'가르치는 일도 결국 내가 통제할 수 있는 것, 준비와 태도에 집중하는 일이다.',date:'2026-11-20'}],
tree:{forests:[
{id:'F1',name:'삶과 마음',branches:[
 {id:'B1',name:'마음 다스리기',summary:'바꿀 수 없는 일을 받아들이는 데서 시작해, 화를 자기 성찰의 질문으로 바꾸는 단계까지 자랐어요.',nodes:[{id:'x1',tier:1,title:'통제 밖 내려놓기'},{id:'x2',tier:2,title:'미리 보는 하루'},{id:'x3',tier:3,title:'화를 질문으로'}]},
 {id:'B2',name:'단순한 삶',summary:'물건을 줄이는 생각이 혼자 생각하는 습관으로 이어졌어요.',nodes:[{id:'x4',tier:1,title:'적게 가지기'},{id:'x6',tier:3,title:'혼자만의 10분'}]}]},
{id:'F2',name:'주식',branches:[
 {id:'B3',name:'매매 심리',summary:'손실 회피를 알아차린 데서 출발해, 감정 대신 원칙으로 매도하는 법으로 발전했어요.',nodes:[{id:'s1',tier:1,title:'손실 회피 자각'},{id:'s2',tier:3,title:'미리 쓴 손절선'},{id:'s3',tier:4,title:'통제할 것만 통제'}]}]},
{id:'F3',name:'배움',branches:[
 {id:'B4',name:'배움과 가르침',summary:'고전의 한 문장이 교실 경험과 만나 가르치는 태도에 대한 원칙이 되었어요.',nodes:[{id:'x7',tier:1,title:'익히는 기쁨'},{id:'x8',tier:2,title:'반복은 성장의 리듬'},{id:'x9',tier:4,title:'준비와 태도의 교사'}]}]}],
links:[{from:'x1',to:'x2',type:'발전'},{from:'x2',to:'x3',type:'발전'},{from:'x4',to:'x6',type:'발전'},{from:'s1',to:'s2',type:'발전'},{from:'s2',to:'s3',type:'발전'},{from:'x7',to:'x8',type:'발전'},{from:'x8',to:'x9',type:'발전'},
{from:'x1',to:'s3',type:'융합'},{from:'x3',to:'s1',type:'융합'},{from:'x1',to:'x9',type:'융합'},{from:'x6',to:'x8',type:'융합'}]}};

/* ---------- 상태 ---------- */
let S={books:[],notes:[],tree:null};
const UI={view:'map',kind:'insight',filterBook:null,highlight:null,renaming:null,pendingCover:''};
let LAY=null;
const isDemo=()=>!S.notes.length&&!S.books.length;
const view=()=>isDemo()?DEMO:S;

function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('show'),3000)}
const scripts={};
function loadScript(src){return scripts[src]||(scripts[src]=new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=()=>{delete scripts[src];rej(new Error('load '+src))};document.head.appendChild(s)}))}
function parseJSON(t){if(t&&typeof t==='object')return t;t=String(t||'');const a=t.indexOf('{'),b=t.lastIndexOf('}');return JSON.parse(a>=0?t.slice(a,b+1):t)}
function blobToB64(b){return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res({media_type:b.type||'image/jpeg',data:String(r.result).split(',')[1]});r.onerror=rej;r.readAsDataURL(b)})}
function shrink(file,maxW=300,maxH=450,asBlob=false){return new Promise((res,rej)=>{const img=new Image();const u=URL.createObjectURL(file);img.onload=()=>{const s=Math.min(1,maxW/img.width,maxH/img.height);const c=document.createElement('canvas');c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);asBlob?c.toBlob(b=>res(b),'image/jpeg',0.85):res(c.toDataURL('image/jpeg',0.78))};img.onerror=e=>{URL.revokeObjectURL(u);rej(e)};img.src=u})}

/* =========================================================
   저장소 (백엔드)
   ========================================================= */
const Local={name:'local',
  async init(cb){try{const v=JSON.parse(localStorage.getItem('rst-v2')||'null');if(v&&Array.isArray(v.notes))cb(v)}catch(e){}},
  persist(){try{localStorage.setItem('rst-v2',JSON.stringify(S))}catch(e){toast('브라우저 저장 공간이 가득 찼어요.')}},
  async put(){this.persist()},async del(){this.persist()},
  async upload(){return null},async fetchFile(){return null},canAI:()=>false,canImages:()=>false,coverSearch:null};

function artifactBackend(){
  let col=null,sample=null,assets=null,images=false,dl=null;
  return {name:'artifact',
    async init(cb){
      claude.use('sample').then(async s=>{sample=s;if(s){try{const l=await s.limits();images=!!(l&&l.images)}catch(e){}}render()}).catch(()=>{});
      claude.use('assets').then(a=>{assets=a}).catch(()=>{});
      claude.use('downloads').then(d=>{dl=d}).catch(()=>{});
      let db=null,id=null;
      try{db=await claude.use('db');const user=await claude.use('user');id=user&&await user.id()}catch(e){}
      if(!db||!id){Local.init(cb);return}
      col=db.collection('data/users/'+id);
      const timer=setTimeout(()=>{$('#status').textContent='저장된 기록을 아직 불러오지 못했어요. 잠시 후 다시 열어 주세요.'},10000);
      col.onSnapshot(snap=>{if(!snap.metadata.fromCache)clearTimeout(timer);const books=[],notes=[];let tree=null;
        snap.docs.forEach(d=>{const v=d.data();if(!v)return;const {type,...o}=v;if(type==='book')books.push(o);else if(type==='note')notes.push(o);else if(type==='tree')tree=o});
        books.sort((a,b)=>a.id.localeCompare(b.id));notes.sort((a,b)=>a.id.localeCompare(b.id));cb({books,notes,tree})},
        ()=>{clearTimeout(timer);col=null;toast('저장소에 연결하지 못해 이 브라우저에만 저장해요.');Local.init(cb)});
    },
    async put(kind,o){if(!col)return Local.put();try{await col.doc(kind==='tree'?'tree':o.id).set({type:kind,...o})}catch(e){toast(e&&e.code==='quota_exceeded'?'저장 공간이 가득 찼어요.':'저장에 실패했어요. 다시 시도해 주세요.');throw e}},
    async del(kind,id){if(!col)return Local.del();try{await col.doc(id).delete()}catch(e){}},
    async upload(blob){if(!assets)return null;const r=await assets.upload(blob);return r.url||('/_blob/'+r.id)},
    async fetchFile(ref){const r=await fetch(ref);if(!r.ok)throw new Error('fetch');return r.blob()},
    get download(){return dl?(blob,name)=>dl.save({filename:name,data:blob}):null},
    canAI:()=>!!sample,canImages:()=>!!sample&&images,
    async ai(prompt,o={}){if(!sample)throw new Error('no ai');const opt={modelTier:o.tier||'default'};if(o.images&&o.images.length)opt.images=o.images;return parseJSON(await sample.json(prompt,opt))},
    coverSearch:null};
}

function supaBackend(){
  let sb=null,user=null;
  return {name:'supabase',
    async init(cb){
      await loadScript('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js');
      sb=window.supabase.createClient(CFG.supabaseUrl,CFG.supabaseAnonKey);
      const {data:{session}}=await sb.auth.getSession();
      sb.auth.onAuthStateChange((ev,s)=>{if(s&&!user)location.reload()});
      if(!session){$('#login').hidden=false;const lb=$('#loginForm .btn');$('#loginForm').onsubmit=async e=>{e.preventDefault();if(lb.disabled)return;lb.disabled=true;const {error}=await sb.auth.signInWithOtp({email:$('#loginEmail').value,options:{emailRedirectTo:location.origin+location.pathname}});
        const wait=error&&/after (\d+) seconds/.exec(error.message);if(error&&!wait){toast('링크를 보내지 못했어요: '+error.message);lb.disabled=false;return}
        toast(wait?'방금 보낸 링크가 있어요. 메일함(스팸함 포함)을 먼저 확인해 주세요.':'메일함에서 로그인 링크를 눌러 주세요. 스팸함도 확인해 보세요.');
        let n=wait?+wait[1]:60;const tick=()=>{if(n<=0){lb.disabled=false;lb.textContent='로그인 링크 받기';return}lb.textContent=`다시 보내기 ${n--}초`;setTimeout(tick,1000)};tick()};return}
      user=session.user;
      const {data,error}=await sb.from('rst_items').select('type,data').eq('user_id',user.id);
      if(error){toast('불러오기 실패: '+error.message);return}
      const books=[],notes=[];let tree=null;
      for(const r of data){if(r.type==='book')books.push(r.data);else if(r.type==='note')notes.push(r.data);else if(r.type==='tree')tree=r.data}
      books.sort((a,b)=>a.id.localeCompare(b.id));notes.sort((a,b)=>a.id.localeCompare(b.id));cb({books,notes,tree});
    },
    async put(kind,o){if(!user){toast('로그인해야 저장돼요. 위쪽에서 로그인 링크를 받아 주세요.');$('#login').scrollIntoView({behavior:'smooth'});return}const {error}=await sb.from('rst_items').upsert({user_id:user.id,id:kind==='tree'?'tree':o.id,type:kind,data:o,updated_at:new Date().toISOString()});if(error){toast('저장 실패: '+error.message);throw error}},
    async del(kind,id){if(user)await sb.from('rst_items').delete().eq('user_id',user.id).eq('id',id)},
    async upload(blob,name='file'){const path=user.id+'/'+uid()+'-'+String(name).replace(/[^\w.-]/g,'_');const {error}=await sb.storage.from('rst-files').upload(path,blob,{contentType:blob.type||'application/octet-stream'});if(error)throw error;return 'sb:'+path},
    async fetchFile(ref){if(!ref.startsWith('sb:'))return (await fetch(ref)).blob();const {data,error}=await sb.storage.from('rst-files').download(ref.slice(3));if(error)throw error;return data},
    canAI:()=>!!user,canImages:()=>!!user,
    async ai(prompt,o={}){const images=await Promise.all((o.images||[]).map(blobToB64));const {data,error}=await sb.functions.invoke('rst-ai',{body:{prompt,images,tier:o.tier||'default'}});if(error)throw error;return parseJSON(data.text)},
    async coverSearch(q){const {data,error}=await sb.functions.invoke('rst-book-search',{body:{query:q}});if(error)throw error;return data.books||[]}};
}

const B=CFG.supabaseUrl&&CFG.supabaseAnonKey?supaBackend():(window.claude&&typeof claude.use==='function')?artifactBackend():Local;
const saveBook=b=>B.put('book',b),saveNote=n=>B.put('note',n),saveTree=()=>{S.tree.updated=S.tree.updated||today();return B.put('tree',S.tree)};

/* =========================================================
   트리 모델
   ========================================================= */
function ensureTree(){if(!S.tree)S.tree={forests:[],links:[],suggestions:[]};S.tree.forests=S.tree.forests||[];S.tree.links=S.tree.links||[];S.tree.suggestions=S.tree.suggestions||[];
  for(const f of S.tree.forests){f.id=f.id||'f'+uid();f.branches=f.branches||[];for(const b of f.branches){b.id=b.id||'r'+uid();b.nodes=b.nodes||[]}}return S.tree}
function model(V){
  const ids=new Set(V.notes.map(n=>n.id));const place={};const forests=[];
  for(const f of (V.tree&&V.tree.forests)||[]){const brs=[];for(const b of f.branches||[]){const nodes=(b.nodes||[]).filter(n=>ids.has(n.id)&&!place[n.id]);nodes.forEach(n=>place[n.id]={f:f.id,b:b.id,node:n,fname:f.name,bname:b.name});if(nodes.length)brs.push({...b,nodes})}if(brs.length)forests.push({...f,branches:brs})}
  const fresh=V.notes.filter(n=>!place[n.id]);
  const seen=new Set();const links=[];
  for(const l of (V.tree&&V.tree.links)||[]){if(!ids.has(l.from)||!ids.has(l.to)||l.from===l.to)continue;const k=[l.from,l.to].sort().join('|');if(seen.has(k))continue;seen.add(k);
    const a=place[l.from],c=place[l.to];const cross=a&&c&&a.f!==c.f;links.push({from:l.from,to:l.to,type:cross?'융합':(l.type==='융합'?'연결':l.type||'연결')})}
  return {forests,fresh,links,place};
}
const bookOf=(V,id)=>V.books.find(b=>b.id===id)||{title:'책 미지정',author:''};
const imgOK=s=>typeof s==='string'&&(s.startsWith('data:image/')||s.startsWith('https://')||s.startsWith('/_blob/'));
function coverHTML(b,i){return `<div class="cover" style="background:linear-gradient(160deg,${SPINE[Math.abs(i)%SPINE.length]},#0b1a13)">${esc(b.title)}${imgOK(b.cover)?`<img src="${esc(b.cover)}" alt="" loading="lazy">`:''}</div>`}

/* =========================================================
   그리기: 전체 지도 / 숲 / 연결 전
   ========================================================= */
function drawTree(){
  const V=view(),M=model(V),svg=$('#tree');const W0=Math.max(320,$('#treeWrap').clientWidth);
  const valid=UI.view==='map'||(UI.view==='fresh'&&M.fresh.length)||M.forests.some(f=>f.id===UI.view);if(!valid)UI.view='map';
  const hi=UI.highlight?new Set(UI.highlight):(UI.filterBook?new Set(V.notes.filter(n=>n.bookId===UI.filterBook).map(n=>n.id)):null);
  LAY=null;
  if(!M.forests.length&&!M.fresh.length){svg.setAttribute('width',W0);svg.setAttribute('height',440);svg.removeAttribute('viewBox');svg.innerHTML=`<text x="32" y="80" fill="#a9c4b5" font-size="15">아직 기록이 없어요. 첫 문장을 남겨 보세요.</text>`;return}
  if(UI.view==='map')return drawMap(svg,M,V,W0,hi);
  if(UI.view==='fresh')return drawFresh(svg,M,V,W0,hi);
  drawForest(svg,M,V,W0,hi,M.forests.find(f=>f.id===UI.view));
}
function setSize(svg,W,H){svg.setAttribute('width',W);svg.setAttribute('height',H);svg.setAttribute('viewBox',`0 0 ${W} ${H}`)}
function drawMap(svg,M,V,W,hi){
  const isl=M.forests.map(f=>{const nodes=f.branches.flatMap(b=>b.nodes);return {id:f.id,name:f.name,count:nodes.length,max:Math.max(...nodes.map(n=>n.tier)),brs:f.branches.map(b=>b.name),ids:new Set(nodes.map(n=>n.id))}});
  if(M.fresh.length)isl.push({id:'fresh',name:'연결 전',count:M.fresh.length,max:1,brs:['가지 잇기를 기다리는 기록'],ids:new Set(M.fresh.map(n=>n.id)),fresh:true});
  const cols=Math.max(1,Math.min(isl.length,Math.floor(W/250)));const cw=W/cols,ch=290;const rows=Math.ceil(isl.length/cols);
  isl.forEach((s,i)=>{const r=Math.floor(i/cols),c=i%cols;const inRow=Math.min(cols,isl.length-r*cols);const off=(W-inRow*cw)/2;s.x=off+cw*(c+.5);s.y=ch*r+150;s.r=52+Math.min(36,s.count*3)});
  const H=Math.max(440,rows*ch+40);setSize(svg,W,H);
  let g=`<defs><radialGradient id="ig" cx="40%" cy="35%"><stop offset="0" stop-color="#1f5a40"/><stop offset="1" stop-color="#0f2c20"/></radialGradient></defs>`;
  const pair={};for(const l of M.links)if(l.type==='융합'){const a=M.place[l.from].f,c=M.place[l.to].f;const k=[a,c].sort().join('|');pair[k]=(pair[k]||0)+1}
  let lab='';let pi=0;
  for(const k in pair){const [a,c]=k.split('|');const A=isl.find(s=>s.id===a),C=isl.find(s=>s.id===c);if(!A||!C)continue;
    const dx=C.x-A.x,dy=C.y-A.y,dist=Math.hypot(dx,dy)||1;const sign=Math.abs(dy)<1?-Math.sign(dx||1):(pi++%2?1:-1);const kk=(Math.abs(dy)<1?50+dist*0.3:40+dist*0.16)*sign;
    const qx=(A.x+C.x)/2-dy/dist*kk,qy=(A.y+C.y)/2+dx/dist*kk*(dy===0?1:1)-(dy===0?0:0);const mx=(A.x+2*qx+C.x)/4,my=(A.y+2*qy+C.y)/4;
    g+=`<path d="M${A.x},${A.y} Q${qx},${qy} ${C.x},${C.y}" fill="none" stroke="${GOLD}" stroke-width="${Math.min(8,2+pair[k])}" stroke-dasharray="2 8" stroke-linecap="round" opacity=".8"/>`;
    lab+=`<g transform="translate(${mx},${my})"><rect x="-34" y="-13" width="68" height="26" rx="13" fill="#0c2219" stroke="${GOLD}"/><text y="5" text-anchor="middle" fill="${GOLD}" font-size="12" font-weight="700">융합 ${pair[k]}</text></g>`}
  for(const s of isl){const col=s.fresh?'#ff8a5c':TIER[Math.min(4,s.max)];const dim=hi&&![...s.ids].some(id=>hi.has(id));
    g+=`<g class="island${dim?' dim':''}" data-forest="${esc(s.id)}" tabindex="0" role="button" aria-label="${esc(s.name)} 숲 열기" transform="translate(${s.x},${s.y})">
      <circle r="${s.r+14}" fill="${col}" opacity=".07"/><circle class="isl" r="${s.r}" fill="url(#ig)" stroke="${col}" stroke-width="2.5" ${s.fresh?'stroke-dasharray="6 6"':''}/>
      <text y="-4" text-anchor="middle" fill="#fff" font-family="Gowun Batang,serif" font-weight="700" font-size="18">${esc(short(s.name,8))}</text>
      <text y="18" text-anchor="middle" fill="${col}" font-size="12.5" font-weight="700">${s.count}개${s.fresh?'':' · 최고 Lv'+s.max}</text>
      ${s.brs.slice(0,3).map((b,j)=>`<text y="${s.r+24+j*17}" text-anchor="middle" fill="#93ab9d" font-size="12.5">${esc(short(b,13))}</text>`).join('')}${s.brs.length>3?`<text y="${s.r+24+3*17}" text-anchor="middle" fill="#6f8a7b" font-size="12">외 ${s.brs.length-3}개 가지</text>`:''}</g>`}
  svg.innerHTML=g+lab;
}
function nodeSVG(V,M,id,x,y,tier,title,dim){
  const n=V.notes.find(z=>z.id===id);const col=TIER[Math.min(4,Math.max(1,tier))];
  const fz=M.links.filter(l=>l.type==='융합'&&(l.from===id||l.to===id)).map(l=>M.place[l.from===id?l.to:l.from].fname);
  return `<g class="node${dim?' dim':''}" data-id="${esc(id)}" tabindex="0" role="button" aria-label="${esc(title)} 레벨 ${tier}" transform="translate(${x},${y})">
    ${fz.length?`<circle r="31" fill="none" stroke="${GOLD}" stroke-width="2" stroke-dasharray="3 4"/>`:`<circle r="30" fill="${col}" opacity=".12"/>`}
    <circle class="ring" r="23" fill="#0f2c20" stroke="${col}" stroke-width="2.5"/>
    <text y="7" text-anchor="middle" fill="${col}" font-family="Gowun Batang,serif" font-size="${n&&n.kind==='quote'?26:n&&n.kind==='essay'?22:18}" font-weight="700">${n&&n.kind==='quote'?'“':n&&n.kind==='essay'?'¶':'✦'}</text>
    <circle cx="17" cy="-17" r="9" fill="${col}"/><text x="17" y="-13" text-anchor="middle" font-size="11" font-weight="700" fill="#0b1a13">${tier}</text>
    <text y="46" text-anchor="middle" fill="#e5f1e9" font-size="13" font-weight="500">${esc(short(title))}</text>
    ${fz.length?`<text y="62" text-anchor="middle" fill="${GOLD}" font-size="11.5">↔ ${esc(short([...new Set(fz)].join('·'),10))}</text>`:''}</g>`;
}
function drawForest(svg,M,V,W0,hi,f){
  const nb=f.branches.length;const colW=Math.max(210,Math.floor((W0-40)/nb));const pos={};let maxY=0;
  f.branches.forEach((b,i)=>{const cx=20+i*colW+colW/2;let y=116;b.cx=cx;
    const tiers=[...new Set(b.nodes.map(n=>n.tier))].sort((a,c)=>a-c);
    for(const t of tiers){const row=b.nodes.filter(n=>n.tier===t);for(let k=0;k<row.length;k+=2){const pr=row.slice(k,k+2);pr.forEach((n,j)=>{pos[n.id]={x:cx+(pr.length===2?(j?56:-56):0),y,n,b:i}});y+=112}}
    maxY=Math.max(maxY,y)});
  const W=40+colW*nb,H=Math.max(440,maxY+10);setSize(svg,W,H);
  LAY={forestId:f.id,colW,branches:f.branches.map(b=>b.id)};
  const links=M.links.filter(l=>pos[l.from]&&pos[l.to]);
  f.branches.forEach(b=>{const has=new Set(links.filter(l=>pos[l.from].b===pos[l.to].b).map(l=>l.to));const minT=Math.min(...b.nodes.map(x=>x.tier));
    b.nodes.forEach(n=>{if(has.has(n.id)||n.tier===minT)return;const prev=b.nodes.filter(x=>x.tier<n.tier).sort((a,c)=>c.tier-a.tier)[0];if(prev)links.push({from:prev.id,to:n.id,type:'발전'})})});
  const fzIds=new Set(M.links.filter(l=>l.type==='융합').flatMap(l=>[l.from,l.to]));
  let g='';
  f.branches.forEach((b,i)=>{const x0=20+i*colW;g+=`<rect x="${x0+6}" y="12" width="${colW-12}" height="${H-22}" rx="16" fill="#fff" opacity="${i%2?0.025:0.045}"/>
    <text x="${b.cx}" y="46" text-anchor="middle" fill="#e5f1e9" font-family="Gowun Batang,serif" font-weight="700" font-size="17">${esc(short(b.name,12))}</text>
    <text x="${b.cx}" y="68" text-anchor="middle" fill="#7f9c8c" font-size="12">${b.nodes.length}개 · 최고 Lv${Math.max(...b.nodes.map(n=>n.tier))}</text>`});
  for(const l of links){const a=pos[l.from],c=pos[l.to];const same=a.b===c.b;const my=(a.y+c.y)/2;const up=c.y<a.y?[c,a]:[a,c];
    const lo=fzIds.has(up[0].n.id)?70:54;const d=same?`M${up[0].x},${up[0].y+lo} C${up[0].x},${my+lo/2} ${up[1].x},${my+lo/2} ${up[1].x},${up[1].y-34}`:`M${a.x},${a.y} C${(a.x+c.x)/2},${Math.min(a.y,c.y)-50} ${(a.x+c.x)/2},${Math.min(a.y,c.y)-50} ${c.x},${c.y}`;
    const dim=hi&&!(hi.has(l.from)&&hi.has(l.to));
    g+=`<path d="${d}" fill="none" stroke="${l.type==='긴장'?'#ff8a5c':same?'#5fe0a0':'#c3ec6a'}" stroke-width="${same?3:1.6}" stroke-dasharray="${same?'':'5 6'}" opacity="${dim?0.1:same?0.75:0.5}"/>`}
  for(const id in pos){const p=pos[id];g+=nodeSVG(V,M,id,p.x,p.y,p.n.tier,p.n.title,hi&&!hi.has(id))}
  svg.innerHTML=g;
}
function drawFresh(svg,M,V,W,hi){
  const per=Math.max(1,Math.floor((W-40)/130));const rows=Math.ceil(M.fresh.length/per);const H=Math.max(440,110+rows*120);setSize(svg,W,H);
  let g=`<text x="24" y="44" fill="#ff8a5c" font-family="Gowun Batang,serif" font-weight="700" font-size="17">아직 연결 전인 기록</text><text x="24" y="68" fill="#93ab9d" font-size="13">‘가지 잇기’를 누르거나, 노드를 눌러 직접 자리를 정해 주세요.</text>`;
  M.fresh.forEach((n,i)=>{const r=Math.floor(i/per),c=i%per;g+=nodeSVG(V,M,n.id,24+65+c*130,130+r*120,1,short(n.text),hi&&!hi.has(n.id))});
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
  $('#shelfGrid').innerHTML=V.books.filter(b=>b.status!=='want').length?V.books.filter(b=>b.status!=='want').map((b,i)=>`<button class="book" data-book="${esc(b.id)}" aria-pressed="${UI.filterBook===b.id}">${coverHTML(b,i)}<div class="t">${esc(b.title)}</div><div class="a">${esc(b.author||'')} · 기록 ${V.notes.filter(n=>n.bookId===b.id).length}</div></button>`).join(''):'<p class="empty">아직 꽂힌 책이 없어요.</p>';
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
function notesText(V,list){const M=model(V);return (list||V.notes).map(n=>{const p=M.place[n.id];return `[${n.id}] (${n.kind==='quote'?'문장':n.kind==='essay'?'글(Lv4 통합)':'깨달음'}, 『${bookOf(V,n.bookId).title}』, ${n.date}${p?`, 현재 위치: ${p.fname} › ${p.bname} Lv${p.node.tier}`:''}) ${n.kind==='essay'?'제목: '+n.title+' / ':''}${n.src?'원문: “'+n.src+'” → ':''}${String(n.text).slice(0,n.kind==='essay'?500:1500)}`}).join('\n')}
const RULES=`규칙
- 숲(forest): 큰 분야(예: 주식, 바이브 코딩, 심리학, 교육). 이름은 8자 이내 한국어.
- 가지(branch): 숲 안의 세부 주제. 이름은 10자 이내. 한 가지에 비슷한 생각이 모이게.
- tier: 1=처음 만난 문장·인상, 2=이해가 깊어짐, 3=삶·일에 적용, 4=여러 생각을 통합한 자기만의 원칙.
- title: 12자 이내의 스킬 이름.
- links type: "발전"(from의 생각이 to로 자라남, 같은 가지), "연결"(같은 숲의 다른 가지끼리 통함), "긴장"(서로 다른 관점), "융합"(서로 다른 숲의 생각이 이어짐 — 가장 값진 연결이니 진짜로 통하는 것만).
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
function cleanLinks(arr){return (arr||[]).filter(l=>l&&l.from&&l.to).map(l=>({from:String(l.from),to:String(l.to),type:['발전','연결','긴장','융합'].includes(l.type)?l.type:'연결'}))}
async function growFullAI(){
  const r=await B.ai(`당신은 한 사람의 독서 기록을 게임 스킬트리(숲 → 가지 → 스킬)로 정리합니다. 아래 기록은 그가 책에서 밑줄 그은 문장과 스스로 얻은 깨달음입니다.
모든 기록 id를 정확히 한 번씩 어느 숲의 어느 가지에 넣으세요. 숲은 1~6개, 숲마다 가지 1~5개.
${RULES}
JSON만 출력: {"forests":[{"name":"","branches":[{"name":"","summary":"","nodes":[{"id":"","tier":1,"title":""}]}]}],"links":[{"from":"","to":"","type":"발전"}]}
기록:
${notesText(S)}`);
  if(!r||!Array.isArray(r.forests))throw new Error('bad');
  const ids=new Set(S.notes.map(n=>n.id));const used=new Set();
  S.tree={forests:r.forests.map(f=>({id:'f'+uid(),name:String(f.name||'숲').slice(0,24),branches:(f.branches||[]).map(b=>({id:'r'+uid(),name:String(b.name||'가지').slice(0,24),summary:String(b.summary||'').slice(0,300),
    nodes:(b.nodes||[]).filter(n=>ids.has(String(n.id))&&!used.has(String(n.id))&&used.add(String(n.id))).map(n=>({id:String(n.id),tier:Math.min(4,Math.max(1,parseInt(n.tier)||1)),title:String(n.title||'').slice(0,20)}))}))})),
    links:cleanLinks(r.links),suggestions:[]};
  ensureTree();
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

전체 기록(참고):
${notesText(S,S.notes.filter(n=>M.place[n.id]))}

새 기록:
${notesText(S,M.fresh)}
JSON만 출력: {"placements":[{"id":"","forest":"","branch":"","tier":1,"title":""}],"links":[{"from":"","to":"","type":"발전"}],"summaries":[{"forest":"","branch":"","summary":""}],"splits":[{"forest":"","branch":"","reason":"","parts":[{"name":"","ids":[""]}]}]}`);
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
  S.tree={forests:Object.entries(byBook).map(([bk,brs])=>({id:'f'+uid(),name:short(bookOf(S,bk).title,8),branches:brs})),links,suggestions:[]};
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
${notesText(V)}`,{tier:'quick'});
    if(r&&r.answer)ans={answer:String(r.answer),ids:(r.ids||[]).map(String).filter(id=>V.notes.some(n=>n.id===id)),next:String(r.next||'')}}catch(e){console.error(e)}}
  if(!ans){const qb=bigr(q);const M=model(V);const sc=V.notes.map(n=>{const p=M.place[n.id];const extra=p?' '+p.fname+' '+p.bname+' '+p.node.title:'';return [n,sim(qb,bigr(n.text+extra))+((n.text+extra).includes(q)?1:0)]}).filter(x=>x[1]>0.03).sort((a,b)=>b[1]-a[1]);
    ans={answer:sc.length?`「${q}」와 겹치는 표현이 있는 기록 ${sc.length}개를 찾았어요.`:`「${q}」와 관련된 기록을 아직 찾지 못했어요.`,ids:sc.map(x=>x[0].id),next:''}}
  UI.highlight=ans.ids.length?ans.ids:null;drawTree();
  out.innerHTML=`<p class="lead">${esc(ans.answer)}</p>${ans.next?`<p class="hint" style="margin:-4px 0 16px">더 생각해 보기: ${esc(ans.next)}</p>`:''}
  <div class="notes">${ans.ids.map(id=>{const n=V.notes.find(x=>x.id===id);const p=model(V).place[id];return `<button class="note" data-open="${esc(id)}"><span class="kind ${n.kind==='quote'?'q':''}">${n.kind==='quote'?'문장':n.kind==='essay'?'글':'깨달음'}${p?' · '+esc(p.fname)+' › '+esc(p.bname):''}</span><p>${esc(n.text)}</p><small>『${esc(bookOf(V,n.bookId).title)}』 · ${esc(n.date)}</small></button>`}).join('')}</div>
  ${UI.highlight?'<button class="btn ghost" style="margin-top:14px" data-clear>트리 강조 해제</button>':''}`;
}

/* =========================================================
   기록 자세히 (서랍)
   ========================================================= */
function openNote(id){
  const V=view();const n=V.notes.find(x=>x.id===id);if(!n)return;const M=model(V);const P=M.place[id];
  const bi=V.books.findIndex(b=>b.id===n.bookId);const b=bookOf(V,n.bookId);
  const rel=M.links.filter(l=>l.from===id||l.to===id).map(l=>{const o=l.from===id?l.to:l.from;const on=V.notes.find(x=>x.id===o);const op=M.place[o];
    const dir=l.type==='발전'?(l.from===id?'→ 이어서 발전':'← 여기서 출발'):l.type==='긴장'?'↔ 다른 관점':l.type==='융합'?`↔ 융합 · ${op?op.fname:''} 숲`:'↔ 비슷한 생각';
    return on?`<li><button data-open="${esc(o)}"><b class="${l.type==='융합'?'fz':''}">${esc(dir)}</b><br>${esc(on.text)}</button></li>`:''}).join('');
  const T=S.tree||{forests:[]};
  const locOpts=T.forests.flatMap(f=>f.branches.map(br=>`<option value="${esc(f.id+'|'+br.id)}"${P&&P.b===br.id?' selected':''}>${esc(f.name)} › ${esc(br.name)}</option>`)).join('');
  const canEdit=!isDemo();
  $('#drawer').innerHTML=`<button class="btn ghost close" data-close>닫기</button>
    <span class="kind ${n.kind==='quote'?'q':''}">${n.kind==='quote'?'밑줄 그은 문장':n.kind==='essay'?'나의 글 · '+(FORMAT[n.format]||'글'):'나의 깨달음'}</span>
    ${P?`<h2 style="margin-top:10px">${esc(P.node.title)} <small style="font-size:15px;color:var(--leaf)">Lv${P.node.tier}</small></h2><p class="hint">${esc(P.fname)} › ${esc(P.bname)}</p>`:'<p class="hint" style="margin-top:12px">아직 연결 전</p>'}
    ${n.src?`<p class="src">“${esc(n.src)}”</p>`:''}
    ${n.kind==='essay'?`<h3 class="serif" style="font-size:20px;margin:10px 0 0">${esc(n.title||'')}</h3><div class="essay">${esc(n.text)}</div>`:`<p class="quote">${esc(n.text)}</p>`}
    <button class="btn ghost" data-card-note="${esc(id)}">공유 카드 만들기</button>
    <div class="meta">${coverHTML(b,Math.max(0,bi))}<div><b>${esc(b.title)}</b><br><span class="hint" style="margin:0">${esc(b.author||'')} · ${esc(n.date||'')}${n.loc&&n.loc.page?' · '+esc(n.loc.page)+'쪽':''}</span></div></div>
    ${n.loc&&(n.loc.cfi||n.loc.type==='pdf')?`<button class="btn ghost" data-goto="${esc(id)}">책에서 이 위치 열기</button>`:''}
    <h3 style="font-size:16px;margin:22px 0 0">이어진 생각</h3>${rel?`<ul class="rel">${rel}</ul>`:'<p class="empty">아직 연결된 기록이 없어요.</p>'}
    ${canEdit?`<h3 style="font-size:16px;margin:24px 0 0">자리와 레벨 바꾸기</h3>
    <label for="eLoc">숲 › 가지</label><select id="eLoc">${P?'':'<option value="">선택하세요</option>'}${locOpts}<option value="__new">새 숲·가지 만들기…</option></select>
    <div id="eNew" hidden class="grid2"><div><label for="eF">숲 이름</label><input id="eF" list="eFl"><datalist id="eFl">${T.forests.map(f=>`<option value="${esc(f.name)}">`).join('')}</datalist></div><div><label for="eB">가지 이름</label><input id="eB"></div></div>
    <div class="grid2"><div><label for="eTitle">스킬 이름</label><input id="eTitle" maxlength="20" value="${esc(P?P.node.title:short(n.text,10))}"></div>
    <div><label for="eTier">레벨</label><select id="eTier">${[1,2,3,4].map(t=>`<option value="${t}"${(P?P.node.tier:1)===t?' selected':''}>Lv${t}</option>`).join('')}</select></div></div>
    <button class="btn wide" data-edit="${esc(id)}">저장</button>
    <button class="btn ghost" style="margin-top:14px" data-del="${esc(id)}">이 기록 지우기</button>`:''}`;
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
  const draw=()=>{const xs=splitPasted($('#pText').value,mode);$('#pCands').innerHTML=xs.length?xs.map((s,i)=>`<label class="cand"><input type="checkbox" checked data-i="${i}"><span>${esc(s)}</span></label>`).join(''):'<p class="hint">붙여넣으면 여기에 문장이 나뉘어 보여요.</p>';$('#pCands').dataset.items=JSON.stringify(xs)};
  $('#pText').oninput=draw;$('#pmB').onclick=()=>{mode='blank';$('#pmB').setAttribute('aria-pressed',true);$('#pmL').setAttribute('aria-pressed',false);draw()};$('#pmL').onclick=()=>{mode='line';$('#pmL').setAttribute('aria-pressed',true);$('#pmB').setAttribute('aria-pressed',false);draw()};draw();
  $('#pSave').onclick=async()=>{const xs=JSON.parse($('#pCands').dataset.items||'[]');const pick=[...$('#pCands').querySelectorAll('input:checked')].map(c=>xs[+c.dataset.i]);if(!pick.length){toast('저장할 문장을 골라 주세요.');return}
    const bk=await resolveBook('pBook');if(!bk){toast('책을 골라 주세요.');return}closeModal();for(const t of pick)await addNote({bookId:bk,kind:'quote',text:t});toast(`문장 ${pick.length}개를 저장했어요.`)};
}
async function pagePhoto(file){
  if(!B.canImages()){toast('사진 인식은 AI가 켜져 있을 때 쓸 수 있어요.');return}
  toast('밑줄 친 문장을 찾는 중…');let r;
  try{const blob=await shrink(file,1600,1600,true);r=await B.ai(`이 사진은 사람이 읽고 있는 책의 한 페이지입니다. 펜·연필·형광펜으로 밑줄을 긋거나 표시(동그라미, 괄호, 형광)한 문장만 찾아 페이지에 인쇄된 그대로 옮겨 적으세요. 표시가 없으면 빈 배열로 두세요.
JSON만 출력: {"sentences":["..."],"page":"보이면 쪽 번호, 없으면 빈 문자열"}`,{images:[blob],tier:'default'})}catch(e){console.error(e);toast('사진을 읽지 못했어요. 다시 찍어 주세요.');return}
  const xs=(r&&r.sentences||[]).map(String).filter(s=>s.trim());
  openModal(`<h2 class="h3">사진에서 찾은 밑줄</h2>${xs.length?'<p class="hint">틀린 글자는 고쳐서 저장하세요.</p>':'<p class="hint">밑줄 표시를 찾지 못했어요. 문장을 직접 적어도 돼요.</p>'}
    <label for="phBook">어느 책인가요?</label>${bookSelect('phBook',$('#fBook').value)}
    <div class="cands">${(xs.length?xs:['']).map((s,i)=>`<label class="cand"><input type="checkbox" checked data-i="${i}"><textarea data-t="${i}" style="min-height:70px">${esc(s)}</textarea></label>`).join('')}</div>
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
JSON만 출력: {"title":"","author":""}`,{images:[blob],tier:'quick'});
    if(r&&r.title){$('#bTitle').value=String(r.title).slice(0,100);$('#bAuthor').value=String(r.author||'').slice(0,60);toast('제목을 읽었어요. 확인하고 책 꽂기를 눌러 주세요.');if(B.coverSearch)coverSearch(r.title)}
    else toast('제목을 읽지 못했어요. 직접 적어 주세요.')}catch(e){toast('제목을 읽지 못했어요. 직접 적어 주세요.')}
}
async function coverSearch(q){
  q=String(q||$('#bTitle').value).trim();if(!q){toast('제목을 먼저 적어 주세요.');$('#bTitle').focus();return}
  if(!B.coverSearch)return;$('#coverResults').innerHTML='<p class="hint">찾는 중…</p>';
  try{const xs=await B.coverSearch(q);$('#coverResults').innerHTML=xs.length?xs.slice(0,8).map((x,i)=>`<button type="button" data-cover="${i}">${imgOK(x.thumbnail)?`<img src="${esc(x.thumbnail)}" alt="">`:'<img alt="">'}<b>${esc(short(x.title,18))}</b><br><span class="hint">${esc(short((x.authors||[]).join(', '),14))} · ${esc(x.publisher||'')}</span></button>`).join(''):'<p class="hint">검색 결과가 없어요.</p>';
    $('#coverResults').dataset.items=JSON.stringify(xs.slice(0,8))}catch(e){$('#coverResults').innerHTML='<p class="hint">표지 검색에 실패했어요.</p>'}
}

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
  const {text,loc}=R.sel;const L=loc.type==='pdf'?{type:'pdf',page:loc.page}:loc;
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

/* =========================================================
   이벤트
   ========================================================= */
$('#kQ').onclick=()=>setKind('quote');$('#kI').onclick=()=>setKind('insight');
$('#save').onclick=async()=>{const t=$('#fText').value.trim();const bk=$('#fBook').value;
  if(!bk){toast('먼저 서재에 책을 꽂아 주세요.');$('#bTitle').focus();return}if(!t){$('#fText').focus();return}
  $('#fText').value='';await addNote({bookId:bk,kind:UI.kind,text:t});toast('기록했어요. ‘가지 잇기’로 숲에 끼워 넣어 보세요.')};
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
  else if(d.del){const id=d.del;S.notes=S.notes.filter(n=>n.id!==id);$('#drawer').classList.remove('open');render();await B.del('note',id);toast('기록을 지웠어요.')}
  else if(d.book){UI.filterBook=UI.filterBook===d.book?null:d.book;UI.highlight=null;render();if(UI.filterBook)$('.board').scrollIntoView({behavior:'smooth',block:'center'})}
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
svg.addEventListener('pointermove',e=>{if(!drag||UI.view==='fresh'||UI.view==='map'||isDemo())return;const dx=e.clientX-drag.x0,dy=e.clientY-drag.y0;if(!drag.moved&&Math.hypot(dx,dy)<8)return;
  if(!drag.moved){drag.moved=true;try{svg.setPointerCapture(drag.pid)}catch(err){}drag.g.classList.add('dragging');svg.appendChild(drag.g)}drag.g.setAttribute('transform',`${drag.base} translate(${dx},${dy})`)});
svg.addEventListener('pointerup',e=>{if(!drag)return;const d=drag;drag=null;if(!d.moved){openNote(d.id);return}
  const x=e.clientX-svg.getBoundingClientRect().left;const i=Math.floor((x-20)/LAY.colW);const bid=LAY.branches[i];const P=model(S).place[d.id];
  if(bid&&P&&bid!==P.b){moveNote(d.id,LAY.forestId,bid);toast('다른 가지로 옮겼어요.')}else drawTree()});
svg.addEventListener('pointercancel',()=>{if(drag&&drag.moved)drawTree();drag=null});
const ro=new ResizeObserver(()=>{clearTimeout(ro.t);ro.t=setTimeout(drawTree,80)});ro.observe($('#treeWrap'));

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
${noteLines(ns)}`,{tier:'default'})}catch(e){console.error(e)}}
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
${body}`,{tier:'default'});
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
이미 읽은/담은 책: ${S.books.map(b=>b.title).join(', ')}`,{tier:'default'});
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
  return {k,ns,books:new Set(ns.map(n=>n.bookId)).size,newF,lvl,fz,essays,weeks,M,V};
}
function renderReport(){
  const k=curMonth();const D=reportData(k);const [y,m]=k.split('-');$('#rpTitle').textContent=`${y}년 ${+m}월 성장`;
  const kp=[['기록',D.ns.length],['읽은 책',D.books],['새 숲',D.newF.length],['Lv3 이상',D.lvl.length],['융합',D.fz.length],['글',D.essays.length]];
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
${notesText(S,D.ns)}`,{tier:'quick'});$('#rpAIText').textContent=String(r&&r.text||'')}catch(e){$('#rpAIText').textContent='돌아보기를 받지 못했어요.'}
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
    const kp=[['기록',D.ns.length],['읽은 책',D.books],['새 숲',D.newF.length],['Lv3 이상',D.lvl.length],['융합',D.fz.length],['글',D.essays.length]];
    kp.forEach(([t,v],i)=>{const cx=90+(i%2)*460,cy=360+Math.floor(i/2)*230;x.fillStyle='#ffffff0d';x.beginPath();x.roundRect(cx,cy,420,190,24);x.fill();x.fillStyle=['#5fe0a0','#c3ec6a','#ff8a5c','#fff3d6','#ffd27a','#5fe0a0'][i];x.font=`700 88px ${SER}`;x.fillText(String(v),cx+36,cy+110);x.fillStyle='#93ab9d';x.font=`400 32px ${SAN}`;x.fillText(t,cx+36,cy+160)});
    if(D.newF.length){x.fillStyle='#e5f1e9';x.font=`400 34px ${SER}`;x.fillText(('새 숲: '+D.newF.map(f=>f.name).join(', ')).slice(0,34),90,1100)}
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

/* PWA · 공유받기 (배포판) */
try{if('serviceWorker' in navigator&&location.protocol==='https:'&&CFG.supabaseUrl)navigator.serviceWorker.register('sw.js').catch(()=>{})}catch(e){}

/* 시작 */
let handled=false;
setKind('insight');render();
B.init(d=>{S={books:d.books||[],notes:d.notes||[],tree:d.tree||null};if(S.tree&&!S.tree.forests&&Array.isArray(S.tree.branches)){S.tree={forests:[{id:'f'+uid(),name:'내 숲',branches:S.tree.branches}],links:S.tree.links||[],updated:S.tree.updated};}if(S.tree)ensureTree();render();
  if(!handled){handled=true;try{const q=new URLSearchParams(location.search);const text=[q.get('text'),q.get('url')&&!/^https?:/.test(q.get('url'))?q.get('url'):''].filter(Boolean).join('\n');if(text){openPaste(text,q.get('title')||'');history.replaceState(null,'',location.pathname)}}catch(e){}}}).catch(e=>{console.error(e);toast('저장소를 여는 중 문제가 생겼어요.')});
}
