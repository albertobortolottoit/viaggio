(async()=>{
const $=i=>document.getElementById(i),E=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const LS={g(k){try{return localStorage.getItem(k)}catch(e){return null}},s(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
const b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
/* Dati: in chiaro nella versione privata, cifrati (AES-GCM) in quella online */
let KEY=null;
async function load(){
 try{const r=await fetch('data.json');if(r.ok)return await r.json()}catch(e){}
 const enc=await(await fetch('data.enc.json')).json();
 const open=async raw=>{const k=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt']);const o=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b64(enc.iv)},k,b64(enc.data))));KEY=k;return o};
 const sv=LS.g('vdn-key');if(sv)try{return await open(b64(sv))}catch(e){}
 $('boot').hidden=true;$('lock').hidden=false;$('pw').focus();
 return new Promise(ok=>$('lock').addEventListener('submit',async ev=>{ev.preventDefault();$('pwe').textContent='Un momento…';
  try{const m=await crypto.subtle.importKey('raw',new TextEncoder().encode($('pw').value.trim().toLowerCase()),'PBKDF2',false,['deriveBits']);
   const raw=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:b64(enc.salt),iterations:enc.it},m,256));const d=await open(raw);LS.s('vdn-key',btoa(String.fromCharCode(...raw)));$('lock').hidden=true;ok(d)}
  catch(e){$('pwe').textContent='Parola non corretta. Riprovate.'}}));
}
const {P,C,H,D,T,F,I,X,N}=await load();$('boot').hidden=true;$('app').hidden=false;
const day=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)},iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const f1=(d,o)=>d.toLocaleDateString('it-IT',o),up=s=>s[0].toUpperCase()+s.slice(1);
let done={};try{done=JSON.parse(LS.g('vdn-done')||'{}')}catch(e){}
let cur=Math.max(0,D.findIndex(x=>x.d===iso(new Date())));
const fromHash=()=>{const m=location.hash.match(/^#giorno-(\d+)$/);if(m&&D[m[1]-1])cur=m[1]-1};fromHash();
/* icone */
const ic={f:'<circle cx="13" cy="4.5" r="1.8"/><path d="M8 21l3-6-2-3 2-5 4 3 3 1M11 15l3 2 1 4M9 8l-3 3"/>',m:'<rect x="6" y="3" width="12" height="14" rx="3"/><path d="M6 11h12M9 21l1.5-4M15 21l-1.5-4M9 14h0M15 14h0"/>',c:'<path d="M4 16v-4l2-5h12l2 5v4zM4 12h16"/><circle cx="7.5" cy="17" r="2"/><circle cx="16.5" cy="17" r="2"/>',b:'<path d="M3 15h18l-3 5H6zM12 15V4l6 8H12M3 22"/>',x:'<path d="M3 13l18-8-6 16-3-6z"/>'};
const svg=p=>`<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const wi=c=>{const cl='<path d="M7 18a4 4 0 0 1 .5-8A5 5 0 0 1 17 9.5 4.2 4.2 0 0 1 17 18z"/>';const s='<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.600L7 7M17 17l1.4 1.400M5.6 18.400L7 17M17 7l1.4-1.4"/>';
 if(c==null)return[svg(cl),''];if(c<2)return[svg(s),'Sereno'];if(c===2)return[svg(s),'Poco nuvoloso'];if(c===3)return[svg(cl),'Nuvoloso'];if(c<50)return[svg('<path d="M4 9h16M4 13h16M6 17h12"/>'),'Nebbia'];
 if(c>70&&c<78||c===85||c===86)return[svg(cl.replace('18z','16z').replace('M7 18','M7 16')+'<path d="M9 20h0M12 21h0M15 20h0" stroke-width="2.5"/>'),'Neve'];if(c>94)return[svg(cl+'<path d="M12 18l-2 3h3l-1 2"/>'),'Temporale'];return[svg(cl.replace('18z','16z').replace('M7 18','M7 16')+'<path d="M9 19l-1 2M13 19l-1 2M17 19l-1 2"/>'),c<60?'Pioviggine':'Pioggia']};
/* meteo: dal vivo se la rete lo permette, altrimenti ultima previsione salvata */
let WX=X,live=false;try{const s=JSON.parse(LS.g('vdn-wx')||'null');if(s)WX={...X,...s}}catch(e){}
async function weather(){const o={};await Promise.all(Object.keys(C).map(async k=>{const[a,b]=C[k].w;try{const j=await(await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${a}&longitude=${b}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=16&timezone=auto`)).json();const d=j.daily;o[k]=d.time.map((t,i)=>[t,d.weather_code[i],d.temperature_2m_max[i],d.temperature_2m_min[i],d.precipitation_probability_max[i]])}catch(e){}}));if(Object.keys(o).length){WX={...WX,...o};live=true;LS.s('vdn-wx',JSON.stringify(WX));wx();info()}}
const wd=(c,d)=>(WX[c]||[]).find(r=>r[0]===d&&r[2]!=null);
function wx(){const x=D[cur],r=wd(x.c,x.d);$('wx').innerHTML=r?(([i,n])=>`${i}<span><b>${Math.round(r[2])}° / ${Math.round(r[3])}°</b>${n}${r[4]!=null?`, pioggia ${r[4]}%`:''}${(day(x.d)-day(iso(new Date())))/864e5>5?'<br>Indicativa, è ancora presto':''}</span>`)(wi(r[1])):`${svg('<path d="M10 14.500V5a2 2 0 0 1 4 0v9.500a4 4 0 1 1-4 0zM12 9v8"/>')}<span>Media di gennaio<br>${E(C[x.c].clim)}</span>`}
/* mappa */
let map,GEO,layers={},over;
const dec=a=>{const o=[];let y=0,x=0;for(let i=0;i<a.length;i+=2){y+=a[i];x+=a[i+1];o.push([y/1e5,x/1e5])}return o};
const REG={ny:['nyx','ny'],yv:['yu','va'],me:['yu','me'],ba:['yu','ba'],tu:['yu','tu'],im:['yu','im'],pa:['pax','pa']};
function region(k){if(layers[k])return layers[k];const g=GEO[k],o={interactive:false,renderer:cv,pane:'vec'},a=L.layerGroup(),mn=L.layerGroup();
 const[s,w,n,e]=g.b;if(!k.endsWith('x')&&k!=='yu')L.rectangle([[s,w],[n,e]],{...o,stroke:false,fillColor:'#1a2540',fillOpacity:1}).addTo(a);
 g.p.forEach(p=>L.polygon(p.map(dec),{...o,stroke:false,fillColor:'#1d3a3a',fillOpacity:1}).addTo(a));
 g.w.forEach(p=>L.polygon(p.map(dec),{...o,stroke:false,fillColor:'#0c3350',fillOpacity:1}).addTo(a));
 L.polyline(g.r[2].map(dec),{...o,color:'#35456a',weight:1}).addTo(mn);
 L.polyline(g.r[1].map(dec),{...o,color:'#465984',weight:1.6}).addTo(a);L.polyline(g.r[0].map(dec),{...o,color:'#5d72a0',weight:k==='yu'||k.endsWith('x')?1.4:2.4}).addTo(a);
 return layers[k]={a,mn,min:k==='ny'||k==='pa'?14:12}}
