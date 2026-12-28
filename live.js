/* Live data through Firebase: anonymous sign-in, one secret word per seat. */
{
const V='https://www.gstatic.com/firebasejs/11.6.1/',C=window.FIREBASE_CONFIG||{};
const ok=C.apiKey&&C.projectId&&!/PASTE/.test(C.apiKey+C.projectId);
window.squad={setup:!!ok};
const link=ok?(async()=>{
 const[A,U,F]=await Promise.all(['app','auth','firestore'].map(m=>import(V+'firebase-'+m+'.js')));
 const app=A.initializeApp(C),auth=U.getAuth(app);
 await auth.authStateReady();if(!auth.currentUser)await U.signInAnonymously(auth);
 const uid=auth.currentUser.uid,fs=F.getFirestore(app),opt={includeMetadataChanges:true};
 const snap=s=>({id:s.id,exists:s.exists(),data:()=>s.data(),metadata:s.metadata});
 const ref=p=>F.doc(fs,p);
 const doc=p=>({get:async()=>snap(await F.getDoc(ref(p))),set:d=>F.setDoc(ref(p),d),update:d=>F.setDoc(ref(p),d,{merge:true}),delete:()=>F.deleteDoc(ref(p)),onSnapshot:(f,e)=>F.onSnapshot(ref(p),opt,s=>f(snap(s)),e)});
 const col=(p,q=[])=>({orderBy:(k,d)=>col(p,[...q,F.orderBy(k,d)]),limit:n=>col(p,[...q,F.limit(n)]),onSnapshot(f,e){
  if(p!=='seats')return F.onSnapshot(F.query(F.collection(fs,p),...q),opt,s=>f({docs:s.docs.map(snap),metadata:s.metadata}),e);
  /* seats: show which are taken, and mark the one this device unlocked */
  let taken=null,mine;const go=()=>{if(taken&&mine!==undefined)f({metadata:{fromCache:false},docs:taken.map(id=>({id,exists:true,data:()=>({uid:id===mine?uid:'taken'})}))})};
  F.onSnapshot(F.collection(fs,p),s=>{taken=s.docs.map(d=>d.id);go()},e);
  F.onSnapshot(ref('devices/'+uid),s=>{mine=s.exists()?s.data().seat:null;go()},e)}});
 const hash=async(s,w)=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('sentinel:'+C.projectId+':'+s+':'+w.normalize('NFC').trim())))].map(b=>b.toString(16).padStart(2,'0')).join('');
 squad.claim=async(seat,word,taken)=>{const pin=await hash(seat,word),go=async first=>{const b=F.writeBatch(fs);if(first)b.set(ref('pins/'+seat),{pin});b.set(ref('devices/'+uid),{seat,pin});b.set(ref('seats/'+seat),{taken:true});await b.commit()};
  if(taken)return go(false);try{await go(true)}catch(e){if(e.code!=='permission-denied')throw e;await go(false)}};
 squad.leave=()=>F.deleteDoc(ref('devices/'+uid));
 return{db:{doc,collection:p=>col(p)},user:{id:async()=>uid,can:async()=>true}}
})():Promise.resolve(local());
/* Until config.js is filled in: a trial that lives in this browser only. */
function local(){
 squad.local=true;const K='sentinel-trial',L=[];let S={};try{S=JSON.parse(localStorage.getItem(K))||{}}catch{}
 const put=()=>{try{localStorage.setItem(K,JSON.stringify(S))}catch{}L.forEach(f=>f())};
 const mix=(a,b)=>{const o={...a};for(const k in b)o[k]=b[k]&&typeof b[k]==='object'?mix(o[k],b[k]):b[k];return o};
 const md={fromCache:false},sn=p=>({id:p.split('/').pop(),exists:p in S,data:()=>S[p],metadata:md}),on=g=>{L.push(g);setTimeout(g)};
 const doc=p=>({get:async()=>sn(p),set:async d=>{S[p]=d;put()},update:async d=>{S[p]=mix(S[p],d);put()},delete:async()=>{delete S[p];put()},onSnapshot:f=>on(()=>f(sn(p)))});
 const col=(p,o,n=1e4)=>({orderBy:k=>col(p,k,n),limit:m=>col(p,o,m),onSnapshot:f=>on(()=>{const d=Object.keys(S).filter(k=>k.startsWith(p+'/')).map(sn);if(o)d.sort((a,b)=>b.data()[o]-a.data()[o]);f({docs:d.slice(0,n),metadata:md})})});
 const free=()=>{for(const k in S)if(k.startsWith('seats/'))delete S[k]};
 squad.claim=async s=>{free();S['seats/'+s]={uid:'me'};put()};squad.leave=async()=>{free();put()};
 return{db:{doc,collection:p=>col(p)},user:{id:async()=>'me',can:async()=>true}}}
link.catch(e=>{console.error(e);squad.error=/configuration-not-found|admin-restricted|operation-not-allowed/.test(e?.code)?'Turn on Anonymous sign-in in Firebase Authentication':/api-key|invalid-app/.test(e?.code)?'Check the values in config.js':'Could not reach Firebase'});
window.claude={use:async n=>(await link)[n]||null};
}
