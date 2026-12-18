'use strict';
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
      const redirect=location.origin+location.pathname;
      const authErr=m=>/Invalid login credentials/i.test(m)?'이메일이나 비밀번호가 맞지 않아요. 아직 비밀번호를 만들지 않았다면 ‘메일 링크 받기’로 들어온 뒤 ‘나’ 탭에서 만들어 주세요.':/Email not confirmed/i.test(m)?'가입 확인 메일의 링크를 먼저 눌러 주세요.':/already registered/i.test(m)?'이미 가입된 이메일이에요. 로그인을 눌러 주세요.':/Password should be/i.test(m)?'비밀번호를 더 길게 만들어 주세요(8자 이상).':m;
      const loginUI=()=>{$('#login').hidden=false;const em=$('#loginEmail'),pw=$('#loginPw'),lb=$('#loginBtn'),kb=$('#linkBtn'),sb2=$('#signupBtn');
        try{em.value=localStorage.getItem('rst-email')||''}catch(e){}
        const remember=()=>{try{localStorage.setItem('rst-email',em.value.trim())}catch(e){}};
        $('#loginForm').onsubmit=async e=>{e.preventDefault();if(lb.disabled)return;if(!pw.value){toast('비밀번호를 적거나, 비밀번호가 없으면 ‘메일 링크 받기’를 눌러 주세요.');pw.focus();return}
          lb.disabled=true;remember();const {error}=await sb.auth.signInWithPassword({email:em.value.trim(),password:pw.value});lb.disabled=false;if(error){toast(authErr(error.message));return}};
        sb2.onclick=async()=>{if(!em.checkValidity()||pw.value.length<8){toast('이메일과 8자 이상 비밀번호를 적고 눌러 주세요.');(pw.value.length<8?pw:em).focus();return}
          sb2.disabled=true;remember();const {data,error}=await sb.auth.signUp({email:em.value.trim(),password:pw.value,options:{emailRedirectTo:redirect}});sb2.disabled=false;
          if(error){toast(authErr(error.message));return}if(!data.session)toast('가입 확인 메일을 보냈어요. 메일의 링크를 한 번 누르면 다음부터는 비밀번호로 들어올 수 있어요.')};
        kb.onclick=async()=>{if(!em.checkValidity()){toast('이메일 주소를 먼저 적어 주세요.');em.focus();return}if(kb.disabled)return;kb.disabled=true;remember();
          const {error}=await sb.auth.signInWithOtp({email:em.value.trim(),options:{emailRedirectTo:redirect}});
          const wait=error&&/after (\d+) seconds/.exec(error.message);if(error&&!wait){toast('링크를 보내지 못했어요: '+error.message);kb.disabled=false;return}
          toast(wait?'방금 보낸 링크가 있어요. 메일함(스팸함 포함)을 먼저 확인해 주세요.':'메일함에서 로그인 링크를 눌러 주세요. 스팸함도 확인해 보세요.');
          let n=wait?+wait[1]:60;const tick=()=>{if(n<=0){kb.disabled=false;kb.textContent='비밀번호 없이 메일 링크 받기';return}kb.textContent=`다시 보내기 ${n--}초`;setTimeout(tick,1000)};tick()}};
      const accountUI=()=>{const band=$('#accountBand');if(!band)return;band.hidden=false;$('#accEmail').textContent=user.email+' 로 로그인했어요.';$('#pwUser').value=user.email;
        $('#pwForm').onsubmit=async e=>{e.preventDefault();const a=$('#pwNew').value,b=$('#pwNew2').value;if(a!==b){toast('두 비밀번호가 달라요.');return}
          const btn=$('#pwForm .btn');btn.disabled=true;const {error}=await sb.auth.updateUser({password:a});btn.disabled=false;
          if(error){toast(/same.*old|different from the old/i.test(error.message)?'지금 비밀번호와 같아요.':/reauth|recent/i.test(error.message)?'보안을 위해 메일 링크로 다시 로그인한 뒤 바꿔 주세요.':'저장하지 못했어요: '+authErr(error.message));return}
          $('#pwNew').value=$('#pwNew2').value='';toast('비밀번호를 저장했어요. 다음부터 이메일과 비밀번호로 들어오세요.')};
        $('#logoutBtn').onclick=async()=>{await sb.auth.signOut();location.reload()}};
      const {data:{session}}=await sb.auth.getSession();
      sb.auth.onAuthStateChange((ev,s)=>{if(s&&!user)location.reload()});
      if(!session){loginUI();return}
      user=session.user;accountUI();
      const {data,error}=await sb.from('rst_items').select('type,data').eq('user_id',user.id);
      if(error){toast('불러오기 실패: '+error.message);return}
      const books=[],notes=[];let tree=null;
      for(const r of data){if(r.type==='book')books.push(r.data);else if(r.type==='note')notes.push(r.data);else if(r.type==='tree')tree=r.data}
      books.sort((a,b)=>a.id.localeCompare(b.id));notes.sort((a,b)=>a.id.localeCompare(b.id));cb({books,notes,tree});
      // 다른 기기의 변경을 실시간으로 받기
      sb.channel('rst-'+user.id).on('postgres_changes',{event:'*',schema:'public',table:'rst_items',filter:'user_id=eq.'+user.id},p=>remoteChange(p)).subscribe();
      document.addEventListener('visibilitychange',async()=>{if(document.visibilityState!=='visible')return;const {data}=await sb.from('rst_items').select('data').eq('user_id',user.id).eq('id','tree').maybeSingle();if(data&&data.data)remoteChange({eventType:'UPDATE',new:{type:'tree',id:'tree',data:data.data}})});
    },
    async put(kind,o){if(kind==='tree'&&user)return this.saveTree(o);if(!user){toast('로그인해야 저장돼요. 위쪽에서 로그인 링크를 받아 주세요.');$('#login').scrollIntoView({behavior:'smooth'});return}const {error}=await sb.from('rst_items').upsert({user_id:user.id,id:kind==='tree'?'tree':o.id,type:kind,data:o,updated_at:new Date().toISOString()});if(error){toast('저장 실패: '+error.message);throw error}},
    async del(kind,id){if(user)await sb.from('rst_items').delete().eq('user_id',user.id).eq('id',id)},
    // 트리는 버전(rev)을 확인하며 저장: 다른 기기가 먼저 바꿨으면 덮어쓰지 않고 최신을 불러옴
    async saveTree(t){const base=t.rev||0;const data={...t,rev:base+1};const {data:r,error}=await sb.rpc('rst_save_tree',{p_base:base,p_data:data});
      if(error){toast('트리 저장 실패: '+error.message);throw error}
      if(r&&r.ok){t.rev=base+1;return}
      if(r&&r.data){S.tree=r.data;ensureTree();render();toast('다른 기기에서 먼저 바뀐 트리를 불러왔어요. 방금 한 변경을 한 번 더 해 주세요.')}},
    async usage(){const d=new Date();const from=new Date(d.getFullYear(),d.getMonth(),1).toISOString();const {data,error}=await sb.from('rst_usage').select('feature,model,input_tokens,output_tokens,at').eq('user_id',user.id).gte('at',from).limit(5000);if(error)throw error;return data||[]},
    async upload(blob,name='file'){const path=user.id+'/'+uid()+'-'+String(name).replace(/[^\w.-]/g,'_');const {error}=await sb.storage.from('rst-files').upload(path,blob,{contentType:blob.type||'application/octet-stream'});if(error)throw error;return 'sb:'+path},
    async fetchFile(ref){if(!ref.startsWith('sb:'))return (await fetch(ref)).blob();const {data,error}=await sb.storage.from('rst-files').download(ref.slice(3));if(error)throw error;return data},
    canAI:()=>!!user,canImages:()=>!!user,
    async ai(prompt,o={}){const images=await Promise.all((o.images||[]).map(blobToB64));const {data,error}=await sb.functions.invoke('rst-ai',{body:{prompt,images,tier:o.tier||'default',feature:o.feature||''}});if(error)throw error;return parseJSON(data.text)},
    async coverSearch(q){const {data,error}=await sb.functions.invoke('rst-book-search',{body:{query:q}});if(error)throw error;return data.books||[]},
    me:()=>user&&user.id,
    // 독서 모임: 회원만 읽고 쓸 수 있게 데이터베이스 규칙(RLS)으로 막혀 있음
    grp:{
      async list(){const {data,error}=await sb.from('rst_group_members').select('nickname,role,joined_at,rst_groups(*)').eq('user_id',user.id).order('joined_at',{ascending:false});if(error)throw error;return (data||[]).filter(r=>r.rst_groups).map(r=>({...r.rst_groups,myNick:r.nickname,myRole:r.role}))},
      async create(o){const {data,error}=await sb.rpc('rst_create_group',{p_name:o.name,p_book_title:o.title,p_book_author:o.author||'',p_cover:o.cover||'',p_nickname:o.nick});if(error)throw error;return data},
      async join(code,nick){const {data,error}=await sb.rpc('rst_join_group',{p_code:code,p_nickname:nick});if(error)throw error;return data},
      async load(gid){const [g,m,p]=await Promise.all([sb.from('rst_groups').select('*').eq('id',gid).single(),sb.from('rst_group_members').select('user_id,nickname,role,joined_at').eq('group_id',gid).order('joined_at'),sb.from('rst_group_posts').select('*').eq('group_id',gid).order('created_at').limit(500)]);
        for(const r of [g,m,p])if(r.error)throw r.error;const ids=p.data.map(x=>x.id);let likes=[];
        for(let i=0;i<ids.length;i+=100){const {data,error}=await sb.from('rst_group_likes').select('post_id,user_id').in('post_id',ids.slice(i,i+100));if(error)throw error;likes=likes.concat(data||[])}
        return {group:g.data,members:m.data||[],posts:p.data||[],likes}},
      async post(gid,o){const {data,error}=await sb.from('rst_group_posts').insert({group_id:gid,kind:o.kind,text:o.text,page:o.page||''}).select().single();if(error)throw error;return data},
      async delPost(id){const {error}=await sb.from('rst_group_posts').delete().eq('id',id);if(error)throw error},
      async like(pid,on){const q=on?sb.from('rst_group_likes').insert({post_id:pid}):sb.from('rst_group_likes').delete().eq('post_id',pid).eq('user_id',user.id);const {error}=await q;if(error&&error.code!=='23505')throw error},
      async setSummary(gid,s){const {error}=await sb.rpc('rst_set_group_summary',{p_group:gid,p_summary:s});if(error)throw error},
      async leave(gid){const {error}=await sb.from('rst_group_members').delete().eq('group_id',gid).eq('user_id',user.id);if(error)throw error},
      async remove(gid){const {error}=await sb.from('rst_groups').delete().eq('id',gid);if(error)throw error},
      subscribe(gid,cb){const ch=sb.channel('grp-'+gid+'-'+uid()).on('postgres_changes',{event:'*',schema:'public',table:'rst_group_posts',filter:'group_id=eq.'+gid},cb).on('postgres_changes',{event:'*',schema:'public',table:'rst_group_likes'},cb).subscribe();return ()=>{try{sb.removeChannel(ch)}catch(e){}}}
    }};
}