/* separa i numeri che si coprono */
const spread=()=>{const q=mks.map(m=>{const p=map.latLngToContainerPoint(m.getLatLng());return{m,x:p.x,y:p.y,a:p.x,b:p.y}});for(let k=0;k<60;k++)for(let i=0;i<q.length;i++)for(let j=0;j<i;j++){const A=q[i],B=q[j];let dx=A.x-B.x,dy=A.y-B.y,d=Math.hypot(dx,dy);if(d<29){if(d<.5){dx=1;dy=.4;d=1.1}const f=(29-d)/2/d;A.x+=dx*f;A.y+=dy*f;B.x-=dx*f;B.y-=dy*f}}q.forEach(o=>{const e=o.m.getElement();if(e){e.style.setProperty('margin-left',o.x-o.a-15+'px','important');e.style.setProperty('margin-top',o.y-o.b-15+'px','important')}})};
let cv;const zoomed=()=>{spread();const z=map.getZoom();Object.values(layers).forEach(l=>{const w=map.hasLayer(l.a)&&z>=l.min;w!==map.hasLayer(l.mn)&&(w?l.mn.addTo(map):map.removeLayer(l.mn))})};
async function drawMap(){
 if(!GEO){try{GEO=await(await fetch('geo.json')).json()}catch(e){$('map').textContent='Mappa non disponibile';return}}
 if(!map){map=L.map('map',{zoomControl:false,attributionControl:true,zoomSnap:document.querySelector('link[rel=manifest]')?1:.25,scrollWheelZoom:false,maxZoom:18});L.control.zoom({position:'topright',zoomInTitle:'Ingrandisci',zoomOutTitle:'Riduci'}).addTo(map);map.attributionControl.setPrefix(false).addAttribution('© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>');map.createPane('vec').style.zIndex=150;cv=L.canvas({padding:.3,pane:'vec'});if(document.querySelector('link[rel=manifest]'))L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,crossOrigin:true,className:'osm',keepBuffer:3}).addTo(map);map.setView([40.72,-73.99],12);map.on('zoomend',zoomed)}
 const x=D[cur];Object.values(layers).forEach(l=>{map.removeLayer(l.a);map.removeLayer(l.mn)});if(over)map.removeLayer(over);over=L.featureGroup().addTo(map);
 REG[x.c].forEach(k=>region(k).a.addTo(map));
 const top={renderer:L.svg()},S={f:{color:'#d2ae6a',weight:4},c:{color:'#f0b27a',weight:4},m:{color:'#8fb6ea',weight:3,dashArray:'8 7'},b:{color:'#7fd3d8',weight:3,dashArray:'1 7',lineCap:'round'}};
 x.r.forEach(([a,b,m,g])=>L.polyline(g?dec(g):[P[a],P[b]],{...S[m],...top,interactive:false}).addTo(over));
 const last=[...x.s].reverse().find(s=>s[7]),far=p=>Math.hypot(P[p][0]-P[last[7]][0],P[p][1]-P[last[7]][1])>4;
 const at={};x.s.forEach((s,i)=>{if(s[7]&&!far(s[7]))(at[s[7]]??=[]).push(i)});
 const mk=L.layerGroup().addTo(over),bd=[];mks=[];
 Object.entries(at).forEach(([p,is])=>{bd.push(P[p]);const mm=L.marker(P[p],{icon:L.divIcon({className:'pin',html:is.map(i=>i+1).join('·').length>3?(is[0]+1)+'+':is.map(i=>i+1).join('·')}),keyboard:true,title:x.s[is[0]][1],riseOnHover:true});mm.bindTooltip(E(is.map(i=>(i+1)+'. '+x.s[i][1]).join(' — ')).replaceAll(' — ','<br>'),{direction:'top',offset:[0,-14]});mm.on('click',()=>$('s'+is[0]).scrollIntoView({block:'center',behavior:'smooth'}));mm.addTo(mk);mks.push(mm);is.forEach(i=>pins[i]=mm)});
 if(x.h&&!at[H[x.h].p]&&!far(H[x.h].p)){L.marker(P[H[x.h].p],{icon:L.divIcon({className:'pin h',html:'H'}),title:H[x.h].n}).bindTooltip(E(H[x.h].n),{direction:'top',offset:[0,-14]}).addTo(mk)}
 map.invalidateSize();const B=L.latLngBounds(bd);map.fitBounds(B,{paddingTopLeft:[30,30],paddingBottomRight:[62,36],maxZoom:16,animate:false});zoomed();
 const ms=new Set(x.r.map(r=>r[2]));$('leg').innerHTML=[['f','A piedi'],['m','Metro o treno'],['c','Auto, taxi o pullman'],['b','Traghetto o barca']].filter(l=>ms.has(l[0])).map(l=>`<span><i class="${l[0]}"></i>${l[1]}</span>`).join('');$('leg').hidden=!ms.size}
