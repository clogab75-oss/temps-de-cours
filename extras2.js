// Extras 2 : prochain cours, vue « jour » sur mobile (swipe), légende, détail d'un cours, export agenda,
// compte à rebours vacances/fériés, impression, partage QR, appli installable (PWA).
(function(){
 if(window.__edt2)return;window.__edt2=1;
 const Q=s=>document.querySelector(s);
 const DN=["Lundi","Mardi","Mercredi","Jeudi","Vendredi"],DS=["Lun","Mar","Mer","Jeu","Ven"];
 const HN={"2026-11-11":"Armistice","2027-03-29":"Lundi de Pâques","2027-05-06":"Ascension","2027-05-07":"Pont de l’Ascension","2027-05-17":"Lundi de Pentecôte"};

 // ---- PWA ----
 const lk=(rel,href)=>{const l=document.createElement("link");l.rel=rel;l.href=href;document.head.appendChild(l)};
 lk("manifest","manifest.webmanifest");lk("apple-touch-icon","icon-192.png");
 const am=document.createElement("meta");am.name="apple-mobile-web-app-capable";am.content="yes";document.head.appendChild(am);
 if("serviceWorker" in navigator)addEventListener("load",()=>navigator.serviceWorker.register("sw.js").catch(()=>{}));

 document.addEventListener("DOMContentLoaded",()=>{
  const now=()=>new Date();
  const info=(d,x)=>courses(d.getDay()-1,qOf(mon(d))).find(c=>c[1]===x.s&&c[4]===x.n)||[];

  // ---- prochain cours (bandeau collant en haut) ----
  const nx=document.createElement("div");nx.className="next";nx.hidden=true;Q("#warn").after(nx);
  function nextCourse(){
   const n=now(),td=new Date(n.getFullYear(),n.getMonth(),n.getDate()),ns=n.getHours()*3600+n.getMinutes()*60+n.getSeconds();
   for(let i=0;i<70;i++){
    const d=add(td,i),e=dayEvents(d).find(x=>x.t==="c"&&!x.rec&&(i>0||x.s*60>ns));
    if(e)return{d,e,sec:Math.floor((new Date(d.getFullYear(),d.getMonth(),d.getDate(),0,e.s)-n)/1000)};
   }
  }
  function drawNext(){
   const r=nextCourse();if(!r){nx.hidden=true;return}
   const{d,e,sec}=r,c=info(d,e),j=iso(d)===iso(now())?"":d.toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"short"})+" ";
   nx.hidden=false;nx.style.setProperty("--h",e.h);
   nx.innerHTML=`<span class="nl">Prochain cours</span><b>${e.n}</b>${e.r?`<span class="nr">${e.r}</span>`:""}${c[7]?`<small>${c[7]}</small>`:""}<span class="nw">${j}à ${tm(e.s)} · dans ${fmtS(sec)}</span>`;
  }

  // ---- vue « jour » sur mobile, avec swipe ----
  const mqm=matchMedia("(max-width:700px)"),wr=Q(".wrap");let sel=null;
  const tabs=document.createElement("div");tabs.className="dtabs";
  tabs.innerHTML=DS.map((s,i)=>`<button data-d="${i}">${s}</button>`).join("");wr.before(tabs);
  tabs.onclick=e=>{const b=e.target.closest("button");if(b){sel=+b.dataset.d;fit()}};
  function fit(){
   const tt=Q("#tt");if(!tt.children.length)return;
   tt.classList.toggle("one",mqm.matches);
   if(sel===null){const w=now().getDay();sel=w>=1&&w<=5?w-1:0}
   tt.querySelectorAll(".hd").forEach((h,i)=>h.classList.toggle("sel",i===sel));
   tt.querySelectorAll(".col").forEach((h,i)=>h.classList.toggle("sel",i===sel));
   tabs.querySelectorAll("button").forEach((b,i)=>b.classList.toggle("on",i===sel));
  }
  mqm.addEventListener("change",fit);
  let tx=0,ty=0;
  wr.addEventListener("touchstart",e=>{tx=e.touches[0].clientX;ty=e.touches[0].clientY},{passive:true});
  wr.addEventListener("touchend",e=>{
   if(!mqm.matches)return;
   const dx=e.changedTouches[0].clientX-tx,dy=e.changedTouches[0].clientY-ty;
   if(Math.abs(dx)>50&&Math.abs(dy)<40){sel=Math.min(4,Math.max(0,sel+(dx<0?1:-1)));fit()}
  },{passive:true});

  // ---- couleurs bien séparées par matière + légende ----
  const lg=document.createElement("div");lg.className="legend";wr.after(lg);
  function spread(){
   const s=SCHEDS[curName];if(!s||s.sp)return false;
   const subs=[...new Set(s.courses.map(c=>c[4]))].sort((a,b)=>a.localeCompare(b,"fr"));
   s.courses.forEach(c=>c[8]=Math.round(subs.indexOf(c[4])*137.508)%360);s.sp=1;return true;
  }
  function legend(){
   const s=SCHEDS[curName];if(!s)return;
   const m=new Map();s.courses.forEach(c=>m.set(c[4],c[8]));
   lg.innerHTML=[...m].sort((a,b)=>a[0].localeCompare(b[0],"fr")).map(([n,h])=>`<span><i style="--h:${h}"></i>${n}</span>`).join("");
  }

  // ---- cours en cours mis en évidence dans la grille ----
  function liveBlock(){
   document.querySelectorAll(".b.nowc").forEach(b=>b.classList.remove("nowc"));
   const col=Q(".col.today");if(!col||!S.length)return;
   const n=now(),m=n.getHours()*60+n.getMinutes();
   courses(n.getDay()-1,vq).filter(c=>c[1]<=m&&m<c[2]).forEach(c=>{
    const t=pos(c[1])*H+1;
    col.querySelectorAll(".b").forEach(b=>{if(Math.abs(parseFloat(b.style.top)-t)<2&&b.firstChild.textContent===c[4])b.classList.add("nowc")});
   });
  }
  new MutationObserver(()=>{if(spread()){update();return}fit();legend();liveBlock()}).observe(Q("#tt"),{childList:true});

  // ---- fenêtre + détail d'un cours au clic ----
  function modal(html,h){
   const o=document.createElement("div");o.className="ov";
   o.innerHTML=`<div class="mod" style="--h:${h||250}" role="dialog">${html}<button class="x">Fermer</button></div>`;
   const kd=e=>{if(e.key==="Escape")close()},close=()=>{o.remove();removeEventListener("keydown",kd)};
   o.addEventListener("click",e=>{if(e.target===o||e.target.className==="x")close()});
   addEventListener("keydown",kd);document.body.appendChild(o);return o;
  }
  Q("#tt").addEventListener("click",e=>{
   const b=e.target.closest(".b");if(!b)return;
   const di=[...Q("#tt").querySelectorAll(".col")].indexOf(b.parentElement),t=parseFloat(b.style.top);
   const c=courses(di,vq).find(c=>Math.abs(pos(c[1])*H+1-t)<2&&c[4]===b.firstChild.textContent);if(!c)return;
   modal(`<h3>${c[4]}</h3><p>${DN[di]} · ${tm(c[1])}–${tm(c[2])} (${c[3]} min)</p><dl><dt>Salle</dt><dd>${c[5]||"–"}</dd><dt>Professeur</dt><dd>${c[7]||"–"}</dd><dt>Semaine</dt><dd>${c[6]?"Q"+c[6]+" uniquement":"Toutes les semaines"}</dd></dl>`,c[8]);
  });

  // ---- vacances et jours fériés ----
  const cd=document.createElement("div");cd.className="cd";Q("#cards").after(cd);
  function lastEnd(vs){
   for(let d=add(pd(vs),-1),i=0;i<14;i++,d=add(d,-1)){
    if(!isSchool(d))continue;
    const ev=dayEvents(d).filter(x=>x.t==="c"&&!x.rec);
    if(ev.length)return new Date(d.getFullYear(),d.getMonth(),d.getDate(),0,Math.max(...ev.map(x=>x.e)));
   }
  }
  function drawCd(){
   if(!S.length)return;
   const n=now(),t=iso(n),td=new Date(n.getFullYear(),n.getMonth(),n.getDate());
   let a=["Vacances","–"];
   if(VAC.some(v=>t>=v[0]&&t<=v[1])){
    const r=nextCourse();if(r)a=["Reprise des cours",fmtS(r.sec)];
   }else{
    const v=VAC.find(v=>t<v[0]),le=v&&lastEnd(v[0]);
    if(le&&le>n)a=["Vacances "+v[2],fmtS((le-n)/1000)];
   }
   const k=Object.keys(HN).sort().find(k=>k>=t);let f=["Jour férié","–"];
   if(k){const j=Math.round((pd(k)-td)/864e5);f=[HN[k]+" · "+pd(k).toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long"}),j?"dans "+j+" jour"+(j>1?"s":""):"aujourd’hui"]}
   cd.innerHTML=`<div><span>${a[0]}</span><b>${a[1]}</b></div><div><span>${f[0]}</span><b>${f[1]}</b></div>`;
  }

  // ---- export agenda (.ics) ----
  function ics(){
   const n=now(),td=new Date(n.getFullYear(),n.getMonth(),n.getDate()),p=v=>String(v).padStart(2,"0");
   const z=(d,m)=>iso(d).replace(/-/g,"")+"T"+p(Math.floor(m/60))+p(m%60)+"00";
   const esc=v=>String(v||"").replace(/[\\;,]/g,"\\$&"),stamp=n.toISOString().replace(/[-:]|\.\d+/g,"");
   const out=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//temps-de-cours//FR","CALSCALE:GREGORIAN","X-WR-CALNAME:Emploi du temps"];
   for(let d=td;d<=pd(end);d=add(d,1))dayEvents(d).filter(x=>x.t==="c"&&!x.rec).forEach(x=>{
    const c=info(d,x);
    out.push("BEGIN:VEVENT",`UID:${iso(d)}-${x.s}-${x.n.replace(/\W/g,"")}@temps-de-cours`,`DTSTAMP:${stamp}`,`DTSTART:${z(d,x.s)}`,`DTEND:${z(d,x.e)}`,`SUMMARY:${esc(x.n)}`);
    if(x.r)out.push("LOCATION:"+esc(x.r));if(c[7])out.push("DESCRIPTION:"+esc(c[7]));out.push("END:VEVENT");
   });
   out.push("END:VCALENDAR");
   const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([out.join("\r\n")],{type:"text/calendar;charset=utf-8"}));
   a.download="emploi-du-temps.ics";document.body.appendChild(a);a.click();a.remove();
  }

  // ---- partage (lien + QR code) ----
  function share(){
   const url=location.href.split("#")[0];
   const o=modal(`<h3>Partager l’emploi du temps</h3><div class="qr"></div><input class="lnk" readonly value="${url}"><div class="row"><button data-a="copy">Copier le lien</button>${navigator.share?'<button data-a="nat">Partager…</button>':""}</div>`);
   const mk=()=>{try{new QRCode(o.querySelector(".qr"),{text:url,width:176,height:176})}catch(e){}};
   if(window.QRCode)mk();else{const s=document.createElement("script");s.src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js";s.onload=mk;document.head.appendChild(s)}
   o.addEventListener("click",e=>{
    const a=e.target.dataset.a;
    if(a==="copy"&&navigator.clipboard)navigator.clipboard.writeText(url).then(()=>e.target.textContent="Lien copié");
    if(a==="nat")navigator.share({title:"Emploi du temps",url}).catch(()=>{});
   });
  }

  // ---- boutons ----
  const tb=document.createElement("div");tb.className="tools";
  tb.innerHTML='<button data-a="ics">Ajouter à mon agenda</button><button data-a="print">Imprimer / PDF</button><button data-a="share">Partager</button>';
  Q(".bar").appendChild(tb);
  tb.onclick=e=>{const a=e.target.dataset.a;if(a==="ics")ics();if(a==="print")print();if(a==="share")share()};

  setInterval(()=>{try{drawNext();drawCd();liveBlock()}catch(e){}},1000);
 });
})();
