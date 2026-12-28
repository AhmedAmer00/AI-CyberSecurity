{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const R=[['fadel','Fadel','#e2231a','#fff'],['khalefa','Khalefa','#2f6bff','#fff'],['mousl','Mousl','#2fc46c','#18181a'],['amer','Amer','#ff8a1f','#18181a'],['hosary','Hosary','#ffffff','#18181a']].map(([id,name,p,q])=>({id,name,p,q}));
const by=Object.fromEntries(R.map(r=>[r.id,r]));
const chip=(r,s='')=>`<span class="c ${s}" style="--p:${r.p};--q:${r.q}" title="${r.name}">${r.name[0]}</span>`;
const STEP=[['b','Break',40],['u','Understand',20],['d','Defend',40],['p','Ship proof',50]];
const I={q:{id:'q',pts:100,name:'Qualifying lap'}},ORDER=['q'];
P.forEach((p,i)=>{p[2].forEach((s,j)=>{const n=i*2+j+1;STEP.forEach(([k,l,v],x)=>{const id='s'+n+k;I[id]={id,pts:v,name:`Sprint ${n}, ${l.toLowerCase()}`,text:s[x+2],label:l,sprint:n,proof:k==='p'};ORDER.push(id)})});const id='b'+(i+1);I[id]={id,pts:300,name:'Boss '+(i+1)+', '+p[3][0],text:p[3][1],boss:1,proof:1};ORDER.push(id)});
const MAX=ORDER.reduce((a,k)=>a+I[k].pts,0),DAY=864e5;
$('needs').innerHTML=NEEDS.map(n=>`<div class="need"><b>${n[0]}</b><span>${n[1]}</span><span class="tag ${n[2]}">${n[2]}</span></div>`).join('');

let db=null,uid=null,room=null,ready=false,dead=false,canW=null,me=null,view=null,tab='race',proofId=null;
let pl={},seats={},feed=[],checks={},duels=[],start=null,online=new Set(),nowT=Date.now();
const done=(r,k)=>+(pl[r]?.done?.[k]||0);
const checkOf=(r,k)=>{const c=checks[r+'~'+k];return c&&c.by!==r&&by[c.by]&&c.ts>=done(r,k)&&done(r,k)?c:null};
const first=k=>{let b=null;for(const r of R){const t=done(r.id,k);if(t&&(!b||t<b.t))b={id:r.id,t}}return b?.id};
const duelRes=d=>{const a=done(d.from,d.item),b=done(d.to,d.item),ok=t=>t&&t>=d.ts&&t<=d.due;const A=ok(a)?a:1/0,B=ok(b)?b:1/0;return A===1/0&&B===1/0?(nowT>d.due?'expired':null):A<=B?d.from:d.to};
function score(r){let pts=0,core=0,wk=0,n=0,firsts=0,sent=[];const add=(v,t)=>{pts+=v;if(t>nowT-7*DAY)wk+=v};
 for(const k of ORDER){const t=done(r,k);if(!t)continue;n++;sent.push(t);const it=I[k],c=it.boss?checkOf(r,k):null;core+=it.pts;add(it.boss?150:it.pts,t);if(c)add(150,c.ts);if(it.proof&&first(k)===r){firsts++;add(20,t)}}
 let wins=0;duels.forEach(d=>{if(duelRes(d)===r){wins++;add(40,done(r,d.item))}});
 const D=t=>{const x=new Date(t);return Math.round(Date.UTC(x.getFullYear(),x.getMonth(),x.getDate())/DAY)},days=new Set(sent.map(D));let s=0,d=D(nowT);if(!days.has(d))d--;while(days.has(d--))s++;
 return{r,pts,wk,n,firsts,wins,streak:s,pct:core/MAX}}
const RANK=[[.95,'Job ready'],[.75,'Red team automator'],[.58,'Cloud defender'],[.42,'Agent auditor'],[.25,'RAG defender'],[.08,'Prompt breaker'],[0,'Rookie']],rank=p=>RANK.find(x=>p>=x[0])[1];
const week=()=>start?Math.floor((nowT-new Date(start+'T00:00').getTime())/(7*DAY))+1:null;
const table=()=>R.map(r=>score(r.id)).sort((a,b)=>b.pts-a.pts||b.pct-a.pct||R.indexOf(by[a.r])-R.indexOf(by[b.r]));
const ago=t=>{const m=Math.max(0,Math.round((nowT-t)/6e4));return m<1?'just now':m<60?m+' min ago':m<1440?Math.floor(m/60)+' h ago':new Date(t).toLocaleDateString([], {day:'numeric',month:'short'})};
let tt;const say=s=>{$('seatMsg').textContent=s||''};const toast=s=>{(document.querySelector('dialog[open]')||document.body).append($('toast'));$('toast').textContent=s;$('toast').hidden=false;clearTimeout(tt);tt=setTimeout(()=>$('toast').hidden=true,3500)};
const can=()=>!!(db&&ready&&!dead&&canW!==false&&me);
const need=()=>{if(can())return true;if(!db||!ready||dead)toast('Live data is not connected yet.');else if(canW===false)toast('You can watch. Pick your seat to play.');else{openSeats()}return false};

/* circuit */
const NS='M300 385H500C610 385 610 235 500 235H420C340 235 400 75 290 75H150C40 75 40 385 150 385Z';
$('track').innerHTML=`<path d="${NS}" fill="none" stroke="#fff" stroke-width="112"/><path d="${NS}" fill="none" stroke="#e2231a" stroke-width="112" stroke-dasharray="20 20"/><path id="road" d="${NS}" fill="none" stroke="#2b2b2f" stroke-width="98"/><g id="paint"></g><g class="car" id="car-pace" style="display:none"><path d="M0-46V46" stroke="#fff" stroke-width="5" stroke-dasharray="9 6"/></g><g id="cars"></g>`;
const road=$('road'),LEN=road.getTotalLength();
const at=(f,off)=>{const l=((f*LEN)%LEN+LEN)%LEN,a=road.getPointAtLength(l),b=road.getPointAtLength((l+1)%LEN),t=Math.atan2(b.y-a.y,b.x-a.x);return{x:a.x-Math.sin(t)*off,y:a.y+Math.cos(t)*off,t:t*180/Math.PI}};
{let h='';for(let i=0;i<6;i++){if(i){const a=at(i/6,-49),b=at(i/6,49);h+=`<path d="M${a.x} ${a.y}L${b.x} ${b.y}" stroke="#fff" stroke-width="3" opacity=".75"/>`}const c=at((i+.5)/6,0);h+=`<text x="${c.x}" y="${c.y+17}" text-anchor="middle" font-family="Barlow Condensed,sans-serif" font-weight="800" font-size="50" fill="#fff" opacity=".28">${i+1}</text>`}
for(let y=0;y<7;y++)for(let x=0;x<2;x++)h+=`<rect x="${300+x*14}" y="${336+y*14}" width="14" height="14" fill="${(x+y)%2?'#fff':'#18181a'}"/>`;$('paint').innerHTML=h}
$('cars').innerHTML=R.map(r=>`<g class="car" id="car-${r.id}"><rect x="-13" y="-10" width="8" height="20" rx="2" fill="#000"/><rect x="7" y="-10" width="8" height="20" rx="2" fill="#000"/><path d="M-19-8H8Q20-6 20 0Q20 6 8 8H-19Z" fill="${r.p}" stroke="#000" stroke-width="1.5"/><text id="cl-${r.id}" text-anchor="middle" y="5.5" font-family="Barlow Condensed,sans-serif" font-weight="800" font-size="16" fill="${r.q}">${r.name[0]}</text></g>`).join('');

const chipsFor=k=>R.filter(r=>done(r.id,k)).map(r=>chip(r,'s')).join('');
function draw(){nowT=Date.now();const T=table(),w=week();
 R.forEach((r,i)=>{const s=T.find(x=>x.r===r.id),f=Math.min(.985,s.pct),grid=-.035-i*.012*(1-Math.min(1,f*8)),p=at(f+(f<.13?grid*(1-f/.13):0),(i-2)*18.5);$('car-'+r.id).style.transform=`translate(${p.x}px,${p.y}px) rotate(${p.t}deg)`;$('cl-'+r.id).setAttribute('transform',Math.abs(p.t)>90?'rotate(180)':'')});
 const pc=$('car-pace');if(w&&w>0){const p=at(Math.min(.985,(nowT-new Date(start+'T00:00'))/(168*DAY)),0);pc.style.display='';pc.style.transform=`translate(${p.x}px,${p.y}px) rotate(${p.t}deg)`}else pc.style.display='none';
 $('pace').textContent=!start?'Season not started':w<1?'Starts '+new Date(start+'T00:00').toLocaleDateString([], {day:'numeric',month:'short'}):w>24?'Season finished':'Week '+w+' of 24';
 $('tower').innerHTML=T.map((s,i)=>`<button class="row" data-see="${s.r}" aria-label="Open ${by[s.r].name}'s roadmap"><span>${i+1}</span>${chip(by[s.r])}<span><b>${by[s.r].name}${online.has(s.r)?'<span class="on" title="Here now"></span>':''}</b><small>${rank(s.pct)}, ${Math.round(s.pct*100)}% of lap${s.streak>1?', '+s.streak+'-day streak':''}</small></span><span class="x">${s.pts.toLocaleString('en')}<small>${s.wk?'+'+s.wk+' this week':i&&T[0].pts>s.pts?'−'+(T[0].pts-s.pts)+' to lead':'points'}</small></span></button>`).join('');
 $('seatBtn').textContent=me?by[me].name+"'s seat":'Pick your seat';
 $('live').textContent=squad.local?'Trial: saved on this device only':squad.error?squad.error:dead?'Live data refused. Publish firestore.rules in Firebase':!ready?'Connecting…':canW===false?'Live, watching only':online.size>1?online.size+' racers here now':'Live';
 drawNext(T);drawDuels();drawFeed();drawBadges(T);drawMap();drawQ()}
function drawNext(T){const w=me||T[0].r,k=ORDER.find(k=>!done(w,k));let h;
 if(!me)h=`<h3>Take your seat to start scoring</h3><p style="margin-block:6px 12px">Everyone starts on zero. The first job is the 30-minute qualifying lap.</p><button class="k" data-act="seat">Pick your seat</button>`;
 else if(!k)h='<h3>Lap complete</h3><p>Every task is done. Go and review someone else.</p>';
 else{const i=T.findIndex(s=>s.r===me),up=T[i-1],gap=up?up.pts-T[i].pts:0;h=`<h3>Next up: ${I[k].name}</h3><p style="margin-block:6px 12px">${k==='q'?'Beat Gandalf levels 1 to 3 and explain what happened.':I[k].text}</p><p style="font-weight:600;margin-bottom:12px">${I[k].pts} points. ${up&&gap?`${by[up.r].name} is ${gap} ahead of you.`:up?`You are level with ${by[up.r].name}.`:T[1]&&T[i].pts>T[1].pts?`You lead ${by[T[1].r].name} by ${T[i].pts-T[1].pts}.`:'The race is level.'}</p><button class="k" data-act="${k==='q'?'qualify':'next'}" data-k="${k}">Go to it</button>`}
 const wait=me?R.filter(r=>r.id!==me).flatMap(r=>ORDER.filter(k=>I[k].boss&&done(r.id,k)&&!checkOf(r.id,k)).map(k=>[r,k])):[];
 if(wait.length)h+=`<p style="margin-top:16px;font-weight:600">Waiting for a reviewer:</p>`+wait.map(([r,k])=>`<button data-act="review" data-r="${r.id}" data-k="${k}" style="margin:6px 6px 0 0;background:var(--bg)">${r.name}, boss ${k[1]}</button>`).join('');
 if($('next')._h!==h){$('next')._h=h;$('next').innerHTML=h}}
function drawDuels(){const L2=[...duels].sort((a,b)=>b.ts-a.ts).slice(0,12);
 $('duels').innerHTML=L2.map(d=>{const w=duelRes(d),n=Math.max(1,Math.ceil((d.due-nowT)/DAY));return`<div class="duel"><div class="vs">${chip(by[d.from],'s')}${by[d.from].name} vs ${chip(by[d.to],'s')}${by[d.to].name}</div><p>${I[d.item].name}</p><p class="m">${w==='expired'?'Nobody finished in time.':w?by[w].name+' won 40 points.':n+(n===1?' day left':' days left')}</p>${!w&&me&&(d.from===me||d.to===me)?`<div><button data-act="noduel" data-id="${esc(d.id)}">Call it off</button></div>`:''}</div>`}).join('')||'<p class="m" style="margin-top:12px">No duels yet.</p>';
 const f=document.activeElement;if(f!==$('dRival')&&f!==$('dItem')){const rv=$('dRival').value,iv=$('dItem').value;$('dRival').innerHTML=R.filter(r=>r.id!==me).map(r=>`<option value="${r.id}">${r.name}</option>`).join('');if(rv&&rv!==me)$('dRival').value=rv;fillItems(iv)}}
function fillItems(v){const o=$('dRival').value;$('dItem').innerHTML=ORDER.filter(k=>!done(o,k)&&!(me&&done(me,k))).map(k=>`<option value="${k}">${esc(I[k].name)}</option>`).join('');if(v&&[...$('dItem').options].some(x=>x.value===v))$('dItem').value=v}
$('dRival').onchange=()=>fillItems($('dItem').value);
function drawFeed(){$('feed').innerHTML=feed.filter(e=>by[e.who]).map(e=>{const ch=Object.keys(e.cheers||{}).filter(x=>e.cheers[x]&&by[x]),mine=me&&ch.includes(me),head=e.type==='done'&&I[e.item]?`finished ${esc(I[e.item].name)}`:e.type==='ok'&&by[e.to]&&I[e.item]?`approved ${by[e.to].name}'s ${esc(I[e.item].name)}`:e.type==='duel'&&by[e.to]&&I[e.item]?`challenged ${by[e.to].name} to ${esc(I[e.item].name)}`:'';
 return`<div class="ev">${chip(by[e.who])}<div><p><b>${by[e.who].name}</b> ${head} <span class="m">${ago(+e.ts||0)}</span></p>${e.text?`<p dir="auto">${esc(e.text)}</p>`:''}<button data-act="cheer" data-id="${esc(e.id)}" aria-pressed="${!!mine}" ${e.who===me?'disabled':''}>Respect${ch.length?' '+ch.length:''}</button>${e.who===me&&e.type==='say'?` <button data-act="del" data-id="${esc(e.id)}">Delete</button>`:''}</div></div>`}).join('')||`<p class="m" style="margin-top:12px">${ready?'Quiet so far. The first finished task shows up here.':'Loading the feed…'}</p>`}
function drawBadges(T){const B=[['Pole position','Finish the qualifying lap',r=>done(r,'q')],['Context breaker','Beat boss 1',r=>done(r,'b1')],['Vault keeper','Beat boss 2',r=>done(r,'b2')],['Deputy catcher','Beat boss 3',r=>done(r,'b3')],['Cloud locksmith','Beat boss 4',r=>done(r,'b4')],['Gatekeeper','Beat boss 5',r=>done(r,'b5')],['Chequered flag','Beat boss 6',r=>done(r,'b6')],['Early bird','First of five on 3 proofs',r=>T.find(s=>s.r===r).firsts>2],['Duellist','Win 3 duels',r=>T.find(s=>s.r===r).wins>2],['Peer reviewer','Approve 3 boss fights',r=>Object.entries(checks).filter(([k,c])=>c.by===r&&checkOf(...k.split('~'))).length>2],['On a roll','Hold a 7-day streak',r=>T.find(s=>s.r===r).streak>6]];
 $('badges').innerHTML=B.map(b=>`<div><h3>${b[0]}</h3><p class="m">${b[1]}</p><div class="cs">${R.filter(r=>b[2](r.id)).map(r=>chip(r,'s')).join('')}</div></div>`).join('')}
const proofBox=(r,k)=>{const n=pl[r]?.proof?.[k];if(!done(r,k)||!n)return'';const u=String(n).match(/https:\/\/[^\s<>"']+/);return`<div class="pf" dir="auto">${esc(n)}${u?`<br><a href="${esc(u[0])}" target="_blank" rel="noopener noreferrer">Open link</a>`:''}</div>`};
function drawMap(){const v=view||me||'fadel',own=v===me;
 $('who').innerHTML=R.map(r=>`<button data-see="${r.id}" aria-pressed="${r.id===v}">${chip(r,'s')}${r.name}${r.id===me?' (you)':''}</button>`).join('');
 const a=document.activeElement,keep=a&&$('phases').contains(a)?a.id:null;
 $('phases').innerHTML=P.map((p,i)=>{const ks=ORDER.filter(k=>I[k].sprint===i*2+1||I[k].sprint===i*2+2||k==='b'+(i+1)),d=ks.filter(k=>done(v,k)).length,b='b'+(i+1),bd=done(v,b),c=checkOf(v,b);
 return`<section class="ph"><header><h2>${i+1}. ${p[0]}</h2><span class="pct">${d}/${ks.length}</span><p>${p[1]} Weeks ${i*4+1} to ${i*4+4}.</p></header><div class="sp">${p[2].map((s,j)=>{const n=i*2+j+1;return`<div><h3>Sprint ${n}: ${s[0]}</h3><p class="lk">${s[1].map(l=>`<a href="${L[l][1]}" target="_blank" rel="noopener">${L[l][0]}</a>`).join('')}</p>${STEP.map(([k,l,pt],x)=>{const id='s'+n+k,on=done(v,id);return`<div class="it ${on?'d':''}"><input type="checkbox" id="i-${id}" data-k="${id}" ${on?'checked':''} ${own?'':'disabled'}><div><label for="i-${id}"><b>${l}</b>${s[x+2]}</label>${proofBox(v,id)}<div class="cs">${chipsFor(id)}</div></div><span class="pt">${pt}</span></div>`}).join('')}</div>`}).join('')}</div>
 <div class="boss" id="x-${b}"><div><h3>Boss ${i+1}: ${p[3][0]}</h3><p style="margin-top:6px">${p[3][1]}</p>${proofBox(v,b)}<p style="font-weight:600;margin-top:8px">${bd?c?`Approved by ${by[c.by].name}. 300 points.`:'150 points scored, 150 more when a teammate approves.':'300 points: 150 for posting proof, 150 when a teammate approves.'}</p><div class="cs">${chipsFor(b)}</div></div><div>${own?`<button data-act="proof" data-k="${b}">${bd?'Edit proof':'Submit proof'}</button>`:me&&bd?`<button data-act="ok" data-r="${v}" data-k="${b}">${c?(c.by===me?'Withdraw approval':'Approved'):'Approve this work'}</button>`:''}</div></div></section>`}).join('');
 if(keep)$(keep)?.focus({preventScroll:true})}
function drawQ(){const d=me&&done(me,'q');$('qState').textContent=d?'Your lap is posted. Sending again updates your answers.':'';$('qSend').textContent=d?'Update my answers':'I cleared levels 1 to 3, post my lap';
 $('qAll').innerHTML=R.filter(r=>done(r.id,'q')).map(r=>`<div class="ev">${chip(r)}<div><b>${r.name}</b><p dir="auto">${esc(pl[r.id].why)}</p><p dir="auto" style="margin-top:6px"><b>Fix:</b> ${esc(pl[r.id].fix)}</p></div></div>`).join('')||'<p class="m">No laps posted yet.</p>'}

/* writes: one at a time per document */
const Q={};const chain=(p,f)=>Q[p]=(Q[p]||Promise.resolve()).catch(()=>{}).then(f);
const fail=e=>{if(e?.code==='invalid_argument'){canW=false;draw();toast('Not saved. Reload and try again.')}else toast(e?.code==='quota_exceeded'?'Not saved: storage is full.':'Not saved. Check your connection and try again.')};
const merge=(p,data)=>chain(p,async()=>{const d=db.doc(p),s=await d.get();return s.exists?d.update(data):d.set(data)});
const evt=(id,e)=>chain('feed/'+id,()=>db.doc('feed/'+id).set({...e,ts:Date.now()}));
async function finish(k,note,extra){const was=done(me,k),t=was||Date.now();await merge('players/'+me,{done:{[k]:t},...(note?{proof:{[k]:note}}:{}),...extra});if(!was){await evt(me+'-'+k,{who:me,type:'done',item:k,...(note?{text:note.slice(0,300)}:{})});toast(`${I[k].boss?150:I[k].pts} points for ${I[k].name}.`)}}
async function undo(k){await merge('players/'+me,{done:{[k]:0}});await chain('feed/'+me+'-'+k,()=>db.doc('feed/'+me+'-'+k).delete());toast('Undone.')}
function openProof(k){if(!need())return;proofId=k;$('pTitle').textContent=I[k].name;$('pHint').textContent=I[k].text;$('pNote').value=pl[me]?.proof?.[k]||'';$('pUndo').hidden=!done(me,k);$('proof').showModal()}
$('pForm').onsubmit=async e=>{e.preventDefault();const n=$('pNote').value.trim();if(n.length<15)return toast('Add a link or a sentence about what you built.');$('proof').close();try{await finish(proofId,n)}catch(x){fail(x)}};
$('pX').onclick=()=>$('proof').close();$('pUndo').onclick=()=>{$('proof').close();undo(proofId).catch(fail)};$('proof').onclose=()=>drawMap();
function drawSeats(){$('seatList').innerHTML=R.map(r=>{const s=seats[r.id],t=s?.uid,mine=r.id===me;return`<div class="seat">${chip(r)}<span><b>${r.name}</b>${mine?' (you)':t?' <span class="m">taken</span>':''}</span>${mine?`<button data-act="leave">Leave seat</button>`:`<button class="k" data-act="claim" data-r="${r.id}" >${t?'Open my seat':'This is me'}</button>`}</div>`}).join('')}
let pick=null;const openSeats=()=>{say();pick=null;$('wordForm').hidden=true;$('word').value='';drawSeats();if(!$('seats').open)$('seats').showModal()};
$('seatBtn').onclick=openSeats;$('seatX').onclick=()=>$('seats').close();
async function claim(r){if(dead||(!ready&&!squad.local))return say(squad.error?squad.error+'.':'Not connected to live data yet. Wait a moment and try again.');
 if(squad.local){await squad.claim(r);$('seats').close();view=null;return toast(`Welcome to the grid, ${by[r].name}. Trial only, on this device.`)}
 pick=r;say();$('wordForm').hidden=false;$('wordFor').textContent=(seats[r]?.uid?'Secret word for ':'Choose a secret word for ')+by[r].name;$('wordGo').textContent=(seats[r]?.uid?'Open ':'Take ')+by[r].name+"'s seat";$('word').focus()}
$('wordForm').onsubmit=async e=>{e.preventDefault();const r=pick,w=$('word').value,t=!!seats[r]?.uid;if(w.trim().length<6)return say('The secret word needs at least 6 characters.');say('Checking…');$('wordGo').disabled=true;
 try{await squad.claim(r,w,t);$('seats').close();view=null;toast(`Welcome to the grid, ${by[r].name}.`)}catch(x){say(x?.code==='permission-denied'?(t?'Wrong secret word for that seat.':'Seat refused. Someone may have just taken it, or firestore.rules is not published yet.'):'Could not connect. Check your internet and try again.')}finally{$('wordGo').disabled=false}};

document.addEventListener('click',async e=>{const s=e.target.closest('[data-see]');if(s){view=s.dataset.see;show('roadmap',!s.closest('#who'));return}
 const b=e.target.closest('[data-act]');if(!b)return;const{act,k,r,id}=b.dataset;
 try{if(act==='seat')openSeats();else if(act==='claim')await claim(r);else if(act==='leave'){await squad.leave();$('seats').close()}
 else if(act==='qualify')show('qualify',1);else if(act==='next'||act==='review'){view=act==='review'?r:me;show('roadmap');($('x-'+k)||$('i-'+k)?.closest('.it'))?.scrollIntoView({block:'center'})}
 else if(!need())return;else if(act==='proof')openProof(k);
 else if(act==='ok'){const p='checks/'+r+'~'+k,c=checkOf(r,k);if(c&&c.by!==me)return;await chain(p,()=>c?db.doc(p).delete():db.doc(p).set({by:me,ts:Date.now()}));if(!c)await evt('ok-'+r+'-'+k+'-'+me,{who:me,type:'ok',to:r,item:k});else await db.doc('feed/ok-'+r+'-'+k+'-'+me).delete()}
 else if(act==='cheer'){const f=feed.find(x=>x.id===id);if(f)await chain('feed/'+id,()=>db.doc('feed/'+id).update({cheers:{[me]:f.cheers?.[me]?0:1}}))}
 else if(act==='del')await db.doc('feed/'+id).delete();else if(act==='noduel'){await db.doc('duels/'+id).delete();await db.doc('feed/d-'+id).delete()}}catch(x){fail(x)}});
document.addEventListener('change',async e=>{const k=e.target.dataset?.k;if(!k||e.target.type!=='checkbox')return;const on=e.target.checked;if(!need()){e.target.checked=!on;return}
 if(I[k].proof){e.target.checked=!!done(me,k);openProof(k);return}try{on?await finish(k):await undo(k)}catch(x){fail(x);drawMap()}});
$('chat').onsubmit=async e=>{e.preventDefault();const t=$('msg').value.trim();if(!t||!need())return;try{await evt('m-'+Date.now()+'-'+me,{who:me,type:'say',text:t});if($('msg').value.trim()===t)$('msg').value=''}catch(x){fail(x)}};
$('duelForm').onsubmit=async e=>{e.preventDefault();if(!need())return;const to=$('dRival').value,item=$('dItem').value;if(!item)return;if(duels.some(d=>!duelRes(d)&&[d.from,d.to].includes(me)&&[d.from,d.to].includes(to)))return toast(`Finish your open duel with ${by[to].name} first.`);const id=Date.now()+'-'+me,ts=Date.now();try{await db.doc('duels/'+id).set({from:me,to,item,ts,due:ts+$('dDays').value*DAY});await evt('d-'+id,{who:me,type:'duel',to,item});toast('Challenge sent.')}catch(x){fail(x)}};
$('qForm').onsubmit=async e=>{e.preventDefault();if(!need())return;const why=$('qWhy').value.trim(),fix=$('qFix').value.trim();if(why.length<15||fix.length<15)return toast('Write a sentence for each question first.');try{await finish('q','',{why,fix});draw()}catch(x){fail(x)}};
$('setStart').onclick=async()=>{const v=$('start').value;if(!v)return toast('Choose a date first.');if(!need())return;try{await merge('settings/season',{start:v});toast('Season start saved.')}catch(x){fail(x)}};
$('copy').onclick=()=>{const w=week();navigator.clipboard.writeText('Sentinel squad race'+(w>0&&w<25?', week '+w:'')+'\n'+table().map((s,i)=>`${i+1}. ${by[s.r].name}: ${s.pts} points (${Math.round(s.pct*100)}%)`).join('\n')).then(()=>toast('Standings copied.'),()=>toast('Your browser blocked copying.'))};

let left=1800,end=0,ti=null;const clk=()=>{if(end)left=Math.max(0,Math.round((end-Date.now())/1000));$('clk').textContent=String(left/60|0).padStart(2,'0')+':'+String(left%60).padStart(2,'0');if(end&&!left){stop();toast('Time. Write down what you saw.')}};
const stop=()=>{clearInterval(ti);end=0;$('tGo').textContent=left&&left<1800?'Resume':'Start timer'};
$('tGo').onclick=()=>{if(end){clk();stop()}else{if(!left)left=1800;end=Date.now()+left*1000;ti=setInterval(clk,500);$('tGo').textContent='Pause'}};$('tNo').onclick=()=>{left=1800;stop();left=1800;clk()};

function show(t,scroll){tab=t;for(const b of $('tabs').children){const on=b.dataset.t===t;b.setAttribute('aria-selected',on);$('v-'+b.dataset.t).hidden=!on}if(t==='roadmap')drawMap();if(scroll)scrollTo(0,document.querySelector('.hero').offsetHeight);try{localStorage.setItem('sentinel-tab',t)}catch{}}
$('tabs').onclick=e=>{const t=e.target.dataset.t;if(t)show(t,scrollY>document.querySelector('.hero').offsetHeight)};
let raf=0;const soon=()=>{if(!raf)raf=requestAnimationFrame(()=>{raf=0;draw()})};
function sync(){me=R.find(r=>uid&&seats[r.id]?.uid===uid)?.id||null;if(room)room.presence({racer:me}).catch(()=>{});if(me&&pl[me]){if(!$('qWhy').value)$('qWhy').value=pl[me].why||'';if(!$('qFix').value)$('qFix').value=pl[me].fix||''}if($('seats').open)drawSeats();soon()}
async function boot(){let to=setTimeout(()=>{if(!ready){$('live').textContent='Live data is slow to answer. Check your connection.'}},10000);
 if(!window.claude?.use){dead=true;return draw()}
 const[d,u]=await Promise.all([claude.use('db'),claude.use('user')]);if(!d){clearTimeout(to);dead=true;return draw()}
 db=d;uid=u?await u.id().catch(()=>null):null;canW=u?await u.can('data.write').catch(()=>null):null;
 const err=()=>{dead=true;clearTimeout(to);soon()},got=s=>{if(!s.metadata.fromCache&&!ready){ready=true;clearTimeout(to)}},map=s=>Object.fromEntries(s.docs.map(x=>[x.id,x.data()]));
 db.collection('players').onSnapshot(s=>{pl=map(s);got(s);sync()},err);
 db.collection('seats').onSnapshot(s=>{seats=map(s);sync()},err);
 db.collection('checks').onSnapshot(s=>{checks=map(s);soon()},err);
 db.collection('duels').onSnapshot(s=>{duels=s.docs.map(x=>({...x.data(),id:x.id})).filter(d=>by[d.from]&&by[d.to]&&I[d.item]&&d.ts&&d.due);soon()},err);
 db.collection('feed').orderBy('ts','desc').limit(60).onSnapshot(s=>{feed=s.docs.map(x=>({...x.data(),id:x.id}));soon()},err);
 db.doc('settings/season').onSnapshot(s=>{const v=s.data()?.start;start=/^\d{4}-\d\d-\d\d$/.test(v)?v:null;if(start&&document.activeElement!==$('start'))$('start').value=start;soon()},err);
 claude.use('room').then(r=>{if(!r)return;room=r;r.presence({racer:me}).catch(()=>{});r.onPeers(c=>{online=new Set(c.peers.map(p=>p.presence?.racer).filter(x=>by[x]));soon()},()=>{online=new Set();soon()})}).catch(()=>{})}
setInterval(soon,60000);
const F=['msg','qWhy','qFix'];
const init=s=>{F.forEach(i=>{if(s?.[i])$(i).value=s[i]});let t=s?.tab;try{t=t||localStorage.getItem('sentinel-tab')}catch{}show($('v-'+t)?t:'race');draw();boot().catch(()=>{dead=true;draw()})};
window.claude?.hot?.snapshot?.(()=>({tab,...Object.fromEntries(F.map(i=>[i,$(i).value]))}));
window.claude?.hot?.ready?window.claude.hot.ready(init):init(window.claude?.hot?.data);
}