let pins={},mks=[];
function days(){let h='',g=null;D.forEach((x,i)=>{if(g!==x.c){h+=(g?'</div></div>':'')+`<div class="g"><span>${E(C[x.c].n)}</span><div>`;g=x.c}const d=day(x.d);h+=`<button class="d" data-i="${i}" aria-current="${i===cur}" aria-label="${f1(d,{weekday:'long',day:'numeric',month:'long'})}">${f1(d,{weekday:'short'})}<b>${d.getDate()}</b></button>`});$('days').innerHTML=h+'</div></div>';const a=$('days').querySelector('[aria-current=true]');$('days').scrollLeft=a.offsetLeft-$('days').clientWidth/2+24}
$('days').addEventListener('click',e=>{const b=e.target.closest('.d');if(b)go(+b.dataset.i)});
const mode=(x,s)=>{const r=x.r.find(r=>r[1]===s[7]);return r?r[2]:/metro|linea|rer/i.test(s[3])?'m':/traghetto|barca/i.test(s[3])?'b':/piedi/i.test(s[3])?'f':'c'};
const how=s=>{const r=s[10],k=r&&String(r[1]).replace('.',',');if(r&&r[2]==='f'&&(/minut|^a piedi/i.test(s[3])||!s[3])){const t=(s[3].match(/lungo[^,]*/)||[''])[0];return `A piedi${t?' '+t:''}, ${r[0]} minuti (${k} km)`}return s[3]?s[3]+(r&&r[2]==='c'&&r[1]>15?` (${Math.round(r[1])} km)`:''):''};
function now(x){const t=new Intl.DateTimeFormat('sv-SE',{timeZone:C[x.c].tz,dateStyle:'short',timeStyle:'short'}).format(new Date());if(t.slice(0,10)!==x.d)return-1;let n=-1;x.s.forEach((s,i)=>{if(s[0]&&s[0].padStart(5,'0')<=t.slice(11,16))n=i});return Math.max(0,n)}
function render(){const x=D[cur],d=day(x.d),c=C[x.c],n=now(x);pins={};
 $('city').textContent=`${c.n}, giorno ${cur+1} di ${D.length}`;$('title').textContent=up(f1(d,{weekday:'long',day:'numeric',month:'long'}));$('sub').textContent=x.t;wx();
 const h=x.h&&H[x.h];$('hotel').hidden=!h;if(h)$('hotel').innerHTML=`<small>Stanotte dormite qui</small><h3>${E(h.n)}</h3><p>${E(h.a)}</p><p>${E(h.x)}</p>${h.tel?`<p>Tel. ${E(h.tel)}</p>`:''}<div class="ac"><button class="btn" data-t="${x.h}">Prenotazione</button><a class="btn" target="_blank" rel="noopener" href="${gm(h.p,'transit')}">Torna in hotel</a></div>`;
 $('prog').textContent=[x.w,x.z].filter(Boolean).join(', ');
 $('stops').innerHTML=x.s.map((s,i)=>{const id=x.d+'-'+i,on=!!done[id],hw=how(s),m=mode(x,s);return `${hw?`<li class="how">${svg(ic[m])}<span>${E(hw)}</span></li>`:i?'<li class="how" aria-hidden="true"></li>':''}<li class="s${on?' done':''}${i===n?' now':''}" id="s${i}"><div class="sh"><span class="n">${i+1}</span><span>${s[0]?`<time>${E(s[0])}</time>`:'<em>Facoltativo</em>'}${s[9]?' <em>circa</em>':''}${i===n?' <em>adesso</em>':''}</span><button class="ck" data-id="${id}" aria-pressed="${on}">${on?'Fatto':'Segna fatto'}</button></div><div class="sb"><h3>${E(s[1])}</h3><p class="a">${E(s[2])}</p>${s[4]?`<p class="x">${E(s[4])}</p>`:''}${s[6]?`<span class="st ${s[5]}">${E(s[6])}</span>`:''}<div class="ac">${s[8]?`<button class="btn p" data-t="${s[8]}">${T.find(t=>t.k===s[8])?.q?'Mostra QR':'Biglietto'}</button>`:''}${s[7]?`<a class="btn" target="_blank" rel="noopener" href="${gm(s[7],{f:'walking',m:'transit',c:'driving',b:'transit'}[m])}">Portami qui</a><button class="btn" data-p="${i}">Sulla mappa</button>`:''}</div></div></li>`}).join('');
 $('next').textContent=cur<D.length-1?'Domani: '+D[cur+1].t+'.':'Bentornati a casa.'}
