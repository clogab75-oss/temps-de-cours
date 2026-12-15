// Extras : thème clair/sombre/auto, favicon, récrés affichées comme des cours, compte à rebours dans l'onglet.
(function(){
 // ---- thème (appliqué tout de suite pour éviter le flash blanc) ----
 const mq=matchMedia("(prefers-color-scheme: dark)");
 const getPref=()=>{try{return localStorage.getItem("edtTheme")||"auto"}catch(e){return"auto"}};
 function applyTheme(){
  const p=getPref(),dark=p==="dark"||(p==="auto"&&mq.matches);
  document.documentElement.dataset.theme=dark?"dark":"light";
  const m=document.querySelector('meta[name=theme-color]');if(m)m.content=dark?"#0e1020":"#4338ca";
 }
 applyTheme();mq.addEventListener("change",applyTheme);

 // ---- favicon (SVG intégré, pas de fichier en plus) ----
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4338ca"/><stop offset="1" stop-color="#c026d3"/></linearGradient></defs><rect width="64" height="64" rx="16" fill="url(#g)"/><circle cx="32" cy="32" r="19" fill="none" stroke="#fff" stroke-width="5"/><path d="M32 20v13l9 6" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
 const ic=document.createElement("link");ic.rel="icon";ic.type="image/svg+xml";ic.href="data:image/svg+xml,"+encodeURIComponent(svg);document.head.appendChild(ic);
 const tc=document.createElement("meta");tc.name="theme-color";document.head.appendChild(tc);
 applyTheme();

 document.addEventListener("DOMContentLoaded",()=>{
  // ---- sélecteur de thème ----
  const sel=document.createElement("select");sel.id="theme";sel.setAttribute("aria-label","Thème");
  sel.innerHTML='<option value="auto">Thème auto</option><option value="light">Clair</option><option value="dark">Sombre</option>';
  sel.value=getPref();
  sel.onchange=()=>{try{localStorage.setItem("edtTheme",sel.value)}catch(e){}applyTheme()};
  document.querySelector(".pick").prepend(sel);

  // ---- récrés = événements « cours » (liste, frise, compte à rebours) ----
  // Une récré = un écart d'au moins 10 min entre deux créneaux, au milieu de la journée.
  const base=dayEvents;
  dayEvents=function(d){
   const ev=base(d);if(!ev.length||!S.length)return ev;
   const a=Math.min(...ev.map(x=>x.s)),b=Math.max(...ev.map(x=>x.e));
   for(let i=1;i<S.length;i++){
    const g0=S[i-1][1],g1=S[i][0];
    if(g1-g0<10||g0<a||g1>b)continue;
    // coupe une perm qui enjambe la récré
    ev.slice().forEach(x=>{if(x.t==="p"&&x.s<g0&&x.e>g1){
     const tot=x.e-x.s,right={...x,s:g1};
     right.dur=Math.round(x.dur*(x.e-g1)/tot);x.dur=Math.round(x.dur*(g0-x.s)/tot);x.e=g0;ev.push(right);
    }});
    ev.push({s:g0,e:g1,t:"c",n:"Récré",r:"",h:35,dur:g1-g0,rec:1});
   }
   return ev.sort((x,y)=>x.s-y.s);
  };

  // ---- « prof absent » : touche un cours du jour pour le marquer (gardé sur cet appareil, jusqu'à la fin de la journée) ----
  const today=$("#today"),hint=document.createElement("p");
  hint.className="hint";hint.textContent="Touche un cours d’aujourd’hui pour le marquer « prof absent ».";
  today.after(hint);
  const load=()=>{try{const o=JSON.parse(localStorage.getItem("edtAbs")||"{}"),t=iso(new Date()),r={};
   for(const k in o)if(k.startsWith(t))r[k]=1;return r}catch(e){return{}}};
  const save=o=>{try{localStorage.setItem("edtAbs",JSON.stringify(o))}catch(e){}};
  const keyOf=row=>iso(new Date())+"|"+row.querySelector("em").textContent+"|"+row.querySelector("b").textContent;
  const isCourse=row=>row.querySelector("em")&&!row.classList.contains("ep")&&row.querySelector("b").textContent!=="Récré";
  function mark(){
   const abs=load();
   today.querySelectorAll(".er").forEach(row=>{
    if(!isCourse(row))return;
    const on=!!abs[keyOf(row)];
    row.classList.toggle("abs",on);
    const tag=row.querySelector(".abs-tag");
    if(on&&!tag){const s=document.createElement("span");s.className="abs-tag";s.textContent="prof absent";row.querySelector("b").after(s)}
    if(!on&&tag)tag.remove();
   });
  }
  new MutationObserver(mark).observe(today,{childList:true});
  today.addEventListener("click",e=>{
   const row=e.target.closest(".er");if(!row||!isCourse(row))return;
   const abs=load(),k=keyOf(row);abs[k]?delete abs[k]:abs[k]=1;save(abs);mark();
  });

  // ---- compte à rebours dans le titre de l'onglet ----
  setInterval(()=>{
   try{
    const n=new Date(),ns=n.getHours()*3600+n.getMinutes()*60+n.getSeconds();
    const cur=dayEvents(new Date(n.getFullYear(),n.getMonth(),n.getDate())).find(x=>x.s*60<=ns&&ns<x.e*60);
    document.title=cur?`${clock(cur.e*60-ns)} · ${cur.n} — Emploi du temps`:"Emploi du temps";
   }catch(e){}
  },1000);
 });
})();

// ---- charge les extras 2 (prochain cours, vue jour mobile, agenda, PWA…) sans toucher à index.html ----
document.write('<link rel="stylesheet" href="extras2.css"><script src="extras2.js"><\/script>');
