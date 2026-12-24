import {initializeApp} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import {getAuth,GoogleAuthProvider,signInWithPopup,signInWithCredential,onAuthStateChanged,signOut,deleteUser} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import {initializeFirestore,persistentLocalCache,persistentMultipleTabManager,doc,collection,query,where,orderBy,limit,onSnapshot,getDoc,getDocs,setDoc,updateDoc,deleteDoc,addDoc,writeBatch,serverTimestamp,increment,arrayUnion,arrayRemove,deleteField,getCountFromServer} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import {enc,dec,isM,norm,lang,N,LV,tier,reply,lvUp,EN,KO} from './morse.js';

const CFG={apiKey:'AIzaSyDkVwFLo5yiPvbtToEFGErRRLI1cxdG17Y',authDomain:'morse-talk-68e78.firebaseapp.com',projectId:'morse-talk-68e78',storageBucket:'morse-talk-68e78.firebasestorage.app',messagingSenderId:'420842936326',appId:'1:420842936326:web:1e3af3b11b21b608324b87'},fb=initializeApp(CFG);
/* 안드로이드 앱(APK)에서 열렸을 때만 있는 연결 통로 */
const APP=window.MorseApp||null,HAND=new URLSearchParams(location.search).get('app');
if(APP){Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>APP.copy(t)}});Object.defineProperty(navigator,'share',{value:async o=>APP.share((o.text||'')+' '+(o.url||''))})}
const auth=getAuth(fb),db=initializeFirestore(fb,{localCache:persistentLocalCache({tabManager:persistentMultipleTabManager()})});
const D=(...p)=>doc(db,...p),C=(...p)=>collection(db,...p),now=serverTimestamp;

/* ───── 공용 도구 ───── */
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"'`]/g,c=>'&#'+c.charCodeAt(0)+';');
const ms=t=>t?(t.toMillis?t.toMillis():+t):Date.now(),rnd=()=>Math.random().toString(36).slice(2,9),wait=t=>new Promise(r=>setTimeout(r,t));
const tm=t=>new Date(ms(t)).toLocaleTimeString('ko-KR',{hour:'numeric',minute:'2-digit'});
const dy=t=>new Date(ms(t)).toLocaleDateString('ko-KR',{month:'long',day:'numeric',weekday:'short'});
const when=t=>dy(t)===dy(Date.now())?tm(t):new Date(ms(t)).toLocaleDateString('ko-KR',{month:'numeric',day:'numeric'});
const ago=t=>{const m=(Date.now()-ms(t))/6e4|0;return m<1?'방금 전':m<60?m+'분 전':m<1440?(m/60|0)+'시간 전':(m/1440|0)+'일 전'};
function tt(s,f){const e=document.createElement('div');e.textContent=s;if(f){e.style.cursor='pointer';e.onclick=()=>{e.remove();f()}}$('#tt').append(e);while($('#tt').children.length>3)$('#tt').firstChild.remove();setTimeout(()=>e.remove(),3600)}
function fail(e){console.error(e);const c=e?.code||'';tt(/permission-denied/.test(c)?'권한이 없어서 할 수 없습니다':/resource-exhausted/.test(c)?'오늘 무료 사용량을 다 썼습니다. 내일 다시 시도해 주세요':/unavailable|network/.test(c)?'인터넷 연결을 확인해 주세요':'문제가 생겼습니다. 다시 시도해 주세요')}
function md(html,lock,focus){const e=document.createElement('div');e.className='md';e.dataset.lock=lock?1:'';e.innerHTML='<div role="dialog" aria-modal="true">'+html+'</div>';e.close=()=>{e.remove();e.onclose?.()};
  e.addEventListener('click',x=>{if(x.target===e&&!lock||x.target.closest('[data-x]'))e.close()});document.body.append(e);if(focus||matchMedia('(hover:hover)').matches)e.querySelector('input:not([type=file]):not([type=range]):not([type=checkbox]),textarea')?.focus({preventScroll:true});return e}
const ask=(msg,ok='확인',bad)=>new Promise(r=>{let v=false;const e=md(`<p>${esc(msg)}</p><div class="bt"><button data-x>취소</button><button class="${bad?'dan':'pri'}" data-ok>${esc(ok)}</button></div>`);e.querySelector('[data-ok]').onclick=()=>{v=true;e.close()};e.onclose=()=>r(v)});
const inp=(title,o={})=>new Promise(r=>{let v=null;const e=md(`<h3>${esc(title)}</h3>${o.sub?`<p class="mu">${esc(o.sub)}</p>`:''}<input maxlength="${o.max||100}" placeholder="${esc(o.ph||'')}" value="${esc(o.val||'')}"><div class="bt"><button data-x>취소</button><button class="pri" data-ok>${esc(o.ok||'확인')}</button></div>`,0,1),i=e.querySelector('input');e.querySelector('[data-ok]').onclick=()=>{v=i.value.trim();e.close()};i.onkeydown=k=>{if(k.key==='Enter'&&!k.isComposing){v=i.value.trim();e.close()}};e.onclose=()=>r(v)});
const NICK=/^[가-힣A-Za-z0-9_]{2,12}$/,EMO=['😎','🦊','🐼','🚀','👾','🌟','🎧','🐙','🦆','🐟','🐱','🐶','🐰','🐸','🦉','🌙'];

/* ───── 이 기기 설정 ───── */
const S={dark:1,nt:1,fx:1,snd:1,flash:0,vib:0,autoMe:1,autoRx:1,bg:1,vol:.6,wpm:15,hz:650,lg:'ko',mute:{},pin:{},seen:{},hideN:''};
try{Object.assign(S,JSON.parse(localStorage.mt2||'{}'))}catch{}
const sv=()=>{try{localStorage.mt2=JSON.stringify(S)}catch{}};
const theme=()=>{document.documentElement.dataset.theme=S.dark?'dark':'light';$('meta[name=theme-color]').content=S.dark?'#050b1a':'#eef4ff'};theme();

/* ───── 상태 ───── */
let U=null,uid='',email='',role='',ME=null,AI=null,CF={},tab='chats',flt='',cur=null,npc=null,page='',subs=[],msgSub=null,msgs=[],lim=40,re=null,RI={};
const P=new Map(),R=new Map(),F=new Map(),BL=new Set();
let NS={af:{},mem:{},ev:{},nm:'',ch:{},un:{}};
const sub=(q,f)=>subs.push(onSnapshot(q,f,e=>{if(auth.currentUser)console.error(e)}));
const show=id=>{$$('.scr').forEach(e=>e.classList.toggle('on',e.id===id));$('#app').hidden=!!id};
const unsub=()=>{subs.forEach(f=>f());subs=[]};

/* ───── 시작 화면: 구글 로그인 ───── */
$('#tape').innerHTML=(h=>h+h)([...enc('MORSE TALK').replace(/ \/ /g,'  ')].map(c=>`<i class="${c==='-'?'d':c===' '?'s':''}"></i>`).join('')+'<i class="s"></i><i class="s"></i>');
const UA=navigator.userAgent,inApp=!APP&&/KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|Line\/|DaumApps|; wv\)/i.test(UA);
if(inApp)$('#lgmsg').innerHTML='지금은 앱 안의 브라우저라서 구글 로그인이 막힙니다.<br><button class="lnk" data-a="ext">크롬으로 열기</button>';
/* 앱 안에서는 구글이 로그인을 막으므로 크롬에서 로그인하고 결과를 앱으로 돌려줍니다 */
let NON='';window.__login=async(n,t)=>{if(!NON||n!==NON)return;NON='';$('#lgmsg').textContent='로그인하는 중입니다';try{await signInWithCredential(auth,GoogleAuthProvider.credential(t))}catch(e){console.error(e);$('#lgmsg').textContent='로그인하지 못했습니다. 다시 눌러 주세요'}};
async function hand(){const m=$('#lgmsg');try{const a=getAuth(initializeApp(CFG,'hand')),p=new GoogleAuthProvider();p.setCustomParameters({prompt:'select_account'});const r=await signInWithPopup(a,p),t=GoogleAuthProvider.credentialFromResult(r).idToken;await signOut(a);const u='intent://login/'+encodeURIComponent(HAND)+'/'+t+'#Intent;scheme=morsetalk;package=com.jangyaz.morsetalk;end';$('#lgin').innerHTML='<p class="lead">로그인되었습니다</p><a class="gbtn" style="text-decoration:none">MORSE TALK 앱으로 돌아가기</a>';$('#lgin a').href=u;location.href=u}catch(e){console.error(e);m.textContent='로그인하지 못했습니다. 다시 눌러 주세요 ('+(e.code||'')+')'}}
async function login(){
  if(HAND)return hand();
  if(APP){NON=[...crypto.getRandomValues(new Uint8Array(12))].map(x=>x.toString(16).padStart(2,'0')).join('');$('#lgmsg').textContent='크롬에서 로그인한 뒤 앱으로 돌아와 주세요';return APP.login(NON)}
  const m=$('#lgmsg');m.textContent='로그인 창을 여는 중입니다';
  try{const p=new GoogleAuthProvider();p.setCustomParameters({prompt:'select_account'});await signInWithPopup(auth,p)}
  catch(e){console.error(e);const c=e.code||'';m.textContent=/popup-closed|cancelled/.test(c)?'로그인 창이 닫혔습니다. 다시 눌러 주세요':/popup-blocked/.test(c)?'팝업이 차단되었습니다. 주소창에서 팝업을 허용해 주세요':/unauthorized-domain/.test(c)?'이 주소는 아직 로그인이 허용되지 않았습니다':/network/.test(c)?'인터넷 연결을 확인해 주세요':'로그인하지 못했습니다 ('+c+')'}
}
onAuthStateChanged(auth,async u=>{
  if(HAND){show('login');$('#lgmsg').textContent='앱에서 쓸 구글 계정으로 로그인해 주세요';return}
  if(!u)APP?.bg(false);
  unsub();closeRoom();U=u;ME=null;AI=null;role='';RI={};NS={af:{},mem:{},ev:{},nm:'',ch:{},un:{}};[P,R,F,BL].forEach(x=>x.clear());$$('.md').forEach(e=>e.remove());$('#admin').hidden=true;
  if(!u){show('login');if(!inApp)$('#lgmsg').textContent='로그인해야 이용할 수 있습니다';return}
  show('load');uid=u.uid;email=(u.email||'').toLowerCase();
  try{await boot()}catch(e){fail(e);show('login');$('#lgmsg').textContent='서버에 연결하지 못했습니다. 잠시 뒤 다시 시도해 주세요'}
});
function banned(b){unsub();closeRoom();ME=null;$$('.md').forEach(e=>e.remove());$('#admin').hidden=true;show('login');$('#lgmsg').innerHTML=`이용이 정지된 계정입니다.<br>사유: ${esc(b.why||'운영 정책 위반')}<br><button class="lnk" data-a="out">다른 계정으로 로그인</button>`}
/* 관리자인지는 서버 보안 규칙이 판단합니다. 이 파일에는 관리자 이메일이 없습니다 */
async function boot(){
  const b=await getDoc(D('bans',uid));if(b.exists())return banned(b.data());
  const a=await getDoc(D('admins',email)).catch(()=>null);role=a?.exists()?a.data().role:await getDoc(D('gate','main')).then(()=>'main',()=>'');
  if(role==='main')await setDoc(D('admins',email),{role:'main',ts:now()}).catch(()=>{});
  await setDoc(D('private',uid),{email,ts:now()});
  const s=await getDoc(D('users',uid));if(!s.exists())return editProfile(true);
  ME=s.data();start();
}
function start(){
  show('');P.set(uid,ME);
  sub(D('bans',uid),s=>{if(s.exists())banned(s.data())});
  sub(D('admins',email),s=>{const r=s.exists()?s.data().role:'';if(r===role||role==='main')return;role=r;if(r){adminSubs();tt('관리자 권한을 받았습니다')}else if(!$('#admin').hidden)closeAdmin();draw()});
  sub(D('users',uid),s=>{if(s.exists()&&ME){ME=s.data();P.set(uid,ME);draw()}});
  sub(query(C('fr'),where('u','array-contains',uid)),q=>{const old=F.size,ch=q.docChanges();F.clear();q.forEach(x=>{const d=x.data();F.set(d.u.find(y=>y!==uid),d)});for(const k of F.keys())watchP(k);if(old||!q.metadata.fromCache)ch.forEach(c=>{const d=c.doc.data();if(c.type==='added'&&d.st==='wait'&&d.by!==uid)needP(d.by).then(p=>note('친구 요청',(p?.nick||'누군가')+'님이 친구 요청을 보냈습니다',()=>{tab='friends';draw(1)}))});draw()});
  sub(query(C('rooms'),where('members','array-contains',uid)),q=>onRooms(q,1));
  sub(query(C('rooms'),where('type','==','open'),limit(20)),q=>onRooms(q,0));
  sub(query(C('blocks'),where('by','==',uid)),q=>{BL.clear();q.forEach(x=>BL.add(x.data().to));draw()});
  let ai0;sub(D('aiReq',uid),s=>{AI=s.exists()?s.data():null;const st=AI?.status;if(ai0==='pending'&&st==='approved')note('AI 이미지 권한','승인되었습니다. 프로필에서 만들어 보세요',()=>editProfile());if(ai0==='pending'&&st==='denied')note('AI 이미지 권한','요청이 거절되었습니다');ai0=st;AIUP?.()});
  sub(D('config','app'),s=>{CF=s.data()||{};const n=CF.notice&&CF.notice!==S.hideN;$('#notice').hidden=!n;$('#notice').innerHTML=n?`<span>📢 ${esc(CF.notice)}</span><button data-a="hideN" aria-label="공지 닫기">✕</button>`:'';AIUP?.();draw()});
  getDoc(D('npc',uid)).then(s=>{if(s.exists())try{Object.assign(NS,JSON.parse(s.data().j))}catch{}draw()}).catch(()=>{});
  APP?.bg(!!S.bg);if(role)adminSubs();beat(1,1);draw(1);route();
  const h=new URLSearchParams(location.search).get('add');if(h){history.replaceState(null,'',location.pathname);addFriend(h).catch(fail)}
}
let hb=0;function beat(o,force){if(!ME||!auth.currentUser)return;if(!force&&o&&Date.now()-hb<2e5)return;hb=o?Date.now():0;updateDoc(D('users',uid),{on:!!o,seen:now()}).catch(()=>{})}
setInterval(()=>{if(!document.hidden)beat(1);draw()},6e4);
document.addEventListener('visibilitychange',()=>{beat(!document.hidden,document.hidden);if(document.hidden)flushN();else read()});
addEventListener('pagehide',()=>{beat(0,1);flushN()});addEventListener('focus',()=>read());
addEventListener('offline',()=>tt('인터넷이 끊겼습니다. 보낸 메시지는 연결되면 전송됩니다'));addEventListener('online',()=>tt('다시 연결되었습니다'));