const gm=(p,m)=>`https://www.google.com/maps/dir/?api=1&destination=${P[p].join('%2C')}&travelmode=${m}`;
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const q=b.dataset;
 if(q.id){done[q.id]?delete done[q.id]:done[q.id]=1;LS.s('vdn-done',JSON.stringify(done));const on=!!done[q.id];b.setAttribute('aria-pressed',on);b.textContent=on?'Fatto':'Segna fatto';b.closest('.s').classList.toggle('done',on)}
 else if(q.k){done[q.k]?delete done[q.k]:done[q.k]=1;LS.s('vdn-done',JSON.stringify(done));document.querySelectorAll('[data-k="'+q.k+'"]').forEach(e=>e.setAttribute('aria-pressed',!!done[q.k]))}
 else if(q.d!=null){dom=+q.d;domani()}
 else if(q.t)ticket(q.t);else if(q.v)tab(q.v,1);
 else if(q.p!=null){const m=pins[q.p];if(m){map.setView(m.getLatLng(),16,{animate:false});m.openTooltip()}$('map').scrollIntoView({block:'center',behavior:'smooth'})}
 else if(q.r)doc(q.r,q.n);else if('dclose'in q)$('doc').close();else if('close'in q)$('dlg').close();else if(q.c)navigator.clipboard.writeText(q.c).then(()=>b.textContent='Copiato',()=>b.textContent='Tenete premuto il codice')});
