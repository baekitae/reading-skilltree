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