/* ───── 사람 ───── */
const GONE={nick:'탈퇴한 사용자',photo:'e:👤',st:'',gone:1},pw={},asking={};
function watchP(id){if(pw[id])return;pw[id]=1;const f=onSnapshot(D('users',id),s=>{P.set(id,s.exists()?s.data():GONE);draw();hd()},()=>{});subs.push(()=>{f();delete pw[id]})}
function needP(id){if(P.has(id))return Promise.resolve(P.get(id));return asking[id]??=getDoc(D('users',id)).then(s=>{const d=s.exists()?s.data():GONE;P.set(id,d);delete asking[id];draw();if(!npc)paint();hd();return d}).catch(()=>{delete asking[id]})}
const who=id=>P.get(id)||(id&&needP(id),{nick:'…',photo:'e:👤',st:''});
const on=p=>!!(p?.on&&Date.now()-ms(p.seen)<4e5);
const face=p=>{const s=p||'';return/^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(s)?`<img src="${s}" alt="">`:esc(s.startsWith('e:')?s.slice(2):'👤')};
const av=(p,c='',o)=>`<span class="av ${c}">${face(p)}${o?'<u title="온라인"></u>':''}</span>`;
const stt=p=>p.gone?'':on(p)?'온라인':p.seen?'마지막 접속 '+ago(p.seen):'',frId=id=>[uid,id].sort().join('_');
async function addFriend(v){
  v=(v??$('#fa')?.value??'').trim();if(!NICK.test(v))return tt('닉네임은 한글·영문·숫자 2~12자입니다');
  const s=await getDoc(D('nicks',v.toLowerCase()));if(!s.exists())return tt('“'+v+'” 닉네임을 찾지 못했습니다');
  const id=s.data().uid;if(id===uid)return tt('내 닉네임입니다');if($('#fa'))$('#fa').value='';userCard(id)
}
async function reqFriend(id){const u=[uid,id].sort();await setDoc(D('fr',u.join('_')),{u,by:uid,st:'wait',ts:now()});tt('친구 요청을 보냈습니다')}
async function userCard(id){
  const p=await needP(id);if(!p)return;const f=F.get(id),b=BL.has(id),mine=id===uid;
  md(`<div class="c">${av(p.photo,'l')}</div><div class="c"><h3>${esc(p.nick)}</h3><p>${esc(p.st)}</p><p class="mu">${stt(p)}</p></div>
  ${mine?'<button data-x data-a="edit">내 프로필 수정</button>':p.gone?'':`<div class="bt">${f?.st==='ok'?`<button class="pri" data-x data-a="dm" data-v="${id}">채팅하기</button>`:!f?`<button class="pri" data-x data-a="rq" data-v="${id}" ${b?'disabled':''}>친구 요청</button>`:f.by===uid?`<button data-x data-a="unf" data-v="${id}">요청 취소</button>`:`<button class="pri" data-x data-a="okf" data-v="${id}">친구 수락</button><button data-x data-a="unf" data-v="${id}">거절</button>`}</div>
  <div class="bt">${f?.st==='ok'?`<button data-x data-a="unf" data-v="${id}">친구 삭제</button>`:''}<button data-x data-a="${b?'unb':'blk'}" data-v="${id}">${b?'차단 해제':'차단'}</button><button class="dan" data-x data-a="rep" data-v="${id}">신고</button></div>`}<button data-x>닫기</button>`)
}