function qr(m){const n=+m.at(-1),B=36n;let p='';m.slice(0,-1).forEach((r,y)=>{let v=0n;for(const ch of r)v=v*B+BigInt(parseInt(ch,36));const s=v.toString(2).padStart(n,'0');for(let x=0;x<n;x++)if(s[x]==='1')p+=`M${x} ${y}h1v1h-1z`});return `<svg viewBox="-2 -2 ${n+4} ${n+4}" shape-rendering="crispEdges" role="img" aria-label="Codice QR"><path d="${p}"/></svg>`}
const mk=(b,t)=>URL.createObjectURL(new Blob([b64(b)],{type:t}));let urls=[];
async function doc(id,n){const B=$('docb');urls.forEach(u=>URL.revokeObjectURL(u));urls=[];$('docn').textContent=n;$('docf').hidden=true;B.innerHTML='<p>Apro la ricevuta…</p>';if(!$('doc').open)$('doc').showModal();
 try{let o;if(KEY){const r=await fetch('r/'+id+'.bin');if(!r.ok)throw 0;const u=new Uint8Array(await r.arrayBuffer());o=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:u.slice(0,12)},KEY,u.slice(12))))}else{const r=await fetch('r/'+id+'.json');if(!r.ok)throw 0;o=await r.json()}
  B.innerHTML=o.p.map((p,i)=>{const u=mk(p,'image/webp');urls.push(u);return `<img src="${u}" alt="${E(n)}, pagina ${i+1}">`}).join('');B.className='';B.scrollTop=0;const u=mk(o.f,'application/pdf');urls.push(u);const l=$('docf');l.href=u;l.download=n.replace(/[^\p{L}\d -]/gu,'')+'.pdf';l.hidden=false}
 catch(e){B.innerHTML='<p>Ricevuta non ancora salvata su questo telefono. Apritela una volta con internet.</p>'}}