const B=CFG.supabaseUrl&&CFG.supabaseAnonKey?supaBackend():(window.claude&&typeof claude.use==='function')?artifactBackend():Local;
const saveBook=b=>B.put('book',b),saveNote=n=>B.put('note',n),saveTree=()=>{S.tree.updated=S.tree.updated||today();return B.put('tree',S.tree)};


/* 다른 기기에서 온 변경 반영 (같은 기기의 저장 메아리는 내용이 같아서 그대로 지나감) */
let remoteT=null;
const stable=v=>Array.isArray(v)?'['+v.map(stable).join(',')+']':v&&typeof v==='object'?'{'+Object.keys(v).filter(k=>v[k]!==undefined).sort().map(k=>JSON.stringify(k)+':'+stable(v[k])).join(',')+'}':JSON.stringify(v);
function remoteChange(p){
  const row=p.new&&p.new.id?p.new:null;const old=p.old||{};let changed=false;
  if(p.eventType==='DELETE'){const id=old.id;if(!id)return;const a=S.notes.length+S.books.length;S.notes=S.notes.filter(n=>n.id!==id);S.books=S.books.filter(b=>b.id!==id);changed=a!==S.notes.length+S.books.length}
  else if(row){const d=row.data;if(!d)return;
    if(row.type==='tree'){if((d.rev||0)<=((S.tree&&S.tree.rev)||0))return;S.tree=d;ensureTree();changed=true}
    else{const arr=row.type==='book'?S.books:S.notes;const i=arr.findIndex(x=>x.id===d.id);if(i>=0){if(stable(arr[i])===stable(d))return;arr[i]=d}else arr.push(d);changed=true}}
  if(!changed)return;clearTimeout(remoteT);remoteT=setTimeout(()=>{render();toast('다른 기기의 변경을 반영했어요.')},300);
}