/* ───── 채팅방 ───── */
const unread=r=>r.type==='open'?Math.max(0,r.cnt-(S.seen[r.id]??r.cnt)):Math.max(0,(r.cnt||0)-(r.rc?.[uid]||0));
const peer=r=>r.members.find(x=>x!==uid),rn=r=>r.type==='dm'?who(peer(r)).nick:r.name,rp=r=>r.type==='dm'?who(peer(r)).photo:r.photo;
function onRooms(q,mine){
  q.docChanges().forEach(c=>{const id=c.doc.id,d={...c.doc.data({serverTimestamps:'estimate'}),id},o=R.get(id);
    if(c.type==='removed'){if(o&&(o.type==='open')===!mine){R.delete(id);if(cur===id){closeRoom();tt('채팅방이 닫혔습니다')}}return}
    R.set(id,d);if(d.type==='open'&&S.seen[id]==null){S.seen[id]=d.cnt;sv()}
    if((o||RI[mine])&&d.cnt>(o?.cnt||0)&&d.last?.u&&d.last.u!==uid&&!BL.has(d.last.u)&&!S.mute[id]&&d.type!=='open'&&!(cur===id&&!document.hidden))needP(d.last.u).then(p=>note(d.type==='dm'?p?.nick:d.name,(d.type==='dm'?'':(p?.nick||'')+': ')+d.last.t,()=>openRoom(id),id))});
  RI[mine]=1;if(cur){hd();paint();read()}draw();
  const h=location.hash.match(/^#r=(\w+)/);if(h&&R.has(h[1])){history.replaceState(null,'',location.pathname);openRoom(h[1])}
}
function read(){const r=R.get(cur);if(!r||document.hidden||!unread(r))return;if(r.type==='open'){S.seen[cur]=r.cnt;sv();draw()}else updateDoc(D('rooms',cur),{['rc.'+uid]:r.cnt}).catch(()=>{})}
const ready=async id=>{for(let i=0;i<60&&!R.has(id);i++)await wait(50);openRoom(id)};
async function dm(id){
  const rid='d_'+frId(id);if(R.has(rid))return openRoom(rid);
  const s=await getDoc(D('rooms',rid));if(!s.exists())await setDoc(D('rooms',rid),{type:'dm',name:'',photo:'',members:[uid,id].sort(),owner:'',last:{t:'',u:'',ts:now()},cnt:0,rc:{},ty:{},created:now()});
  await ready(rid)
}
/* 휴대폰의 뒤로 가기 버튼으로 채팅방을 닫을 수 있게 함 */
const opn=()=>{if(!history.state?.o&&matchMedia('(max-width:760px)').matches)history.pushState({o:1},'');document.body.classList.add('open')};
addEventListener('popstate',()=>{if(document.body.classList.contains('open')){closeRoom();draw()}});
function openRoom(id){const r=R.get(id);if(!r)return;closeRoom();cur=id;lim=40;opn();frame();loadMs();read();draw();if(r.type==='group')r.members.forEach(needP)}
function loadMs(){msgSub?.();const id=cur;let first=1;msgSub=onSnapshot(query(C('rooms',id,'msgs'),orderBy('ts','desc'),limit(lim)),q=>{if(cur!==id)return;
  const ad=q.docChanges().filter(c=>c.type==='added'),nw=ad.filter(c=>c.doc.data().u!==uid).map(c=>c.doc.id);msgs=q.docs.map(x=>({...x.data({serverTimestamps:'estimate'}),id:x.id,pend:x.metadata.hasPendingWrites})).reverse();
  paint(first&&!paint.keep||!first&&ad.length>nw.length,first?null:nw);if(!first&&nw.length&&!q.metadata.fromCache){read();const m=msgs.find(x=>x.id===nw[nw.length-1]);if(S.autoRx&&m?.m)playQ(m.id,m.m);else if(!PL?.run)ding()}first=0},e=>{if(auth.currentUser)fail(e)})}
function closeRoom(){stop();msgSub?.();msgSub=null;cur=npc=null;page='';re=null;msgs=[];document.body.classList.remove('open');$('#main').innerHTML='<div class="empty"><div class="big" aria-hidden="true">− −</div><p>대화할 친구를 선택하세요</p></div>'}
function frame(){
  $('#main').innerHTML=`<div class="hd" id="hd"></div><div id="ms"></div><div id="pv" class="pv"></div><div id="rp" class="rp" hidden></div><div id="em" class="em" hidden>${['😊','😂','😍','👍','🎉','😢','🔥','💙','📡','🐾','😮','🙏'].map(e=>`<button data-a="emo" data-v="${e}">${e}</button>`).join('')}</div>
  <div id="key" class="key" hidden><p class="mu">짧게 누르면 점, 길게 누르면 선입니다. 잠깐 쉬면 글자가, 더 쉬면 단어가 나뉩니다.</p><button class="kb" id="kb">여기를 눌러서 치기</button><div><button data-a="kbs">지우기</button><button data-a="kcl">비우기</button></div></div>
  <div class="ib">${npc?'':'<button data-a="pic" aria-label="사진 보내기">🖼️</button>'}<button data-a="emt" aria-label="이모지">😊</button><button data-a="keyt" aria-label="모스 전신키">📟</button><button class="lb" data-a="lg" title="모스부호를 직접 입력할 때 해석할 언어" id="lb" hidden>${S.lg==='ko'?'한글':'영문'}</button><input id="in" maxlength="300" placeholder="메시지 또는 모스부호" autocomplete="off" enterkeyhint="send" aria-label="메시지"><button class="pri" data-a="send">보내기</button></div>`;
  const i=$('#in');i.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();send()}};i.oninput=()=>{pvw();typing()};i.onpaste=e=>{const f=[...e.clipboardData.files][0];if(f&&!npc){e.preventDefault();sendPic(f).catch(fail)}};keyer($('#kb'));hd();if(matchMedia('(hover:hover)').matches)i.focus()
}
function hd(){
  const e=$('#hd');if(!e)return;const bk='<button class="bk" data-a="back" aria-label="뒤로">‹</button>';
  if(npc){const n=N.find(x=>x.id===npc);e.innerHTML=bk+`<button class="it" data-a="npcc" data-v="${npc}">${av('e:'+n.av)}<span class="g"><b>${n.nm}</b><br><span class="mu" id="stt">${LV[tier(NS.af[npc])]} · 호감도 ${NS.af[npc]||0}</span></span></button>`;return}
  const r=R.get(cur);if(!r)return;const ty=Object.entries(r.ty||{}).filter(([k,v])=>k!==uid&&Date.now()-v<7e3&&!BL.has(k)).map(([k])=>who(k).nick);
  const s=ty.length?ty.join(', ')+' 입력 중':r.type==='dm'?stt(who(peer(r))):r.type==='open'?'모두가 함께하는 공개 채팅방':'멤버 '+r.members.length+'명';
  e.innerHTML=bk+`<button class="it" data-a="info">${av(rp(r),'',r.type==='dm'&&on(who(peer(r))))}<span class="g"><b>${esc(rn(r))}</b><br><span class="mu">${esc(s)}</span></span></button><button data-a="find" aria-label="대화 검색">🔍</button><button data-a="info" aria-label="채팅방 정보">☰</button>`;
  if(ty.length){clearTimeout(hd.t);hd.t=setTimeout(hd,7e3)}
}
const link=s=>esc(s).replace(/https?:\/\/[^\s&]+(?:&#38;[^\s&]+)*/g,u=>`<a href="${u}" target="_blank" rel="noopener noreferrer nofollow">${u}</a>`);
const sym=m=>m.replace(/\./g,'·').replace(/-/g,'−');
function paint(bottom,nw){
  const e=$('#ms');if(!e)return;const r=R.get(cur),near=e.scrollHeight-e.scrollTop-e.clientHeight<120,sh=e.scrollHeight,top=e.scrollTop,nn=npc&&N.find(n=>n.id===npc);let day='',prev='',h='';
  const list=npc?(NS.ch[npc]||[]).map(m=>({...m,u:m.me?uid:npc})):msgs.filter(m=>!BL.has(m.u));
  if(!npc&&msgs.length>=lim)h+='<button class="lnk" data-a="more">이전 메시지 더 보기</button>';
  for(const m of list){
    const d=dy(m.ts);if(d!==day){h+=`<div class="day">${d}</div>`;day=d;prev=''}
    if(m.k==='sys'){h+=`<div class="sys">${esc(who(m.u).nick)}님이 ${esc(m.t)}</div>`;prev='';continue}
    const me=m.u===uid,sm=prev===m.u,p=me?null:npc?{nick:nn.nm,photo:'e:'+nn.av}:who(m.u);prev=m.u;
    let left='';if(me&&r&&r.type!=='open'){const c=r.members.filter(x=>x!==uid&&(r.rc?.[x]||0)<m.n).length;left=m.pend?'전송 중 ':c&&!m.del?`<b title="안 읽은 사람 수">${c}</b>`:''}
    const rx=Object.values(m.rx||{}).filter(Boolean).reduce((a,x)=>(a[x]=(a[x]||0)+1,a),{});
    h+=`<div class="m ${me?'me':''} ${nw?.includes(m.id)?'new':''}" id="m${m.id}">${me?'':sm?'<span class="ph"></span>':npc?av(p.photo,'s'):`<button class="avb" data-a="user" data-v="${m.u}" aria-label="${esc(p.nick)} 프로필">${av(p.photo,'s')}</button>`}<div class="bw">${!me&&!sm&&(npc||r?.type!=='dm')?`<span class="nm">${esc(p.nick)}</span>`:''}
    ${m.del?'<div class="b del">삭제된 메시지입니다</div>':`<div class="b" data-a="menu" data-v="${m.id}">${m.re?`<div class="qt e">${esc(m.re.n)}: ${esc(m.re.t)}</div>`:''}${m.img&&/^data:image\/(webp|jpeg);base64,[A-Za-z0-9+/=]+$/.test(m.img)?`<img src="${m.img}" alt="보낸 사진" data-a="zoom" data-v="${m.id}">`:''}${m.t?`<div class="tx">${link(m.t)}</div>`:''}${m.m?`<div class="mo cut">${sym(esc(m.m))}</div>`:''}</div>`}
    ${Object.keys(rx).length&&!m.del?`<div class="rx">${Object.entries(rx).map(([k,c])=>`<button class="${m.rx[uid]===k?'on':''}" data-a="rx" data-v="${m.id}|${esc(k)}">${esc(k)} ${c}</button>`).join('')}</div>`:''}</div><div class="mt">${left}${m.m&&!m.del?`<button data-a="play" data-v="${m.id}" aria-label="모스부호 듣기">${PL?.id===m.id&&PL.run?'❚❚':'▶'}</button><br>`:''}${tm(m.ts)}</div></div>`
  }
  e.innerHTML=h||'<div class="empty"><p>첫 모스부호를 보내 보세요</p></div>';
  if(bottom||near&&!paint.keep)e.scrollTop=e.scrollHeight;else e.scrollTop=paint.keep?top+e.scrollHeight-sh:top;paint.keep=0;if(PL?.run)mark()
}
let tyT=0;function typing(){const r=R.get(cur);if(!r||r.type==='open'||!$('#in').value||Date.now()-tyT<5e3)return;tyT=Date.now();updateDoc(D('rooms',cur),{['ty.'+uid]:tyT}).catch(()=>{})}
const btm=()=>{const e=$('#ms');if(e)e.scrollTop=e.scrollHeight};
function pvw(){const v=$('#in').value.trim();$('#lb').hidden=$('#key').hidden&&!isM(v);$('#pv').textContent=!v?'':isM(v)?'해석: '+dec(norm(v),S.lg):sym(enc(v))}
async function post(o){
  const r=R.get(cur);if(!r)return;const b=writeBatch(db),n=(r.cnt||0)+1,id=cur;
  const mr=doc(C('rooms',id,'msgs'));if(S.autoMe&&o.m)play(mr.id,o.m,1);
  b.set(mr,{u:uid,t:'',m:'',l:'ko',n,ts:now(),...o,...(re?{re}:{})});
  b.update(D('rooms',id),{last:{t:(o.img?'사진 ':'')+(o.k==='sys'?ME.nick+'님이 ':'')+(o.t||'').slice(0,70),u:uid,ts:now()},cnt:increment(1),['rc.'+uid]:n,['ty.'+uid]:0});
  if(r.type==='open'){S.seen[id]=n;sv()}setRe(null);tyT=0;
  try{await b.commit()}catch(e){if(/permission/.test(e.code)&&r.type==='dm'){console.error(e);tt('상대에게 메시지를 보낼 수 없습니다')}else fail(e)}
}
let last=0;function send(){
  const i=$('#in'),v=i.value.trim();if(!v||Date.now()-last<300)return;last=Date.now();keyer.clr?.();let t=v,l=lang(v),m;
  if(isM(v)){l=S.lg;m=norm(v).replace(/^\/ | \/$/g,'');t=dec(m,l);if(!t.replace(/[?\s]/g,''))return tt('해석할 수 없는 모스부호입니다. 띄어쓰기로 글자를 나눠 주세요')}else m=enc(v);
  i.value='';pvw();$('#em').hidden=true;if(npc)return sendN(t,m,l);return post({t,m,l})
}
function setRe(m){re=m;const e=$('#rp');if(!e)return;e.hidden=!m;e.innerHTML=m?`<span class="g e">${esc(m.n)}에게 답장: ${esc(m.t)}</span><button class="lnk" data-a="unre" aria-label="답장 취소">✕</button>`:'';if(m)$('#in').focus()}
const pickF=()=>new Promise(r=>{const i=document.createElement('input');i.type='file';i.accept='image/*';i.onchange=()=>r(i.files[0]);i.oncancel=()=>r(null);i.click()});
async function shrink(f,max,cap){let b;try{b=await createImageBitmap(f)}catch{tt('열 수 없는 이미지입니다');return''}
  for(let s=Math.min(1,max/Math.max(b.width,b.height)),q=.82,k=0;k<8;k++,q-=.07,s*=.85){const c=document.createElement('canvas');c.width=b.width*s;c.height=b.height*s;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(b,0,0,c.width,c.height);const d=c.toDataURL('image/jpeg',q);if(d.length<cap)return d}tt('사진이 너무 큽니다');return''}
async function sendPic(f){f=f||await pickF();if(!f)return;const img=await shrink(f,1100,38e4);if(img){const t=$('#in').value.trim();$('#in').value='';pvw();await post({t,m:enc(t),l:lang(t),img})}}
const find=id=>npc?(NS.ch[npc]||[]).find(m=>m.id===id):msgs.find(m=>m.id===id);
function menu(id){
  const m=find(id);if(!m)return;const me=npc?m.me:m.u===uid;
  md(`${npc?'':`<div class="ems">${['👍','❤️','😂','😮','😢','🎉'].map(e=>`<button data-x data-a="rx" data-v="${id}|${e}" class="${m.rx?.[uid]===e?'on':''}">${e}</button>`).join('')}</div>`}<div class="mn">${m.m?`<button data-x data-a="play" data-v="${id}">모스부호 듣기</button><button data-x data-a="cp" data-v="${esc(m.m)}">모스부호 복사</button>`:''}${m.t?`<button data-x data-a="cp" data-v="${esc(m.t)}">글자 복사</button>`:''}${npc?'':`<button data-x data-a="re" data-v="${id}">답장</button>`}${me||role&&!npc?`<button class="dan" data-x data-a="del" data-v="${id}">${me?'삭제':'관리자 권한으로 삭제'}</button>`:''}${!me&&!npc?`<button class="dan" data-x data-a="rep" data-v="${m.u}|${id}">신고</button>`:''}</div>`)
}
function info(){
  const r=R.get(cur);if(!r)return;const ow=r.type==='group'&&r.owner===uid,mu=S.mute[r.id],pi=S.pin[r.id];
  md(`<div class="c">${av(rp(r),'l')}</div><h3 class="c">${esc(rn(r))}</h3><div class="bt"><button data-x data-a="pin">${pi?'고정 해제':'위에 고정'}</button><button data-x data-a="mut">${mu?'알림 켜기':'알림 끄기'}</button></div>
  ${r.type==='dm'?`<button data-x data-a="user" data-v="${peer(r)}">프로필 보기</button>`:''}${ow?'<div class="bt"><button data-x data-a="gname">이름 바꾸기</button><button data-x data-a="gpic">사진 바꾸기</button></div>':''}
  ${r.type==='group'?`<b>멤버 ${r.members.length}명</b><div>${r.members.map(x=>`<div class="it">${av(who(x).photo,'s',on(who(x)))}<span class="g" data-a="user" data-v="${x}">${esc(who(x).nick)}${x===r.owner?' <span class="tag">방장</span>':''}</span>${ow&&x!==uid?`<button class="dan" data-x data-a="kick" data-v="${x}">내보내기</button>`:''}</div>`).join('')}</div><button data-x data-a="inv">친구 초대</button><button class="dan" data-x data-a="leave">채팅방 나가기</button>`:''}<button data-x>닫기</button>`)
}
function pickFr(title,skip=[],ok='확인'){return new Promise(res=>{const l=[...F].filter(([k,f])=>f.st==='ok'&&!skip.includes(k));if(!l.length){tt('초대할 수 있는 친구가 없습니다');return res(null)}let v=null;
  const e=md(`<h3>${esc(title)}</h3><div>${l.map(([k])=>`<label class="it">${av(who(k).photo,'s')}<span class="g">${esc(who(k).nick)}</span><input type="checkbox" value="${k}"></label>`).join('')}</div><div class="bt"><button data-x>취소</button><button class="pri" data-ok>${ok}</button></div>`);
  e.querySelector('[data-ok]').onclick=()=>{v=[...e.querySelectorAll(':checked')].map(x=>x.value);e.close()};e.onclose=()=>res(v?.length?v:null)})}
async function newGroup(){const m=await pickFr('함께할 친구를 고르세요',[],'다음');if(!m)return;const name=await inp('채팅방 이름',{max:30,ph:'예: 모스 동아리',ok:'만들기'});if(name===null)return;const d=doc(C('rooms'));
  await setDoc(d,{type:'group',name:name||[ME.nick,...m.map(x=>who(x).nick)].join(', ').slice(0,30),photo:'e:📡',members:[uid,...m],owner:uid,last:{t:'새 채팅방',u:uid,ts:now()},cnt:0,rc:{},ty:{},created:now()});await ready(d.id)}

/* ───── NPC ───── */
let nT;const flushN=()=>{if(!nT)return;clearTimeout(nT);nT=0;setDoc(D('npc',uid),{j:JSON.stringify(NS)}).catch(()=>{})},saveN=()=>{clearTimeout(nT);nT=setTimeout(flushN,6e3)};
function openN(id){closeRoom();npc=id;NS.un[id]=0;opn();frame();paint(1);draw()}
function putN(id,o){(NS.ch[id]??=[]).push({id:rnd(),ts:Date.now(),...o});NS.ch[id]=NS.ch[id].slice(-80);saveN();if(npc===id)paint(1,o.me?null:[NS.ch[id].at(-1).id]);else if(!o.me){NS.un[id]=(NS.un[id]||0)+1;const n=N.find(x=>x.id===id);note(n.nm,o.t,()=>openN(id))}draw()}
async function sendN(t,m,l){
  const id=npc,me=uid,n=N.find(x=>x.id===id),o=tier(NS.af[id]);putN(id,{me:1,t,m,l});if(S.autoMe&&m)play(NS.ch[id].at(-1).id,m,1);NS.af[id]=Math.min(100,(NS.af[id]||0)+2);const nw=tier(NS.af[id]);
  await wait(400);if(npc===id&&$('#stt'))$('#stt').textContent='입력 중';await wait(700+Math.min(t.length,40)*35);
  const out=[reply(n,t,NS.mem[id]??={},NS,ME?.nick||'')];if(nw>o&&!NS.ev[id+nw]){NS.ev[id+nw]=1;out.push(lvUp(n,nw,NS.nm||ME?.nick||''))}
  for(const x of out){if(uid!==me||!ME)return;putN(id,{t:x,m:enc(x),l:lang(x)});if(npc===id){if(S.autoRx)playQ(NS.ch[id].at(-1).id,enc(x));else if(!PL?.run)ding()}hd();await wait(900)}
}

/* ───── 소리·진동·화면 신호 ───── */
let ac,PL=null;const unit=()=>1200/S.wpm;
function tone(len,f=S.hz,v=1){if(!S.vol)return;ac??=new(window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume();const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime,a=S.vol*.35*v;o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(a,t+.006);o.connect(g).connect(ac.destination);o.start(t);const end=x=>{const n=ac.currentTime+x;g.gain.setValueAtTime(a,n);g.gain.linearRampToValueAtTime(0,n+.008);o.stop(n+.02)};if(len)end(len/1000);return()=>end(0)}
const ding=()=>{if(S.fx)try{tone(70,880,.6);setTimeout(()=>tone(90,1175,.6),90)}catch{}};
const offs=()=>$$('.mo .on').forEach(e=>e.classList.remove('on'));
const mark=()=>{const e=$('#m'+PL.id+' .mo')||$('#pl_'+PL.id);if(!e)return;e.classList.remove('cut');if(e.dataset.n!==PL.id||e.children.length!==PL.m.length){e.dataset.n=PL.id;e.innerHTML=[...sym(PL.m)].map(c=>`<i>${c}</i>`).join('')}e.querySelector('.on')?.classList.remove('on');e.children[PL.pos]?.classList.add('on')};
const btn=()=>$$('.mt [data-a=play]').forEach(b=>{b.textContent=PL?.run&&b.dataset.v===PL.id?'❚❚':'▶'});
function stop(){if(PL){PL.run=0;PL.k++}$('#flash').classList.remove('on');offs();btn()}
async function play(id,m,fresh){
  if(PL?.id===id&&PL.run&&!fresh)return stop();if(!S.snd&&!S.flash&&!S.vib)return tt('설정에서 소리, 화면, 진동 중 하나를 켜 주세요');
  const pos=!fresh&&PL?.id===id&&PL.m===m&&PL.pos<m.length?PL.pos:0;stop();const p=PL={id,m,pos,run:1,k:0};btn();let t=performance.now();
  while(p.pos<m.length&&!p.k){const c=m[p.pos],u=unit(),len=c==='.'?u:c==='-'?u*3:0;mark();if(len){if(S.snd)tone(len);if(S.vib)navigator.vibrate?.(len);if(S.flash){$('#flash').classList.add('on');setTimeout(()=>$('#flash').classList.remove('on'),len)}}t+=len?len+u:u*2;await wait(Math.max(0,t-performance.now()));if(!p.k)p.pos++}
  if(!p.k){p.run=0;p.pos=0;offs();btn()}
}
/* 앞의 재생이 끝난 뒤 이어서 재생 */
async function playQ(id,m){const c=cur,n=npc;while(PL?.run)await wait(150);if(cur===c&&npc===n)play(id,m,1)}
/* 모스 전신키: 누른 길이로 점/선, 쉰 길이로 글자/단어를 나눔 */
function keyer(b){
  let t0=0,off,g1,g2;const put=s=>{const i=$('#in');if(i){i.value+=s;pvw()}},U_=()=>Math.max(110,unit());
  const dn=()=>{if(t0)return;t0=performance.now();clearTimeout(g1);clearTimeout(g2);b.classList.add('on');if(S.snd)off=tone(0);if(S.vib)navigator.vibrate?.(2e3)};
  const up=()=>{if(!t0)return;const d=performance.now()-t0,u=U_();t0=0;off?.();off=null;if(S.vib)navigator.vibrate?.(0);b.classList.remove('on');put(d<u*2?'.':'-');g1=setTimeout(()=>put(' '),u*4);g2=setTimeout(()=>{const i=$('#in');if(i){i.value=i.value.trimEnd()+' / ';pvw()}},u*12)};
  b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);dn()};b.onpointerup=b.onpointercancel=up;b.oncontextmenu=e=>e.preventDefault();b.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();dn()}};b.onkeyup=up;b.onblur=up;keyer.clr=()=>{clearTimeout(g1);clearTimeout(g2)}
}
async function note(title,body,go,rid){
  if(!S.nt)return;if(!document.hidden){ding();return tt((title||'')+': '+body,go)}
  if(APP)return APP.notify(String(title||'MORSE TALK'),String(body),rid||'');
  if(window.Notification?.permission==='granted')try{const g=await navigator.serviceWorker?.getRegistration();g?await g.showNotification(title,{body,icon:'icon-192.png',tag:rid||title,data:rid||''}):new Notification(title,{body})}catch{}
}
window.__open=r=>{if(R.has(r))openRoom(r);else location.hash='r='+r};
window.__back=()=>{const m=$$('.md').at(-1);if(m){if(m.dataset.lock)return 0;m.close();return 1}if(!$('#admin').hidden){closeAdmin();return 1}if(cur||npc||page){A.back();return 1}return 0};
navigator.serviceWorker?.addEventListener('message',e=>{if(e.data?.open&&R.has(e.data.open))openRoom(e.data.open)});

