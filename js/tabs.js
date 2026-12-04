'use strict';
/* =========================================================
   탭(숲·서재·읽기·글쓰기·모임·발견·나)과 낮·밤 테마
   ========================================================= */
const TABS=['forest','shelf','read','write','group','discover','me'];
let curTab='forest';
function showTab(name,opts={}){
  if(!TABS.includes(name))name='forest';
  const changed=name!==curTab;curTab=name;
  document.querySelectorAll('.panel').forEach(p=>{p.hidden=p.dataset.panel!==name});
  document.querySelectorAll('[data-tab]').forEach(a=>{const on=a.dataset.tab===name;a.classList.toggle('on',on);if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
  if(location.hash!=='#'+name){try{history.replaceState(null,'','#'+name)}catch(e){location.hash=name}}
  if(changed&&!opts.keepScroll)window.scrollTo({top:0});
  if(name==='forest')requestAnimationFrame(()=>drawTree());
  if(name==='me'&&typeof renderUsage==='function'&&B.name==='supabase'){/* 사용량은 버튼으로 */}
  document.dispatchEvent(new CustomEvent('tabchange',{detail:name}));
}
/** 다른 탭에 있는 요소로 이동: 그 탭을 열고 요소를 보여 줌 */
function goTo(sel,block='start'){const el=typeof sel==='string'?$(sel):sel;if(!el)return;const p=el.closest('.panel');if(p)showTab(p.dataset.panel,{keepScroll:true});requestAnimationFrame(()=>el.scrollIntoView({behavior:'smooth',block}))}
document.addEventListener('click',e=>{const a=e.target.closest('a[data-tab]');if(!a)return;e.preventDefault();showTab(a.dataset.tab)});
window.addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(TABS.includes(h)&&h!==curTab)showTab(h)});

/* ---------- 테마: 자동 / 낮(종이) / 밤(숲) ---------- */
function themePref(){try{return localStorage.getItem('rst-theme')||'auto'}catch(e){return 'auto'}}
const hostTheme=document.documentElement.getAttribute('data-theme');
function applyTheme(p){
  const root=document.documentElement;
  if(p==='light'||p==='dark')root.setAttribute('data-theme',p);else if(hostTheme)root.setAttribute('data-theme',hostTheme);else root.removeAttribute('data-theme');
  document.querySelectorAll('[data-theme-set]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.themeSet===p));
  requestAnimationFrame(()=>{if(typeof drawTree==='function')drawTree()});
}
function isDark(){const t=document.documentElement.getAttribute('data-theme');if(t==='dark')return true;if(t==='light')return false;return window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches}
document.addEventListener('click',e=>{const b=e.target.closest('[data-theme-set]');if(!b)return;try{localStorage.setItem('rst-theme',b.dataset.themeSet)}catch(err){}applyTheme(b.dataset.themeSet)});
try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{if(themePref()==='auto')drawTree()})}catch(e){}
new MutationObserver(()=>{clearTimeout(applyTheme.t);applyTheme.t=setTimeout(()=>drawTree(),50)}).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
applyTheme(themePref());
showTab((location.hash.slice(1)&&TABS.includes(location.hash.slice(1)))?location.hash.slice(1):'forest',{keepScroll:true});