$('docb').addEventListener('click',e=>{if(e.target.tagName!=='IMG')return;const B=$('docb'),x=e.offsetX/e.target.width,im=e.target;B.classList.toggle('z');const y=e.offsetY/im.height;if(B.classList.contains('z')){B.scrollLeft=x*B.scrollWidth-B.clientWidth/2;}});
function ticket(k){const t=T.find(t=>t.k===k);if(!t)return;$('dlgc').innerHTML=`<div class="dh"><h2>${E(t.n)}</h2><p>${E(t.r)}</p><p>${E(t.w)}</p></div><div class="cd"><span>${E(t.cl)}</span><b>${E(t.c)}</b></div>${t.q?`<div class="qr">${t.q.map(q=>`<figure>${qr(q[2])}${E(q[0])}<small>${E(q[1].startsWith('http')?q[1].split('=').pop():q[1])}</small></figure>`).join('')}</div>`:''}<dl>${t.f.map(f=>`<div><dt>${E(f[0])}</dt><dd>${E(f[1])}</dd></div>`).join('')}${t.o?`<div><dt>Contatti</dt><dd>${E(t.o)}</dd></div>`:''}</dl>${t.a?`<div class="rc">${t.a.map(x=>`<button class="btn p" data-r="${x[0]}" data-n="${E(t.n+' - '+x[1])}">${E(x[1])}</button>`).join('')}</div>`:''}<div class="df">${t.c?`<button class="btn" data-c="${E(t.c)}">Copia codice</button>`:''}<button class="btn p" data-close>Chiudi</button></div>`;$('dlg').showModal();$('dlg').scrollTop=0}
$('dlg').addEventListener('click',e=>{if(e.target===$('dlg'))$('dlg').close()});
function tix(){$('todo').innerHTML=F.map(f=>`<li><b>${E(f[0])}</b><span>${E(f[1])}</span></li>`).join('');$('tix').innerHTML=['Voli','Hotel','Trasporti','Esperienze','Documenti'].map(g=>`<h3 class="tg">${g}</h3><div class="tl">${T.filter(t=>t.g===g).sort((a,b)=>a.d<b.d?-1:1).map(t=>`<button class="t" data-t="${t.k}"><span><b>${E(t.n)}</b><i>${E(t.r)}</i><u>${E(t.w)}</u></span><span>${t.q?svg('<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2M14 18v2M18 18h2v2h-2z"/>')+'QR':svg('<path d="M9 5l7 7-7 7"/>')+'Apri'}</span></button>`).join('')}</div>`).join('')}
function info(){$('info').innerHTML=I.map(([k,n,l])=>{const r=(WX[k]||[]).filter(r=>r[2]!=null&&r[0]>=iso(new Date())).slice(0,6);return `<article class="blk"><h3>${E(n)}</h3><p class="ck2" data-z="${C[k].tz}"></p><small>${E(C[k].it)}</small>${r.length?`<div class="fw">${r.map(r=>`<span>${f1(day(r[0]),{weekday:'short',day:'numeric'})}${wi(r[1])[0]}<b>${Math.round(r[2])}°</b>${Math.round(r[3])}°</span>`).join('')}</div>`:''}<ul>${l.map(t=>`<li>${E(t)}</li>`).join('')}</ul></article>`}).join('')+`<article class="blk"><h3>Assistenza</h3><ul><li>Assicurazione AXA, emergenza medica 24 ore su 24: +39 02 5003 3158</li><li>Spese mediche fino a €500.000 a persona</li><li>Unità di Crisi della Farnesina: +39 06 36225</li><li>Pullman ADO: solucioneshola@ado.com.mx</li><li>Daytrip: +1 628 288 2020</li></ul></article>`;clk()}
const clk=()=>document.querySelectorAll('[data-z]').forEach(e=>e.textContent=new Date().toLocaleTimeString('it-IT',{timeZone:e.dataset.z,hour:'2-digit',minute:'2-digit'}));setInterval(clk,2e4);
function tab(v,s){['day','dom','tix','info'].forEach(k=>$('v-'+k).hidden=k!==v);$('top').hidden=$('days').hidden=v!=='day';document.querySelectorAll('#tabs button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v));if(v==='dom'){dom=domI()??dom;domani()}if(s)scrollTo(0,0);if(v==='day'&&map)map.invalidateSize()}
/* per domani */
let dom=0;
const domI=()=>{const n=new Date();if(n.getHours()>=5)n.setDate(n.getDate()+1);const i=D.findIndex(x=>x.d===iso(n));return i<0?null:i};
const lista=i=>{const n=N[i];return `<p class="us">${E(n.u)}</p>`+[['r','Ricordare'],['v','Verificare'],['p','Prenotare'],['g','Pagare']].filter(g=>n[g[0]].length).map(([k,t])=>`<h3 class="pg">${t}</h3><ul class="pl">${n[k].map((x,j)=>{const id=`p${i}${k}${j}`;return `<li><button data-k="${id}" aria-pressed="${!!done[id]}"><i></i><span>${E(x)}</span></button></li>`}).join('')}</ul>`).join('')};
const nomeG=i=>f1(day(D[i].d),{weekday:'long',day:'numeric',month:'long'});
function domani(){const i=dom;$('domt').textContent=i===domI()?'Per domani':'Da preparare';$('dom').innerHTML=`<div class="pn"><button class="btn" data-d="${i-1}"${i?'':' disabled'} aria-label="Giorno prima">‹</button><p><b>${E(up(nomeG(i)))}</b>${E(D[i].t)}</p><button class="btn" data-d="${i+1}"${i<D.length-1?'':' disabled'} aria-label="Giorno dopo">›</button></div>${lista(i)}`}
function sera(){const i=domI(),h=new Date().getHours();if(i==null||(h<18&&h>=5)||LS.g('vdn-sera')===D[i].d||$('dlg').open||$('doc').open)return;LS.s('vdn-sera',D[i].d);$('dlgc').innerHTML=`<div class="dh"><h2>Per domani</h2><p>${E(up(nomeG(i)))}</p><p>${E(D[i].t)}</p></div><div class="ps">${lista(i)}</div><div class="df"><button class="btn p" data-close>Chiudi</button></div>`;$('dlg').showModal();$('dlg').scrollTop=0}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sera()});setInterval(sera,6e4);
function go(i){cur=i;history.replaceState(null,'','#giorno-'+(i+1));days();render();drawMap();scrollTo(0,0)}
addEventListener('hashchange',()=>{fromHash();days();render();drawMap()});
addEventListener('claude:export',e=>e.detail.setRows('#stops',D.flatMap(x=>x.s.map((s,i)=>({Giorno:x.d,Ora:s[0],Tappa:s[1],Indirizzo:s[2],Come:how(s),Note:s[4],Biglietto:s[6],Fatto:done[x.d+'-'+i]?'sì':''})))));
tab('day');days();render();tix();info();drawMap();weather();sera();if('serviceWorker'in navigator&&document.querySelector('link[rel=manifest]'))navigator.serviceWorker.register('sw.js').catch(()=>{});
})().catch(e=>{const b=document.getElementById('boot');b.hidden=false;b.textContent='Non riesco ad aprire i dati. Ricaricate la pagina.';console.error(e)});