/* ───── 왼쪽 목록 ───── */
let dT;function draw(full){if(!ME)return;if(full){tools();side();return}clearTimeout(dT);dT=setTimeout(side,60)}
function tools(){
  $('#tools').innerHTML=tab==='friends'?`<input id="fa" placeholder="친구 닉네임으로 찾기" maxlength="12" enterkeyhint="search" aria-label="친구 닉네임"><button class="pri" data-a="add">찾기</button><button data-a="share">초대</button>`:tab==='chats'?`<input id="q" placeholder="채팅방 검색" value="${esc(flt)}" aria-label="채팅방 검색"><button data-a="ng">새 그룹</button>`:'';
  const a=$('#fa');if(a)a.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)addFriend().catch(fail)};const q=$('#q');if(q)q.oninput=()=>{flt=q.value.trim().toLowerCase();side()}
}
function side(){
  if(!ME)return;$('#mebtn').innerHTML=av(ME.photo,'s');$('#adm').hidden=!role;const un=[...R.values()].filter(r=>!S.mute[r.id]&&r.type!=='open').reduce((a,r)=>a+unread(r),0),fq=[...F.values()].filter(f=>f.st==='wait'&&f.by!==uid).length,nu=Object.values(NS.un).reduce((a,b)=>a+b,0);
  document.title=(un?`(${un}) `:'')+'MORSE TALK';if(navigator.setAppBadge)(un?navigator.setAppBadge(un):navigator.clearAppBadge()).catch(()=>{});
  $('#nav').innerHTML=[['chats','💬','채팅',un],['friends','👥','친구',fq],['npc','🤖','NPC',nu],['learn','📖','배우기',0],['set','⚙️','설정',0]].map(([k,i,n,c])=>`<button class="${tab===k?'on':''}" data-a="tab" data-v="${k}"><b aria-hidden="true">${i}</b>${n}${c?`<i class="bdg">${c>99?'99+':c}</i>`:''}</button>`).join('');
  const e=$('#ls');if(tab==='set'&&e.dataset.t==='set'&&e.contains(document.activeElement)&&document.activeElement.matches('input'))return;const y=e.dataset.t===tab?e.scrollTop:0;e.dataset.t=tab;e.innerHTML=VW[tab]();e.scrollTop=y
}
const li=(a,v,p,name,s,r='',o,sel)=>`<div class="it ${sel?'on':''}" data-a="${a}" data-v="${esc(v)}" role="button" tabindex="0">${av(p,'',o)}<div class="g"><b>${name}</b><div class="mu e">${s}</div></div>${r?`<div class="rt">${r}</div>`:''}</div>`;
const VW={
  chats(){const l=[...R.values()].filter(r=>(r.type!=='open'||CF.plaza!==false)&&(!flt||rn(r).toLowerCase().includes(flt))&&!(r.type==='dm'&&!r.cnt&&cur!==r.id)).sort((a,b)=>(S.pin[b.id]?1:0)-(S.pin[a.id]?1:0)||ms(b.last?.ts)-ms(a.last?.ts));
    return(!R.has('plaza')&&CF.plaza!==false&&!flt?li('plaza','','e:📡','모스 광장','모두가 함께하는 공개 채팅방에 들어가기'):'')+l.map(r=>{const u=unread(r);return li('room',r.id,rp(r),esc(rn(r))+(S.pin[r.id]?' 📌':'')+(S.mute[r.id]?' 🔕':''),esc(r.last?.t||'대화를 시작해 보세요'),`<span class="mu">${r.last?.t?when(r.last.ts):''}</span>${u?`<i class="bdg">${u>99?'99+':u}</i>`:''}`,r.type==='dm'&&on(who(peer(r))),cur===r.id)}).join('')+(l.some(r=>r.type!=='open')||flt?'':'<div class="empty"><p>아직 친구와 나눈 대화가 없습니다.<br>친구를 추가하거나 NPC와 먼저 대화해 보세요.</p><button data-a="tab" data-v="friends">친구 추가하기</button></div>')},
  friends(){const a=[...F],w=a.filter(([,f])=>f.st==='wait'&&f.by!==uid),s=a.filter(([,f])=>f.st==='wait'&&f.by===uid),ok=a.filter(([,f])=>f.st==='ok').sort(([x],[y])=>on(who(y))-on(who(x))||who(x).nick.localeCompare(who(y).nick));
    return li('edit','',ME.photo,esc(ME.nick),esc(ME.st||'상태 메시지를 정해 보세요'),'',1)+(w.length?`<div class="sec">받은 요청 ${w.length}</div>`+w.map(([k])=>li('user',k,who(k).photo,esc(who(k).nick),esc(who(k).st),`<button class="pri" data-a="okf" data-v="${k}">수락</button>`)).join(''):'')+`<div class="sec">친구 ${ok.length}</div>`+(ok.map(([k])=>{const p=who(k);return li('user',k,p.photo,esc(p.nick),esc(p.st||stt(p)),`<button data-a="dm" data-v="${k}">채팅</button>`,on(p))}).join('')||'<p class="mu" style="padding:6px 10px">위에 친구 닉네임을 입력하거나 초대 링크를 보내 보세요.</p>')+(s.length?`<div class="sec">보낸 요청</div>`+s.map(([k])=>li('user',k,who(k).photo,esc(who(k).nick),'수락을 기다리는 중')).join(''):'')+(BL.size?'<div class="sec">차단한 사람</div>'+[...BL].map(k=>li('user',k,who(k).photo,esc(who(k).nick),'차단됨',`<button data-a="unb" data-v="${k}">해제</button>`)).join(''):'')},
  npc:()=>N.map(n=>{const a=NS.af[n.id]||0;return`<div class="it ${npc===n.id?'on':''}" data-a="npc" data-v="${n.id}" role="button" tabindex="0">${av('e:'+n.av)}<div class="g"><b>${n.nm}</b><div class="mu">${n.bio}</div><div class="bar"><i style="width:${a}%"></i></div><div class="mu">${LV[tier(a)]} · ${a}/100</div></div>${NS.un[n.id]?`<i class="bdg">${NS.un[n.id]}</i>`:''}</div>`}).join(''),
  learn:()=>[['tko','🇰🇷','한글 모스부호표','누르면 소리가 나옵니다'],['ten','🔤','영문·숫자 모스부호표','A부터 Z, 숫자와 문장부호'],['qzl','👂','듣기 퀴즈','소리를 듣고 글자 맞히기'],['qzr','👀','보기 퀴즈','부호를 보고 글자 맞히기'],['tr','🔁','번역기','글자와 모스부호를 서로 바꾸기'],['rank','🏆','퀴즈 랭킹','모두의 최고 점수']].map(([k,i,n,s])=>li('page',k,'e:'+i,n,s,'',0,page===k)).join(''),
  set(){const g=(k,l)=>`<label class="row"><span>${l}</span><input type="checkbox" class="sw" data-s="${k}" ${S[k]?'checked':''}></label>`,r=(k,l,a,b,c)=>`<label class="row"><span>${l} <span class="mu" id="v_${k}">${VU[k]()}</span></span><input type="range" min="${a}" max="${b}" step="${c}" value="${S[k]}" data-s="${k}"></label>`;
    return li('edit','',ME.photo,esc(ME.nick),esc(ME.st||'상태 메시지 없음'),'<button data-a="edit">수정</button>')+(role?li('admin','','e:🛠️','개발자 모드',role==='main'?'기본 관리자':'부관리자'):'')+'<div class="sec">화면과 알림</div>'+g('dark','다크 모드')+g('nt','새 메시지 알림')+g('fx','알림 효과음')+(window.Notification&&Notification.permission==='default'?'<div class="row"><span>다른 화면을 볼 때도 알림</span><button data-a="perm">허용하기</button></div>':'')+(APP?g('bg','앱을 닫아도 알림 받기')+'<div class="row"><span>알림이 늦거나 안 올 때</span><button data-a="batt">배터리 제한 풀기</button></div>':'')+'<div class="sec">모스부호 재생</div>'+g('snd','소리')+g('flash','화면 깜빡임 <span class="mu">(빛에 민감하면 끄세요)</span>')+(navigator.vibrate?g('vib','진동'):'')+g('autoMe','보낸 메시지 자동 재생')+g('autoRx','받은 메시지 자동 재생')+r('vol','소리 크기',0,1,.05)+r('wpm','속도',5,30,1)+r('hz','음 높이',400,1000,10)+'<div class="row"><span>지금 설정으로 듣기</span><button data-a="test">SOS 재생</button></div>'+(IP?'<div class="sec">앱</div><div class="row"><span>홈 화면에 앱으로 설치</span><button data-a="inst">설치</button></div>':'')+`<div class="sec">계정</div><div class="row"><span>구글 계정</span><span class="mu e">${esc(email)}</span></div><div class="bt" style="padding:8px 10px"><button data-a="out">로그아웃</button><button class="dan" data-a="bye">회원 탈퇴</button></div>`}
};
const VU={vol:()=>Math.round(S.vol*100)+'%',wpm:()=>S.wpm+' WPM',hz:()=>S.hz+' Hz'};
$('#ls').addEventListener('input',e=>{const k=e.target.dataset.s;if(!k)return;S[k]=e.target.type==='checkbox'?+e.target.checked:+e.target.value;sv();theme();if(k==='bg')APP?.bg(!!S.bg);if(VU[k])$('#v_'+k).textContent=VU[k]()});
$('#ls').addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('.it')){e.preventDefault();e.target.click()}});
let IP=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();IP=e;draw()});

