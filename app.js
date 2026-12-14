import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getFirestore, doc, getDoc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { getAuth, signInWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

const DB="oppo-stock-db", STORE="phones", TX="transactions";
const $=s=>document.querySelector(s), today=()=>new Date().toISOString().slice(0,10);
function openDB(){return new Promise((resolve,reject)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains(STORE))d.createObjectStore(STORE,{keyPath:"imei1"});if(!d.objectStoreNames.contains(TX))d.createObjectStore(TX,{keyPath:"id"})};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
let db; const req=(store,mode,fn)=>new Promise((res,rej)=>{const t=db.transaction(store,mode),r=fn(t.objectStore(store));r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
const all=s=>req(s,"readonly",o=>o.getAll()), get=(s,k)=>req(s,"readonly",o=>o.get(k)), put=(s,v)=>req(s,"readwrite",o=>o.put(v)), del=(s,k)=>req(s,"readwrite",o=>o.delete(k));
const clean=v=>String(v??"").trim(), money=v=>Number(v||0);
function setDates(){document.querySelectorAll('input[type=date]').forEach(x=>{if(!x.value)x.value=today()})}
function tab(name){document.querySelectorAll('[id^="tab-"]').forEach(x=>x.classList.toggle("hidden",x.id!=="tab-"+name));document.querySelectorAll("[data-tab]").forEach(x=>{x.classList.toggle("secondary",x.dataset.tab!==name)})}
document.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>tab(b.dataset.tab));
function validImei(v){return /^\d{14,16}$/.test(clean(v))}
async function refresh(){
 const phones=await all(STORE),txs=await all(TX),available=phones.filter(p=>p.status==="in");
 $("#totalStock").textContent=available.length;$("#totalIn").textContent=txs.filter(t=>t.type==="IN").length;$("#totalOut").textContent=txs.filter(t=>t.type==="OUT").length;
 $("#imeiOptions").innerHTML=available.map(p=>`<option value="${esc(p.imei1)}">${esc(p.model)} · ${esc(p.imei1)}</option>`).join("");
 const q=clean($("#inventorySearch").value).toLowerCase();
 $("#inventoryRows").innerHTML=available.filter(p=>(p.model+" "+p.imei1+" "+p.imei2+" "+p.color).toLowerCase().includes(q)).map(p=>`<tr><td><b>${esc(p.model)}</b><br>${esc(p.variant||"")}</td><td>${esc(p.imei1)}<br>${esc(p.imei2||"-")}</td><td>${esc(p.color||"-")}</td><td>৳${money(p.purchase).toLocaleString("en-US")}</td><td>৳${money(p.selling).toLocaleString("en-US")}</td><td>${esc(p.date)}</td></tr>`).join("")||'<tr><td colspan="6">কোনো স্টক পাওয়া যায়নি</td></tr>';
 const hq=clean($("#historySearch").value).toLowerCase();
 $("#historyRows").innerHTML=txs.sort((a,b)=>b.createdAt-a.createdAt).filter(t=>(t.model+" "+t.imei1+" "+t.customer).toLowerCase().includes(hq)).map(t=>`<tr><td><span class="pill ${t.type==="OUT"?"out":""}">${t.type==="IN"?"স্টক ইন":"স্টক আউট"}</span></td><td>${esc(t.date)}</td><td>${esc(t.model)}</td><td>${esc(t.imei1)}</td><td>৳${money(t.amount).toLocaleString("en-US")}</td><td>${esc(t.customer||t.supplier||t.note||"-")}</td></tr>`).join("")||'<tr><td colspan="6">কোনো লেনদেন নেই</td></tr>';
}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
$("#inForm").onsubmit=async e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target));const imei1=clean(f.imei1),imei2=clean(f.imei2);
 if(!validImei(imei1)){alert("IMEI 1 অবশ্যই ১৪–১৬ সংখ্যার হতে হবে।");return}
 if(imei2&&!validImei(imei2)){alert("IMEI 2 অবশ্যই ১৪–১৬ সংখ্যার হতে হবে।");return}
 if(imei1===imei2){alert("IMEI 1 ও IMEI 2 একই হতে পারবে না।");return}
 if(await get(STORE,imei1)){alert("এই IMEI আগে থেকেই রেকর্ডে আছে।");return}
 const existing=(await all(STORE)).find(p=>imei2&&(p.imei1===imei2||p.imei2===imei1||p.imei2===imei2));if(existing){alert("IMEI 1/2 অন্য একটি ফোনে ব্যবহৃত হয়েছে।");return}
 const p={...f,imei1,imei2,purchase:money(f.purchase),selling:money(f.selling),status:"in",createdAt:Date.now()};
 await put(STORE,p);await put(TX,{id:crypto.randomUUID(),type:"IN",imei1,model:p.model,date:p.date,amount:p.purchase,supplier:p.supplier,note:p.note,createdAt:Date.now()});
 e.target.reset();setDates();await refresh();alert("ফোন স্টকে যোগ হয়েছে।");
};
$("#outForm").onsubmit=async e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target)),imei1=clean(f.imei1),p=await get(STORE,imei1);
 if(!p||p.status!=="in"){alert("এই IMEI-এর ফোন বর্তমানে স্টকে নেই।");return}
 if(!confirm(`${p.model} (${imei1}) স্টক থেকে বের করবেন?`))return;
 p.status="out";p.soldDate=f.date;p.soldPrice=money(f.price);p.customer=f.customer;p.phone=f.phone;await put(STORE,p);
 await put(TX,{id:crypto.randomUUID(),type:"OUT",imei1,model:p.model,date:f.date,amount:money(f.price),customer:f.customer,phone:f.phone,note:f.note,createdAt:Date.now()});
 e.target.reset();setDates();await refresh();alert("স্টক আউট সম্পন্ন হয়েছে।");
};
$("#inventorySearch").oninput=refresh;$("#historySearch").oninput=refresh;
function download(name,content,type){const a=document.createElement("a"),u=URL.createObjectURL(new Blob([content],{type}));a.href=u;a.download=name;a.click();URL.revokeObjectURL(u)}
$("#exportBtn").onclick=async()=>download("oppo-stock-backup-"+today()+".json",JSON.stringify({version:1,exportedAt:new Date().toISOString(),phones:await all(STORE),transactions:await all(TX)},null,2),"application/json");
$("#csvBtn").onclick=async()=>{const rows=[["Model","Variant","Color","IMEI1","IMEI2","Purchase","Selling","Status","Date"],...(await all(STORE)).map(p=>[p.model,p.variant,p.color,p.imei1,p.imei2,p.purchase,p.selling,p.status,p.date])];download("oppo-stock-"+today()+".csv","\ufeff"+rows.map(r=>r.map(v=>'"'+String(v??"").replace(/"/g,'""')+'"').join(",")).join("\n"),"text/csv")};
$("#importFile").onchange=async e=>{const file=e.target.files[0];if(!file)return;try{const data=JSON.parse(await file.text());if(!Array.isArray(data.phones)||!Array.isArray(data.transactions))throw Error("ভুল ব্যাকআপ ফাইল");if(!confirm("ইমপোর্ট করলে একই IMEI-এর পুরোনো রেকর্ড প্রতিস্থাপিত হবে। চালাবেন?"))return;for(const p of data.phones)await put(STORE,p);for(const t of data.transactions)await put(TX,t);await refresh();alert("ব্যাকআপ ইমপোর্ট হয়েছে।")}catch(err){alert("ইমপোর্ট ব্যর্থ: "+err.message)}e.target.value=""};
let fb=null,auth=null,fire=null,storeId="";
$("#cloudForm").onsubmit=async e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target));try{const cfg=JSON.parse(f.config);storeId=clean(f.storeId);if(!storeId)throw Error("দোকানের Sync ID দিন");fb=initializeApp(cfg,"oppo-stock-"+Date.now());auth=getAuth(fb);fire=getFirestore(fb);await signInWithEmailAndPassword(auth,clean(f.email),f.password);$("#cloudStatus").textContent="ক্লাউডে সাইন ইন হয়েছে। এখন সিঙ্ক করুন।";$("#cloudNotice").textContent="লোকাল ডাটা চালু · Firebase অ্যাকাউন্ট সংযুক্ত";}catch(err){$("#cloudStatus").textContent="সংযোগ ব্যর্থ: "+err.message}};
$("#syncBtn").onclick=async()=>{try{if(!fire||!auth?.currentUser||!storeId)throw Error("আগে Firebase-এ সাইন ইন করুন");const ref=doc(fire,"stores",storeId,"inventory","main"),local={phones:await all(STORE),transactions:await all(TX)};const snap=await getDoc(ref);if(!snap.exists()){await setDoc(ref,{...local,updatedAt:serverTimestamp(),updatedBy:auth.currentUser.uid});$("#cloudStatus").textContent="প্রথম ব্যাকআপ ক্লাউডে আপলোড হয়েছে."}else{const remote=snap.data();if(!confirm("ক্লাউড ও লোকাল ডাটাকে মিলিয়ে নেবেন? IMEI অনুযায়ী রেকর্ড একত্র হবে।"))return;const pm=new Map((remote.phones||[]).map(p=>[p.imei1,p]));local.phones.forEach(p=>pm.set(p.imei1,p));const tm=new Map((remote.transactions||[]).map(t=>[t.id,t]));local.transactions.forEach(t=>tm.set(t.id,t));const merged={phones:[...pm.values()],transactions:[...tm.values()]};for(const p of merged.phones)await put(STORE,p);for(const t of merged.transactions)await put(TX,t);await setDoc(ref,{...merged,updatedAt:serverTimestamp(),updatedBy:auth.currentUser.uid});$("#cloudStatus").textContent="সিঙ্ক সম্পন্ন হয়েছে।";await refresh()}}catch(err){$("#cloudStatus").textContent="সিঙ্ক ব্যর্থ: "+err.message}};
$("#signOutBtn").onclick=async()=>{if(auth)await signOut(auth);$("#cloudStatus").textContent="সাইন আউট হয়েছে।"};
if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(console.error));
(async()=>{db=await openDB();setDates();await refresh();$("#cloudNotice").textContent="লোকাল ডাটাবেস প্রস্তুত · অফলাইনে স্টক এন্ট্রি করা যাবে।";})();