/* ───── 배우기 ───── */
let Q=null;function openP(k){closeRoom();page=k;opn();const t={tko:'한글 모스부호표',ten:'영문·숫자 모스부호표',qzl:'듣기 퀴즈',qzr:'보기 퀴즈',tr:'번역기',rank:'퀴즈 랭킹'}[k];$('#main').innerHTML=`<div class="hd"><button class="bk" data-a="back" aria-label="뒤로">‹</button><h3>${t}</h3></div><div class="pg"><div id="pg"></div></div>`;draw();
  const e=$('#pg');if(k==='tko'||k==='ten')e.innerHTML='<div class="tb">'+Object.entries(k==='tko'?KO:EN).map(([a,b])=>`<button data-a="ch" data-v="${b}"><b>${esc(a)}</b><span>${sym(b)}</span></button>`).join('')+'</div>'+(k==='tko'?'<p class="mu">ㄲ, ㄸ 같은 쌍자음은 같은 글자를 두 번, ㅘ, ㅢ 같은 모음은 두 모음으로 나눠서 보냅니다.</p>':'');
  if(k==='tr'){e.innerHTML=`<label class="fld"><span>글자</span><textarea id="ta" maxlength="300" placeholder="여기에 글자를 쓰면 모스부호로 바뀝니다"></textarea></label><label class="fld"><span>모스부호</span><textarea id="tb" placeholder="점은 . 선은 - 단어 사이는 / 입니다"></textarea></label><div class="mo" id="pl_tr"></div><div class="bt"><button class="pri" data-a="ptr">재생</button><button data-a="ctr">모스부호 복사</button><button data-a="lg2" id="l2">${S.lg==='ko'?'한글':'영문'}로 해석</button></div>`;const a=$('#ta'),b=$('#tb');a.oninput=()=>{stop();$('#pl_tr').innerHTML='';b.value=enc(a.value)};b.oninput=()=>{stop();$('#pl_tr').innerHTML='';a.value=dec(norm(b.value),S.lg)}}
  if(k==='rank'){e.innerHTML='<div class="spin"></div>';getDocs(query(C('scores'),orderBy('s','desc'),limit(20))).then(q=>{if(page!==k)return;e.innerHTML=q.docs.map((x,i)=>`<div class="ch"><b style="width:28px">${i+1}</b><span class="g">${esc(x.data().nick)}</span><b>${x.data().s}점</b></div>`).join('')||'<div class="empty"><p>아직 기록이 없습니다.<br>퀴즈를 풀고 첫 번째로 이름을 올려 보세요.</p></div>'}).catch(fail)}
  if(k[0]==='q'){Q={k,n:0,s:0,life:3,set:S.lg};qz()}}
function qz(){
  const e=$('#pg');if(Q.life<=0){const s=Q.s;e.innerHTML=`<div class="qz"><div class="big">${s}점</div><p>${s>=100?'훌륭합니다!':'계속하면 귀가 트입니다.'}</p></div><div class="bt"><button class="pri" data-a="page" data-v="${Q.k}">다시 하기</button><button data-a="page" data-v="rank">랭킹 보기</button></div>`;
    return getDoc(D('scores',uid)).then(d=>{if(s&&(!d.exists()||d.data().s<s))return setDoc(D('scores',uid),{nick:ME.nick,s,ts:now()}).then(()=>tt('최고 기록입니다!'))}).catch(()=>{})}
  const T=Object.entries(Q.set==='ko'?KO:EN).filter(([a])=>Q.set==='ko'||/[A-Z0-9]/.test(a));for(let i=0;i<4;i++){const j=i+Math.random()*(T.length-i)|0;[T[i],T[j]]=[T[j],T[i]]}const o=T.slice(0,4);Q.a=o[Math.random()*4|0];Q.n++;Q.done=0;
  e.innerHTML=`<div class="row"><span>${Q.s}점</span><span aria-label="남은 기회 ${Q.life}">${'❤️'.repeat(Q.life)}</span><button data-a="qlg">${Q.set==='ko'?'한글':'영문'}</button></div><div class="qz">${Q.k==='qzl'?`<button class="pri" data-a="ch" data-v="${Q.a[1]}">🔊 다시 듣기</button>`:`<div class="big">${sym(Q.a[1])}</div>`}</div><div class="op">${o.map(([a])=>`<button data-a="ans" data-v="${esc(a)}">${esc(a)}</button>`).join('')}</div>`;if(Q.k==='qzl')play('qz'+Q.n,Q.a[1],1)
}

/* ───── 프로필 수정 + AI 이미지 ───── */
let AIUP=null;
function editProfile(first){
  if(first)show('load');let am='',as_='',ph=first?'e:'+EMO[Math.random()*EMO.length|0]:ME.photo,pt=first?'emoji':ME.pt,busy=0;const g=first?(U.displayName||'').replace(/[^가-힣A-Za-z0-9_]/g,'').slice(0,12):ME.nick;
  const e=md(`<h3>${first?'프로필을 만들어 주세요':'내 프로필'}</h3><div class="c" id="pp"></div><div class="bt"><button data-up>사진 올리기</button><button data-em>이모지 고르기</button></div><div class="ems" id="pe" hidden>${EMO.map(x=>`<button data-e="${x}">${x}</button>`).join('')}</div>
  <label class="fld"><span>닉네임 (한글·영문·숫자 2~12자)</span><input id="pn" maxlength="12" value="${esc(g)}" autocomplete="off"></label><label class="fld"><span>상태 메시지</span><input id="ps" maxlength="40" value="${esc(first?'모스부호로 통신 중':ME.st)}"></label>${first?'':'<div class="box" id="pa"></div>'}
  <div class="bt">${first?'<button data-a="out">다른 계정</button>':'<button data-x>취소</button>'}<button class="pri" data-ok>${first?'시작하기':'저장'}</button></div>`,first),q=s=>e.querySelector(s);
  const pv=()=>{q('#pp').innerHTML=av(ph,'l')};pv();
  q('[data-up]').onclick=async()=>{const f=await pickF();if(!f)return;const d=await crop(f);if(d){ph=d;pt='upload';pv()}};
  q('[data-em]').onclick=()=>{q('#pe').hidden=!q('#pe').hidden};q('#pe').onclick=x=>{const v=x.target.dataset.e;if(v){ph='e:'+v;pt='emoji';pv()}};
  /* 권한 요청 → 관리자가 승인하면 이 자리에서 바로 만들기 버튼으로 바뀝니다 */
  const ai=()=>{const b=q('#pa');if(!b||busy)return;const s=AI?.status,ok=role||s==='approved'&&AI.left!==0;
    b.innerHTML='<b>AI 프로필 이미지</b>'+(CF.ai===false?'<p class="mu">지금은 관리자가 AI 기능을 꺼 두었습니다.</p>':ok?`<p class="mu">닉네임의 뜻에 어울리는 그림을 만듭니다. ${role?'관리자는 바로 쓸 수 있습니다.':AI.left>0?`남은 횟수는 ${AI.left}회입니다.`:''} 닉네임이 그림 생성 서비스(Pollinations)로 전송됩니다.</p><select id="sty" aria-label="그림 스타일">${Object.keys(STY).map(k=>`<option>${k}</option>`).join('')}</select><button class="pri" data-gen>닉네임으로 이미지 만들기</button><p class="mu" id="ast" role="status"></p>`:s==='pending'?'<p class="mu">관리자의 승인을 기다리고 있습니다. 승인되면 알려 드립니다.</p><button data-can>요청 취소</button>':`<p class="mu">${s==='denied'?'지난 요청이 거절되었습니다. 다시 요청할 수 있습니다.':s==='revoked'?'권한이 회수되었습니다. 다시 요청할 수 있습니다.':s==='approved'?'승인받은 횟수를 모두 썼습니다. 다시 요청할 수 있습니다.':'관리자에게 권한을 받으면 닉네임에 맞는 이미지를 AI로 만들 수 있습니다.'}</p><input id="why" maxlength="100" placeholder="요청 이유 (선택)"><button class="pri" data-req>권한 요청하기</button>`);
    const as0=b.querySelector('#ast');if(as0){as0.textContent=am;if(as_)b.querySelector('#sty').value=as_}
    const act=(s,f)=>{const x=b.querySelector(s);if(x)x.onclick=()=>f(x).catch(r=>{x.disabled=false;fail(r)})};
    act('[data-req]',async x=>{x.disabled=true;await setDoc(D('aiReq',uid),{nick:ME.nick,why:b.querySelector('#why').value.trim(),status:'pending',ts:now(),left:0,used:AI?.used||0});tt('관리자에게 권한을 요청했습니다')});
    act('[data-can]',()=>deleteDoc(D('aiReq',uid)));
    act('[data-gen]',async x=>{const n=q('#pn').value.trim(),sy=b.querySelector('#sty').value;if(!NICK.test(n))return tt('닉네임을 먼저 확인해 주세요');busy=1;x.disabled=true;as_=sy;const st=t=>{am=t;b.querySelector('#ast').textContent=t};
      try{const d=await makeAI(n,sy,st);if(!role)await updateDoc(D('aiReq',uid),{used:increment(1),left:AI.left===-1?-1:AI.left-1});ph=d;pt='ai';pv();am='완성되었습니다. 저장을 누르면 적용됩니다.'}catch(r){console.error(r);am=r.msg||'이미지를 만들지 못했습니다. 잠시 뒤 다시 시도해 주세요.'}
      busy=0;ai();if(!b.querySelector('#ast'))tt(am)})};
  AIUP=ai;ai();e.onclose=()=>{AIUP=null};
  q('[data-ok]').onclick=async()=>{
    const n=q('#pn').value.trim(),st=q('#ps').value.trim(),k=n.toLowerCase(),b=q('[data-ok]');if(!NICK.test(n))return tt('닉네임은 한글·영문·숫자·밑줄 2~12자입니다');if(busy)return tt('이미지를 만드는 중입니다');b.disabled=true;
    try{const w=writeBatch(db);if(first||k!==ME.nickKey){const s=await getDoc(D('nicks',k));if(s.exists()&&s.data().uid!==uid){b.disabled=false;return tt('이미 쓰고 있는 닉네임입니다')}if(!s.exists())w.set(D('nicks',k),{uid});if(!first)w.delete(D('nicks',ME.nickKey))}
      const d={nick:n,nickKey:k,st,photo:ph,pt};if(first)w.set(D('users',uid),{...d,on:true,seen:now(),created:now()});else w.update(D('users',uid),d);await w.commit();
      e.close();if(first){ME={...d,on:true,seen:Date.now(),created:Date.now()};start();tt(n+'님, 환영합니다!')}else tt('프로필을 저장했습니다')}
    catch(x){b.disabled=false;fail(x)}
  }
}
const STY={'귀여운 캐릭터':'cute mascot character, soft shading, rounded shapes','애니메이션':'anime style portrait, vivid colors','픽셀 아트':'16-bit pixel art','수채화':'gentle watercolor painting','3D 인형':'3d render, clay toy, studio light','네온 사이버':'neon cyberpunk, dark navy and cyan glow'};
async function makeAI(nick,style,st){
  const to=t=>AbortSignal.timeout(t);let what='';st('닉네임의 뜻을 살펴보는 중입니다');
  try{const r=await fetch('https://text.pollinations.ai/'+encodeURIComponent(`You design friendly avatars. A Korean messenger user has the nickname "${nick}". Reply with ONLY one short English phrase (max 18 words) describing one cute, family-friendly character or object that matches the meaning of the nickname. No text in the image, no real people, no brands.`),{signal:to(25e3)});if(r.ok)what=(await r.text()).trim().split('\n')[0].slice(0,180)}catch{}
  if(!what||/[<{]/.test(what))what='a friendly character inspired by the nickname '+nick;
  const u='https://image.pollinations.ai/prompt/'+encodeURIComponent(`profile avatar of ${what}, ${STY[style]||''}, centered, simple background, family friendly, no text`)+`?width=512&height=512&safe=true&private=true&seed=${Math.random()*1e6|0}`;
  for(let i=0;i<4;i++){st('그림을 그리는 중입니다. 10초에서 1분쯤 걸립니다');const r=await fetch(u,{signal:to(9e4)});if(r.ok){const b=await createImageBitmap(await r.blob()),c=document.createElement('canvas');c.width=c.height=320;c.getContext('2d').drawImage(b,0,0,320,320);return out(c)}
    const t=await r.text(),m=t.match(/after (\d+)s/);if(![402,429,500,502,503].includes(r.status))break;for(let s=Math.min(60,(m?+m[1]:12)+2);s>0;s--){st(`무료 생성 순서를 기다리는 중입니다 (${s}초)`);await wait(1e3)}}
  throw{msg:'그림 생성 서비스가 붐빕니다. 1분쯤 뒤에 다시 시도해 주세요.'}
}
const out=c=>{const w=c.toDataURL('image/webp',.86);return w.startsWith('data:image/webp')?w:c.toDataURL('image/jpeg',.86)};
async function crop(f){let b;try{b=await createImageBitmap(f)}catch{tt('열 수 없는 이미지입니다');return null}
  return new Promise(res=>{let v=null,z=1,x=0,y=0;const W=320,k=W/Math.min(b.width,b.height),e=md('<h3>사진 맞추기</h3><canvas class="crop" width="320" height="320"></canvas><p class="mu c">끌어서 옮기고, 아래 막대로 확대하세요</p><input type="range" min="1" max="4" step=".01" value="1" aria-label="확대"><div class="bt"><button data-x>취소</button><button class="pri" data-ok>사용하기</button></div>'),c=e.querySelector('canvas'),g=c.getContext('2d'),zr=e.querySelector('input');
    const d=()=>{const w=b.width*k*z,h=b.height*k*z;x=Math.max(-(w-W)/2,Math.min((w-W)/2,x));y=Math.max(-(h-W)/2,Math.min((h-W)/2,y));g.fillStyle='#fff';g.fillRect(0,0,W,W);g.drawImage(b,(W-w)/2+x,(W-h)/2+y,w,h)};d();
    let p=null;c.onpointerdown=q=>{c.setPointerCapture(q.pointerId);p=[q.clientX,q.clientY]};c.onpointermove=q=>{if(p){const s=W/c.clientWidth;x+=(q.clientX-p[0])*s;y+=(q.clientY-p[1])*s;p=[q.clientX,q.clientY];d()}};c.onpointerup=c.onpointercancel=()=>{p=null};c.onwheel=q=>{q.preventDefault();zr.value=z=Math.max(1,Math.min(4,z-q.deltaY/500));d()};
    zr.oninput=()=>{z=+zr.value;d()};e.querySelector('[data-ok]').onclick=()=>{v=out(c);e.close()};e.onclose=()=>res(v)})}

/* ───── 개발자 모드 (관리자 페이지) ───── */
let at='home',AQ=[],RQ=[],AD=[],US=null,uq='',aOn=0;
function adminSubs(){if(aOn)return;aOn=1;$('#adm').hidden=false;subs.push(()=>{aOn=0;AQ=[];RQ=[];AD=[];US=null});let p0=null;
  sub(C('aiReq'),q=>{AQ=q.docs.map(x=>({...x.data(),id:x.id}));const n=AQ.filter(x=>x.status==='pending');if(p0&&n.some(x=>!p0.includes(x.id)))note('AI 권한 요청','새 요청이 들어왔습니다',()=>{at='ai';openAdmin()});p0=n.map(x=>x.id);abd()});
  sub(query(C('reports'),orderBy('ts','desc'),limit(50)),q=>{RQ=q.docs.map(x=>({...x.data(),id:x.id}));abd()});
  sub(C('admins'),q=>{AD=q.docs.map(x=>({...x.data(),id:x.id}));abd()})}
const pend=()=>AQ.filter(x=>x.status==='pending').length,rop=()=>RQ.filter(x=>x.st==='open').length;
function abd(){const n=pend()+rop();$('#admn').hidden=!n;$('#admn').textContent=n;const f=document.activeElement;if(!$('#admin').hidden&&['home','ai','rep','adms'].includes(at)&&!($('#admin').contains(f)&&f.matches('input,textarea')&&f.value))adm()}
function route(){if(location.hash==='#admin')openAdmin()}addEventListener('hashchange',route);
function openAdmin(){if(!ME)return;if(!role){history.replaceState(history.state,'',location.pathname);return tt('관리자 계정만 들어갈 수 있습니다')}if(location.hash!=='#admin')history.replaceState(history.state,'',location.pathname+'#admin');$('#admin').hidden=false;adm()}
function closeAdmin(){$('#admin').hidden=true;history.replaceState(history.state,'',location.pathname)}
const log=(what,to='')=>addDoc(C('alog'),{by:email,what,to:String(to).slice(0,80),ts:now()}).catch(()=>{});
const card=(id,x,b)=>`<div class="card"><div class="ch">${av(who(id).photo)}<div class="g"><b>${esc(who(id).nick)}</b><div class="mu">${x}</div></div></div><div class="bt">${b}</div></div>`;
async function adm(){
  if(!role)return;const y=$('.pg','#admin')&&$('#admin .pg')?.scrollTop||0,k=at;
  $('#admin').innerHTML=`<div class="hd"><button data-a="cadm" aria-label="닫기">‹</button><h2 class="g">개발자 모드</h2><span class="tag a">${role==='main'?'기본 관리자':'부관리자'}</span></div><div class="at">${[['home','현황'],['ai','AI 권한',pend()],['users','사용자'],['rep','신고',rop()],['app','공지·기능'],['adms','관리자'],['log','기록']].map(([k,n,c])=>`<button class="${at===k?'on':''}" data-a="at" data-v="${k}">${n}${c?` <i class="bdg">${c}</i>`:''}</button>`).join('')}</div><div class="pg"><div id="ap"></div></div>`;const e=$('#ap');
  if(k==='home'){e.innerHTML=`<div class="st"><button data-a="at" data-v="users"><b id="cu">…</b>가입자</button><button data-a="at" data-v="ai"><b>${pend()}</b>AI 권한 대기</button><button data-a="at" data-v="rep"><b>${rop()}</b>처리할 신고</button><button data-a="at" data-v="adms"><b>${AD.length}</b>관리자</button></div><p class="mu">무료 요금제는 하루에 읽기 5만 번, 쓰기 2만 번까지입니다. 넘으면 요금이 나오지 않고 그날만 멈춥니다.</p>`;getCountFromServer(C('users')).then(c=>{const x=$('#cu');if(x)x.textContent=c.data().count}).catch(()=>{})}
  if(k==='ai'){const g=s=>AQ.filter(x=>x.status===s).sort((a,b)=>ms(b.ts)-ms(a.ts)),w=g('pending'),o=g('approved');e.innerHTML=`<h3>승인 대기 ${w.length}</h3>`+(w.map(x=>card(x.id,`${ago(x.ts)} 요청${x.why?' · '+esc(x.why):''}`,`<button class="pri" data-a="aiy" data-v="${x.id}|-1">승인</button><button data-a="aiy" data-v="${x.id}|n">횟수 정해서 승인</button><button class="dan" data-a="ain" data-v="${x.id}|denied">거절</button>`)).join('')||'<p class="mu">기다리는 요청이 없습니다.</p>')+`<h3>권한이 있는 사용자 ${o.length}</h3>`+(o.map(x=>card(x.id,`${x.left===-1?'횟수 제한 없음':'남은 횟수 '+x.left+'회'} · ${x.used||0}회 사용`,`<button class="dan" data-a="ain" data-v="${x.id}|revoked">권한 회수</button>`)).join('')||'<p class="mu">아직 없습니다.</p>')}
  if(k==='users'){if(!US){e.innerHTML='<div class="spin"></div>';try{const[a,b,c]=await Promise.all([getDocs(query(C('users'),orderBy('created','desc'),limit(200))),getDocs(query(C('private'),limit(300))),getDocs(C('bans'))]),em={},bn={};b.forEach(x=>em[x.id]=x.data().email);c.forEach(x=>bn[x.id]=x.data());US=a.docs.map(x=>{const d=x.data();P.set(x.id,d);return{...d,id:x.id,email:em[x.id]||'',ban:bn[x.id]}})}catch(r){US=null;return fail(r)}if(at!==k||!$('#ap'))return}
    $('#ap').innerHTML=`<div class="ch"><input id="uq" placeholder="닉네임 또는 이메일 검색" value="${esc(uq)}"><button data-a="urf" style="flex:none">새로고침</button></div><div id="ul"></div>`;$('#uq').oninput=x=>{uq=x.target.value;ul()};ul()}
  if(k==='rep')e.innerHTML=RQ.map(x=>card(x.to,`${ago(x.ts)} · 신고한 사람 ${esc(who(x.by).nick)} · ${esc(x.why||'이유 없음')}${x.text?`<br>“${esc(x.text)}”`:''}`,x.st==='open'?`${x.mid?`<button data-a="rdel" data-v="${x.id}">메시지 삭제</button>`:''}<button class="dan" data-a="ban" data-v="${x.to}">이용 정지</button><button data-a="rok" data-v="${x.id}">처리 완료</button>`:'<span class="mu">처리 완료</span>')).join('')||'<p class="mu">들어온 신고가 없습니다.</p>';
  if(k==='app')e.innerHTML=`<label class="fld"><span>모든 사용자에게 보일 공지 (비우면 사라집니다)</span><textarea id="nt" maxlength="300">${esc(CF.notice||'')}</textarea></label><button class="pri" data-a="nts">공지 저장</button><label class="row"><span>공개 채팅방</span><input type="checkbox" class="sw" data-c="plaza" ${CF.plaza!==false?'checked':''}></label><label class="row"><span>AI 프로필 이미지 만들기</span><input type="checkbox" class="sw" data-c="ai" ${CF.ai!==false?'checked':''}></label><button data-a="nopen">공개 채팅방 새로 만들기</button>${[...R.values()].filter(r=>r.type==='open').map(r=>`<div class="ch">${av(r.photo,'s')}<span class="g">${esc(r.name)}</span><button class="dan" data-a="dopen" data-v="${r.id}">삭제</button></div>`).join('')}`;
  if(k==='adms')e.innerHTML=(role==='main'?'<div class="ch"><input id="ae" type="email" placeholder="부관리자로 추가할 구글 이메일" autocomplete="off"><button class="pri" data-a="aad" style="flex:none">추가</button></div>':'<p class="mu">관리자 추가와 삭제는 기본 관리자만 할 수 있습니다.</p>')+[...AD].sort((a,b)=>a.role>b.role?1:-1).map(x=>`<div class="card"><div class="ch"><b class="g">${esc(x.id)}</b><span class="tag ${x.role==='main'?'a':''}">${x.role==='main'?'기본 관리자':'부관리자'}</span>${role==='main'&&x.role!=='main'?`<button class="dan" data-a="adl" data-v="${esc(x.id)}">삭제</button>`:''}</div></div>`).join('');
  if(k==='log'){e.innerHTML='<div class="spin"></div>';getDocs(query(C('alog'),orderBy('ts','desc'),limit(60))).then(q=>{if(at===k&&$('#ap'))$('#ap').innerHTML=q.docs.map(x=>{const d=x.data();return`<div class="row"><span class="mu">${when(d.ts)}</span><span class="g">${esc(d.what)}${d.to?' · '+esc(d.to):''}</span><span class="mu e">${esc(d.by)}</span></div>`}).join('')||'<p class="mu">아직 기록이 없습니다.</p>'}).catch(fail)}
  $('#admin .pg').scrollTop=y
}
function ul(){const q=uq.trim().toLowerCase();$('#ul').innerHTML=US.filter(u=>!q||u.nick.toLowerCase().includes(q)||u.email.includes(q)).map(u=>{const a=AD.find(x=>x.id===u.email);return`<div class="it" data-a="um" data-v="${u.id}">${av(u.photo,'',on(u))}<div class="g"><b>${esc(u.nick)}</b> ${a?`<span class="tag a">${a.role==='main'?'기본 관리자':'부관리자'}</span>`:''}${u.ban?'<span class="tag r">정지</span>':''}<div class="mu e">${esc(u.email)}</div></div><button data-a="um" data-v="${u.id}">관리</button></div>`}).join('')||'<p class="mu">찾는 사용자가 없습니다.</p>'}
function um(id){const u=US?.find(x=>x.id===id);if(!u)return;const a=AD.find(x=>x.id===u.email),r=AQ.find(x=>x.id===id);
  md(`<div class="c">${av(u.photo,'l')}</div><div class="c"><h3>${esc(u.nick)}</h3><p class="mu">${esc(u.email)}</p><p>${esc(u.st)}</p><p class="mu">${dy(u.created)} 가입</p></div><div class="mn">${r?.status==='approved'?`<button data-x data-a="ain" data-v="${id}|revoked">AI 이미지 권한 회수</button>`:`<button data-x data-a="aiy" data-v="${id}|-1">AI 이미지 권한 주기</button>`}<button data-x data-a="rst" data-v="${id}">프로필 초기화</button>${role==='main'&&u.email&&a?.role!=='main'?a?`<button data-x data-a="adl" data-v="${esc(u.email)}">부관리자에서 삭제</button>`:`<button data-x data-a="aad" data-v="${esc(u.email)}">부관리자로 추가</button>`:''}${id!==uid&&a?.role!=='main'&&(role==='main'||!a)?u.ban?`<button data-x data-a="unban" data-v="${id}">이용 정지 풀기</button>`:`<button class="dan" data-x data-a="ban" data-v="${id}">이용 정지</button>`:''}</div><button data-x>닫기</button>`)}
$('#admin').addEventListener('change',e=>{const k=e.target.dataset.c;if(k)setDoc(D('config','app'),{[k]:e.target.checked},{merge:true}).then(()=>log((k==='ai'?'AI 이미지 ':'공개 채팅방 ')+(e.target.checked?'켜기':'끄기'))).catch(fail)});

/* ───── 버튼 동작 ───── */
const A={
  login,ext(){const u=location.href;location.href=/KAKAOTALK/i.test(UA)?'kakaotalk://web/openExternal?url='+encodeURIComponent(u):/Android/i.test(UA)?'intent://'+u.replace(/^https?:\/\//,'')+'#Intent;scheme=https;package=com.android.chrome;end':u},
  async out(){flushN();if(ME)await updateDoc(D('users',uid),{on:false,seen:now()}).catch(()=>{});await signOut(auth)},
  tab(v){if(ME){tab=v;draw(1)}},hideN(){S.hideN=CF.notice;sv();$('#notice').hidden=true},edit:()=>editProfile(),back(){if(history.state?.o)history.back();else{closeRoom();draw()}},
  room:openRoom,npc:openN,page:openP,user:v=>userCard(v),add:()=>addFriend(),dm,rq:reqFriend,ng:newGroup,info,menu,send,
  async plaza(){await setDoc(D('rooms','plaza'),{type:'open',name:'모스 광장',photo:'e:📡',members:[],owner:'',last:{t:'',u:'',ts:now()},cnt:0,rc:{},ty:{},created:now()});await ready('plaza')},
  async share(){const u=location.origin+location.pathname+'?add='+encodeURIComponent(ME.nick);if(navigator.share&&matchMedia('(pointer:coarse)').matches)return navigator.share({title:'MORSE TALK',text:ME.nick+'님이 MORSE TALK에 초대했습니다',url:u}).catch(()=>{});await navigator.clipboard.writeText(u);tt('초대 링크를 복사했습니다')},
  async okf(v){await updateDoc(D('fr',frId(v)),{st:'ok',ts:now()});tt(who(v).nick+'님과 친구가 되었습니다')},
  async unf(v){if(F.get(v)?.st==='ok'&&!await ask(who(v).nick+'님을 친구에서 삭제할까요?','삭제',1))return;await deleteDoc(D('fr',frId(v)))},
  async blk(v){if(!await ask(who(v).nick+'님을 차단할까요? 서로 메시지를 보낼 수 없게 됩니다.','차단',1))return;await setDoc(D('blocks',uid+'_'+v),{by:uid,to:v});if(F.has(v))await deleteDoc(D('fr',frId(v)));tt('차단했습니다')},
  async unb(v){await deleteDoc(D('blocks',uid+'_'+v));tt('차단을 풀었습니다')},
  async rep(v){const[to,mid]=v.split('|'),m=mid&&find(mid),rid=cur||'',why=await inp('신고하기',{sub:m?'이 메시지가 관리자에게 전달됩니다.':'이 사용자를 관리자에게 신고합니다.',ph:'신고 이유',max:200,ok:'신고'});if(why===null)return;await addDoc(C('reports'),{by:uid,to,rid,mid:mid||'',text:m?(m.t||'(사진)').slice(0,500):'',why,ts:now(),st:'open'});tt('신고를 접수했습니다')},
  emt(){$('#em').hidden=!$('#em').hidden;$('#key').hidden=true;pvw();btm()},keyt(){$('#key').hidden=!$('#key').hidden;$('#em').hidden=true;pvw();btm();if(!$('#key').hidden)$('#kb').focus()},emo(v){$('#in').value+=v;pvw()},
  lg(){S.lg=S.lg==='ko'?'en':'ko';sv();$('#lb').textContent=S.lg==='ko'?'한글':'영문';pvw()},kbs(){keyer.clr?.();const i=$('#in');i.value=i.value.replace(/(\s*\/\s*|\s*[^\s]\s*)$/,'');pvw()},kcl(){keyer.clr?.();$('#in').value='';pvw()},
  pic:()=>sendPic(),play(v){const m=find(v);if(m?.m)play(v,m.m)},more(){lim+=40;paint.keep=1;loadMs()},re(v){const m=find(v);setRe({id:v,n:who(m.u).nick,t:(m.t||'사진').slice(0,60)})},unre:()=>setRe(null),
  zoom(v,b){md(`<img src="${b.src}" alt="" style="width:100%;border-radius:12px"><div class="bt"><button data-x data-a="menu" data-v="${v}">메뉴</button><button data-x>닫기</button></div>`)},
  async cp(v){await navigator.clipboard.writeText(v);tt('복사했습니다')},
  async rx(v){const i=v.indexOf('|'),id=v.slice(0,i),e=v.slice(i+1),m=find(id);await updateDoc(D('rooms',cur,'msgs',id),{['rx.'+uid]:m.rx?.[uid]===e?deleteField():e})},
  async del(v){if(!await ask('이 메시지를 삭제할까요?','삭제',1))return;if(npc){NS.ch[npc]=NS.ch[npc].filter(m=>m.id!==v);saveN();return paint()}const m=find(v),r=R.get(cur);await updateDoc(D('rooms',cur,'msgs',v),{t:'',m:'',del:true,img:deleteField(),re:deleteField()});if(m&&m.u!==uid)log('메시지 삭제',who(m.u).nick);else if(r&&m?.n===r.cnt)await updateDoc(D('rooms',cur),{last:{t:'삭제된 메시지입니다',u:uid,ts:r.last.ts}}).catch(()=>{})},
  find(){const e=md('<h3>대화 검색</h3><input placeholder="불러온 메시지에서 찾기"><div id="fr"></div>',0,1),i=e.querySelector('input');i.oninput=()=>{const q=i.value.trim().toLowerCase();e.querySelector('#fr').innerHTML=q?msgs.filter(m=>m.t?.toLowerCase().includes(q)).reverse().slice(0,30).map(m=>`<div class="it" data-x data-a="go" data-v="${m.id}"><div class="g"><span class="mu">${esc(who(m.u).nick)} · ${when(m.ts)}</span><br>${esc(m.t.slice(0,80))}</div></div>`).join('')||'<p class="mu">찾은 메시지가 없습니다.</p>':''}},
  go(v){$('#m'+v)?.scrollIntoView({block:'center'})},
  pin(){S.pin[cur]=S.pin[cur]?0:1;sv();draw()},mut(){S.mute[cur]=S.mute[cur]?0:1;sv();draw()},
  async gname(){const v=await inp('채팅방 이름',{val:R.get(cur).name,max:30});if(v)await updateDoc(D('rooms',cur),{name:v})},async gpic(){const id=cur,f=await pickF(),d=f&&await crop(f);if(d)await updateDoc(D('rooms',id),{photo:d})},
  async inv(){const id=cur,m=await pickFr('초대할 친구를 고르세요',R.get(id).members,'초대');if(!m)return;await updateDoc(D('rooms',id),{members:arrayUnion(...m)});await post({k:'sys',t:m.map(x=>who(x).nick).join(', ')+'님을 초대했습니다'})},
  async kick(v){if(!await ask(who(v).nick+'님을 내보낼까요?','내보내기',1))return;await updateDoc(D('rooms',cur),{members:arrayRemove(v)});await post({k:'sys',t:who(v).nick+'님을 내보냈습니다'})},
  async leave(){const id=cur,r=R.get(id);if(!await ask('채팅방에서 나갈까요?','나가기',1))return;await post({k:'sys',t:'나갔습니다'});await updateDoc(D('rooms',id),{members:arrayRemove(uid),...(r.owner===uid?{owner:r.members.find(x=>x!==uid)||uid}:{})})},
  npcc(v){const n=N.find(x=>x.id===v),a=NS.af[v]||0;md(`<div class="c">${av('e:'+n.av,'l')}</div><div class="c"><h3>${n.nm}</h3><p>${n.bio}</p></div><div class="bar"><i style="width:${a}%"></i></div><p class="mu c">호감도 ${a}/100 · ${LV[tier(a)]}</p><div class="bt"><button class="dan" data-x data-a="nrs" data-v="${v}">대화 초기화</button><button data-x>닫기</button></div>`)},
  async nrs(v){if(!await ask('대화 내용과 호감도를 모두 지울까요?','지우기',1))return;NS.ch[v]=[];NS.af[v]=0;NS.mem[v]={};for(let i=1;i<5;i++)delete NS.ev[v+i];saveN();paint();hd();draw()},
  batt:()=>APP.battery(),test:()=>play('t','... --- ...'),async perm(){const p=await Notification.requestPermission();tt(p==='granted'?'알림을 켰습니다':'브라우저 설정에서 알림을 허용해 주세요');draw()},async inst(){await IP.prompt();IP=null;draw()},
  async bye(){const v=await inp('회원 탈퇴',{sub:'프로필, 친구, NPC 기록이 모두 지워지고 되돌릴 수 없습니다. 계속하려면 “탈퇴”라고 입력해 주세요.',ok:'탈퇴하기'});if(v!=='탈퇴')return;const w=[...F.keys()].map(k=>deleteDoc(D('fr',frId(k))));for(const r of R.values())if(r.type==='group')w.push(updateDoc(D('rooms',r.id),{members:arrayRemove(uid),...(r.owner===uid?{owner:r.members.find(x=>x!==uid)||uid}:{})}));await Promise.allSettled(w);const k=ME.nickKey;ME=null;clearTimeout(nT);nT=0;await Promise.allSettled([deleteDoc(D('users',uid)),deleteDoc(D('nicks',k)),deleteDoc(D('npc',uid)),deleteDoc(D('aiReq',uid)),deleteDoc(D('scores',uid)),deleteDoc(D('private',uid))]);await deleteUser(auth.currentUser).catch(()=>signOut(auth));tt('탈퇴했습니다')},
  ch(v){play('ch',v,1)},ptr(){const m=norm($('#tb').value);if(m)play('tr',m);else tt('먼저 글자를 입력해 주세요')},ctr(){return A.cp($('#tb').value)},lg2(){S.lg=S.lg==='ko'?'en':'ko';sv();$('#l2').textContent=(S.lg==='ko'?'한글':'영문')+'로 해석';$('#ta').value=dec(norm($('#tb').value),S.lg)},
  qlg(){S.lg=Q.set=Q.set==='ko'?'en':'ko';sv();qz()},async ans(v,b){if(Q.done)return;Q.done=1;stop();const ok=v===Q.a[0];$$('.op button').forEach(x=>{if(x.dataset.v===Q.a[0])x.classList.add('ok')});if(ok){Q.s+=10;if(S.fx)tone(110,990,.6)}else{Q.life--;b.classList.add('no');if(S.fx)tone(220,220,.6)}const q=Q;await wait(ok?600:1500);if(Q===q&&page===q.k)qz()},
  /* 관리자 */
  admin:openAdmin,cadm:closeAdmin,at(v){at=v;if(v==='users')US=null;return adm()},urf(){US=null;return adm()},um,
  async aiy(v){let[id,n]=v.split('|');if(n==='n'){const x=await inp('몇 번까지 만들 수 있게 할까요?',{val:'5',max:3,ok:'승인'});if(x===null)return;n=parseInt(x);if(!(n>0))return tt('1 이상의 숫자를 입력해 주세요')}const o=AQ.find(x=>x.id===id),p=await needP(id);await setDoc(D('aiReq',id),{nick:p?.nick||'',why:o?.why||'',status:'approved',left:+n,used:o?.used||0,ts:now()});log('AI 권한 승인'+(+n>0?` (${n}회)`:''),p?.nick);tt('권한을 주었습니다')},
  async ain(v){const[id,s]=v.split('|');await updateDoc(D('aiReq',id),{status:s,ts:now()});log(s==='denied'?'AI 권한 거절':'AI 권한 회수',who(id).nick);tt(s==='denied'?'요청을 거절했습니다':'권한을 회수했습니다')},
  async ban(v){const p=await needP(v),w=await inp((p?.nick||'')+'님 이용 정지',{sub:'본인에게 보일 사유를 적어 주세요.',ph:'예: 욕설',max:100,ok:'정지'});if(w===null)return;await setDoc(D('bans',v),{why:w,by:email,ts:now()});log('이용 정지: '+w,p?.nick);US=null;adm();tt('이용을 정지했습니다')},
  async unban(v){await deleteDoc(D('bans',v));log('이용 정지 해제',who(v).nick);US=null;adm();tt('정지를 풀었습니다')},
  async rst(v){const u=US.find(x=>x.id===v);if(!await ask(u.nick+'님의 닉네임, 사진, 상태 메시지를 초기화할까요?','초기화',1))return;const n='사용자'+(1e4+Math.random()*9e4|0),w=writeBatch(db);w.set(D('nicks',n),{uid:v});w.delete(D('nicks',u.nickKey));w.update(D('users',v),{nick:n,nickKey:n,st:'',photo:'e:👤',pt:'emoji'});await w.commit();log('프로필 초기화',u.nick);US=null;adm()},
  async rdel(v){const r=RQ.find(x=>x.id===v);await updateDoc(D('rooms',r.rid,'msgs',r.mid),{t:'',m:'',del:true,img:deleteField(),re:deleteField()});log('신고된 메시지 삭제',who(r.to).nick);tt('메시지를 삭제했습니다')},rok:v=>updateDoc(D('reports',v),{st:'done'}),
  async nts(){await setDoc(D('config','app'),{notice:$('#nt').value.trim()},{merge:true});log('공지 수정');tt('공지를 저장했습니다')},
  async nopen(){const n=await inp('공개 채팅방 이름',{max:30,ok:'만들기'});if(!n)return;await addDoc(C('rooms'),{type:'open',name:n,photo:'e:📢',members:[],owner:'',last:{t:'',u:'',ts:now()},cnt:0,rc:{},ty:{},created:now()});log('공개방 만들기',n);setTimeout(adm,400)},
  async dopen(v){const r=R.get(v);if(!await ask(r.name+' 채팅방을 삭제할까요?','삭제',1))return;await deleteDoc(D('rooms',v));log('공개방 삭제',r.name);setTimeout(adm,400)},
  async aad(v){const m=(v||$('#ae')?.value||'').trim().toLowerCase();if(!/^[^\s@\/]+@[^\s@\/]+\.[^\s@\/]+$/.test(m))return tt('이메일 주소를 확인해 주세요');if(m===email)return tt('기본 관리자 본인입니다');if(!await ask(m+' 계정을 부관리자로 추가할까요?','추가'))return;if($('#ae'))$('#ae').value='';await setDoc(D('admins',m),{role:'sub',ts:now()});log('부관리자 추가',m);tt('부관리자로 추가했습니다')},
  async adl(v){if(!await ask(v+' 계정을 부관리자에서 삭제할까요?','삭제',1))return;await deleteDoc(D('admins',v));log('부관리자 삭제',v);tt('부관리자에서 삭제했습니다')}
};
document.addEventListener('click',async e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled||e.target.closest('a'))return;try{await A[b.dataset.a]?.(b.dataset.v,b)}catch(x){fail(x)}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){const m=$$('.md').at(-1);if(m){if(!m.dataset.lock)m.close()}else if(!$('#admin').hidden)closeAdmin();else if(cur||npc||page)A.back()}});
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
