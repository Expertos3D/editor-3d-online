// ===== Interfaz =====
const CDN="https://cdn.jsdelivr.net/npm/",V3="three@0.187.0",VM="manifold-3d@4.0.0";
const root=document.getElementById("e3ded"), $=s=>root.querySelector(s), $$=s=>[...root.querySelectorAll(s)];
const PAL=["#2563EB","#F97316","#16A34A","#A855F7","#E11D48","#0D9488","#CA8A04","#64748B"];
// Dónde está el visor 3D. En una copia del editor fuera de la web no hay visor y no se enseña el botón
const VISOR=root.dataset.visor||(/(^|\.)expertos3d\.com$/.test(location.hostname)?"/software-3d/visor-3d-online":"");
const S={objs:[],sel:[],paso:1,cama:220,modo:"translate",tab:"fig"};
let seq=1,hist=[],hi=-1,T3,scene,camera,ren,orbit,tc,pivot,bed,ghost,ready=false,view,active=false,timer;
const nodes=new Map(); // id -> {g,key}
const st=(t,k,h)=>{const e=$(".e3ded-st");e.textContent=t||"";if(h)e.insertAdjacentHTML("beforeend"," "+h);e.className="e3ded-st"+(k?" is-"+k:"");};
const el=(h)=>{const d=document.createElement("div");d.innerHTML=h.trim();return d.firstChild;};
const nf=(x,d=2)=>(+(+x).toFixed(d)).toLocaleString("es-ES",{maximumFractionDigits:d,useGrouping:false});
const pn=s=>{const x=parseFloat(String(s).replace(/\s/g,"").replace(",","."));return isFinite(x)?x:NaN;};
const walk=(L,f,par=null)=>{for(const n of L){if(f(n,par))return true;if(n.kids&&walk(n.kids,f,n))return true;}return false;};
const find=id=>{let r=null;walk(S.objs,(n,par)=>n.id===id&&(r={n,par}));return r;};
const tops=()=>S.sel.map(i=>S.objs.find(o=>o.id===i)).filter(Boolean);
const clone=o=>JSON.parse(JSON.stringify(o));
const reid=n=>{n.id=seq++;(n.kids||[]).forEach(reid);return n;};
const safe=fn=>{try{return fn();}catch(e){st(e.message||"No se pudo calcular la pieza.","err");return null;}};
const bb=n=>scope(()=>{const b=place(ev(n),n).boundingBox();return{min:[...b.min],max:[...b.max]};});

// ---- iconos ----
const ic=(d,x="")=>`<svg viewBox="0 0 32 32" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true" ${x}>${d}</svg>`;
const IC={caja:'<path d="M5 10l11-5 11 5v12l-11 5-11-5zM5 10l11 5 11-5M16 15v12"/>',cilindro:'<ellipse cx="16" cy="8" rx="9" ry="3.5"/><path d="M7 8v16c0 2 4 3.500 9 3.500s9-1.500 9-3.500V8"/>',esfera:'<circle cx="16" cy="16" r="11"/><path d="M5 16c0 2 5 4 11 4s11-2 11-4"/>',cono:'<path d="M16 4L6 24c0 2 4.500 3.500 10 3.500S26 26 26 24z"/><path d="M6 24c0-2 4.500-3.500 10-3.500S26 22 26 24" opacity=".5"/>',prisma:'<path d="M10 5h12l5 5-5 5H10l-5-5zM5 10v12l5 5h12l5-5V10M10 15v12M22 15v12"/>',tubo:'<ellipse cx="16" cy="8" rx="10" ry="4"/><ellipse cx="16" cy="8" rx="5" ry="1.800"/><path d="M6 8v16c0 2.200 4.500 4 10 4s10-1.800 10-4V8"/>',cuna:'<path d="M5 25V8l6-3 16 17-6 3zM5 8l16 17"/>',anillo:'<ellipse cx="16" cy="16" rx="12" ry="8"/><ellipse cx="16" cy="15" rx="5" ry="2.500"/>',ranura:'<rect x="4" y="11" width="24" height="10" rx="5"/>',hueca:'<path d="M5 13l11-4 11 4v10l-11 5-11-5zM5 13l11 5 11-5M16 18v10"/><path d="M5 8l11-4 11 4-11 4z" opacity=".6"/>',tornillo:'<path d="M9 4h14v6H9zM12 10v16l4 2 4-2V10M12 14l8 2M12 18l8 2M12 22l8 2"/>',tuerca:'<path d="M10 5h12l6 11-6 11H10L4 16z"/><circle cx="16" cy="16" r="5.500"/><path d="M16 8a8 8 0 018 8" opacity=".5"/>',rosca:'<path d="M4 7h24v18H4z" opacity=".5"/><path d="M11 7v14h10V7M11 11l10 2M11 15l10 2M11 19l7 1.500"/>',paso:'<path d="M4 9h24v15H4z" opacity=".5"/><path d="M9 9l4 5v10M23 9l-4 5v10"/>'};
const GR=[["Básicas",["caja","cilindro","esfera","cono","prisma","tubo","cuna","anillo","ranura"]],["Tornillería y cajas",["tornillo","tuerca","rosca","paso","hueca"]]];

// ---- carga ----
// cartel mientras se descargan las librerías: dos pasos con barra y segundos
const carga={prog:0,t0:0,reloj:0,
  pinta(){const s=Math.round((Date.now()-this.t0)/1000);$(".e3ded-barra i").style.width=(this.prog<1?5+80*this.prog:92)+"%";$(".e3ded-c1").textContent=this.prog<1?"Paso 1 de 2: programa 3D":"Paso 2 de 2: preparando la cama y las herramientas";
    $(".e3ded-c2").textContent=s<4?"Suele tardar unos segundos.":s<15?`Han pasado ${s} s. Con una conexión lenta puede tardar unos 15 s.`:s<45?`Han pasado ${s} s. La conexión va lenta: espera un poco, no hace falta recargar.`:`Han pasado ${s} s. Tarda más de lo normal: puedes esperar o recargar la página.`;},
  abre(){this.prog=0;this.t0=Date.now();$(".e3ded-open").hidden=true;$(".e3ded-err").textContent="";$(".e3ded-carga").hidden=false;this.pinta();clearInterval(this.reloj);this.reloj=setInterval(()=>this.pinta(),500);},
  cierra(){clearInterval(this.reloj);$(".e3ded-carga").hidden=true;$(".e3ded-open").hidden=false;}};
const lib=p=>p.then(x=>{carga.prog=Math.min(.99,carga.prog+.2);return x;});
async function abrir(){ const b=$(".e3ded-open");if(b.disabled)return;b.disabled=true;carga.abre();
  try{ const [t,o,c,m]=await Promise.all([lib(import(CDN+V3+"/+esm")),lib(import(CDN+V3+"/examples/jsm/controls/OrbitControls.js/+esm")),lib(import(CDN+V3+"/examples/jsm/controls/TransformControls.js/+esm")),lib(import(CDN+VM+"/manifold.js"))]);
    const w=await m.default({locateFile:()=>CDN+VM+"/manifold.wasm"});w.setup();if(!MF)initKernel(w);T3=t;carga.prog=1;carga.pinta();await new Promise(r=>setTimeout(r,60));
    // el proyecto guardado se lee antes de mostrar el editor: así nada que se añada o que llegue del visor lo pisa
    let d=null;try{d=await Promise.race([idb("get"),new Promise(r=>setTimeout(r,8e3))]);}catch(e){}
    carga.cierra();$(".e3ded-cover").hidden=true;$(".e3ded-app").hidden=false;montar(o.OrbitControls,c.TransformControls);if(llega)root.scrollIntoView(); /* con el editor abierto la página es más alta */
    if(d&&d.objs&&d.objs.length){cargar(d);st("Se ha recuperado tu último proyecto, guardado en este navegador.","ok");}else{commit(true);} pintar();ready=true;
    if(llega)await recibe();
  }catch(e){ console.error(e);carga.cierra();$(".e3ded-cover").hidden=false;$(".e3ded-app").hidden=true;b.disabled=false;b.textContent="Reintentar";$(".e3ded-err").textContent=/WebGL/i.test(e.message)?"Tu navegador tiene desactivados los gráficos 3D (WebGL).":"No se pudo cargar el editor. Comprueba la conexión e inténtalo de nuevo."; } }
function montar(OC,TC){ const box=$(".e3ded-view"),cv=$("canvas");
  ren=new T3.WebGLRenderer({canvas:cv,antialias:true,alpha:false});ren.setPixelRatio(Math.min(devicePixelRatio||1,2));
  scene=new T3.Scene();scene.background=new T3.Color("#EEF2F7");camera=new T3.PerspectiveCamera(40,1,.5,6000);camera.up.set(0,0,1);
  scene.add(new T3.HemisphereLight("#ffffff","#8FA0B8",2.1));const l=new T3.DirectionalLight("#ffffff",2);camera.add(l);l.position.set(-60,90,40);scene.add(camera);
  bed=new T3.Group();scene.add(bed);dibCama();
  tc=new TC(camera,cv);tc.setSize(.8);pivot=new T3.Object3D();pivot.rotation.order="ZYX";scene.add(pivot);const h=tc.getHelper?tc.getHelper():tc;scene.add(h);
  let dr=null,dn=null;
  cv.addEventListener("pointerdown",e=>{ active=true; dn=[e.clientX,e.clientY]; if(tc.axis||e.button!==0||S.modo!=="translate"||e.shiftKey||e.ctrlKey||e.metaKey) return;
    const r=rayo(e); if(!r||!S.sel.includes(r.id)) return; const pl=new T3.Plane(new T3.Vector3(0,0,1),-r.p.z);
    dr={pl,p:r.p,ini:tops().map(o=>[o,[...o.pos]])};orbit.enabled=false;cv.setPointerCapture(e.pointerId); });
  cv.addEventListener("pointermove",e=>{ if(!dr)return; const p=rc(e).ray.intersectPlane(dr.pl,new T3.Vector3());if(!p)return;const q=x=>Math.round(x/S.paso)*S.paso;
    dr.ini.forEach(([o,a])=>{o.pos=[+(a[0]+q(p.x-dr.p.x)).toFixed(3),+(a[1]+q(p.y-dr.p.y)).toFixed(3),a[2]];});mover(); });
  const up=e=>{ if(dr){const mv=dr.ini.some(([o,a])=>o.pos.some((x,i)=>x!==a[i]));dr=null;orbit.enabled=true;if(mv){commit();panel();dn=null;return;}}
    if(dn&&Math.hypot(e.clientX-dn[0],e.clientY-dn[1])<5&&!tc.dragging){const r=rayo(e);sel(r?r.id:null,e.shiftKey||e.ctrlKey||e.metaKey);} dn=null; };
  cv.addEventListener("pointerup",up);cv.addEventListener("pointercancel",()=>{dr=null;dn=null;orbit.enabled=true;});
  document.addEventListener("pointerdown",e=>{if(!root.contains(e.target))active=false;});
  orbit=new OC(camera,cv);orbit.enableDamping=false;orbit.maxPolarAngle=Math.PI*.98;orbit.addEventListener("change",dib);
  cv.addEventListener("wheel",e=>{if(!active&&!root.classList.contains("is-full")){e.stopImmediatePropagation();aviso();}},{capture:true,passive:true});
  let p0=null; tc.addEventListener("change",dib);
  tc.addEventListener("dragging-changed",e=>{orbit.enabled=!e.value;if(e.value)p0={p:pivot.position.clone(),o:tops().map(o=>[o,[...o.pos]])};else if(p0){p0=null;commit();panel();}});
  tc.addEventListener("objectChange",()=>{ if(!p0)return; const R=x=>+x.toFixed(3);
    if(S.modo==="translate"){const d=pivot.position.clone().sub(p0.p);p0.o.forEach(([o,a])=>o.pos=[R(a[0]+d.x),R(a[1]+d.y),R(a[2]+d.z)]);}
    else {const o=p0.o[0]&&p0.o[0][0];if(o)o.rot=["x","y","z"].map(k=>R(pivot.rotation[k]*180/Math.PI));} mover(false); });
  new ResizeObserver(talla).observe(box);talla();vista("iso"); }
let avT;function aviso(){const a=$(".e3ded-hint");a.hidden=false;clearTimeout(avT);avT=setTimeout(()=>a.hidden=true,1400);}
function dibCama(){ bed.clear();const c=S.cama,n=c/10,g=new T3.GridHelper(c,n,"#8CA0BC","#CBD5E1");g.rotation.x=Math.PI/2;g.position.z=-.05;bed.add(g);
  const b=new T3.LineLoop(new T3.BufferGeometry().setFromPoints([[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>new T3.Vector3(x*c/2,y*c/2,-.04))),new T3.LineBasicMaterial({color:"#64748B"}));bed.add(b);
  [["#DC2626",[1,0,0]],["#16A34A",[0,1,0]],["#2563EB",[0,0,1]]].forEach(([k,v])=>bed.add(new T3.Line(new T3.BufferGeometry().setFromPoints([new T3.Vector3(-c/2,-c/2,0),new T3.Vector3(-c/2+v[0]*20,-c/2+v[1]*20,v[2]*20)]),new T3.LineBasicMaterial({color:k}))));dib(); }
function talla(){const b=$(".e3ded-view"),w=b.clientWidth,h=b.clientHeight;if(!w||!h)return;ren.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();dib();}
let pend=false;function dib(){if(pend||!ren)return;pend=true;const go=()=>{if(!pend)return;pend=false;ren.render(scene,camera);};requestAnimationFrame(go);setTimeout(go,120);}
const rcst={};function rc(e){const r=$("canvas").getBoundingClientRect();rcst.r=rcst.r||new T3.Raycaster();rcst.r.setFromCamera(new T3.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),camera);return rcst.r;}
function rayo(e){const L=[];nodes.forEach(x=>L.push(x.m));const h=rc(e).intersectObjects(L,false)[0];return h?{id:h.object.userData.id,p:h.point}:null;}
function caja3(L){const b=new T3.Box3();L.forEach(n=>{const x=safe(()=>bb(n));if(x){b.expandByPoint(new T3.Vector3(...x.min));b.expandByPoint(new T3.Vector3(...x.max));}});return b;}
function vista(q){ const d={iso:[-.75,-1.15,.85],arriba:[0,-.0001,1],frente:[0,-1,.02],derecha:[1,0,.02]}[q]||null,L=tops().length?tops():S.objs;let c=new T3.Vector3(0,0,0),r=S.cama*.36;
  if(L.length){const b=caja3(L);if(!b.isEmpty()){b.getCenter(c);r=Math.max(b.getSize(new T3.Vector3()).length()/2,8);}}
  const v=d?new T3.Vector3(...d).normalize():camera.position.clone().sub(orbit.target).normalize(),a=Math.min(1,camera.aspect);
  orbit.target.copy(c);camera.position.copy(c).addScaledVector(v,r*1.25/Math.sin(20*Math.PI/180)/a);orbit.update();dib(); }

// ---- escena ----
const defE=(n)=>n>3e4?null:28;
function geo(n){ const m=ev(n);const r=scope(()=>{const q=m.calculateNormals(0,35),g=q.getMesh();return{p:g.vertProperties,t:g.triVerts,k:g.numProp};});
  const g=new T3.BufferGeometry(),c=r.p.length/r.k,P=new Float32Array(c*3),N=new Float32Array(c*3);for(let i=0;i<c;i++)for(let j=0;j<3;j++){P[i*3+j]=r.p[i*r.k+j];N[i*3+j]=r.p[i*r.k+3+j];}
  g.setAttribute("position",new T3.BufferAttribute(P,3));g.setAttribute("normal",new T3.BufferAttribute(N,3));g.setIndex(new T3.BufferAttribute(new Uint32Array(r.t),1));g.computeBoundingSphere();return g; }
const coloca=(o,n)=>{o.position.set(...n.pos);o.rotation.set(...n.rot.map(a=>a*Math.PI/180),"ZYX");};
function pintar(){ if(!ready)return;const vivos=new Set();
  for(const n of S.objs){ vivos.add(n.id);let x=nodes.get(n.id);const k=nkey(n);
    if(!x){const m=new T3.Mesh(new T3.BufferGeometry(),new T3.MeshStandardMaterial({roughness:.62,metalness:.02,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1}));m.userData.id=n.id;x={m,e:null,k:null};scene.add(m);nodes.set(n.id,x);}
    if(x.k!==k){try{const g=geo(n);x.m.geometry.dispose();x.m.geometry=g;x.k=k;x.err=null;if(x.e){x.m.remove(x.e);x.e.geometry.dispose();x.e=null;}
       const a=defE(g.index.count/3);if(a){x.e=new T3.LineSegments(new T3.EdgesGeometry(g,a),new T3.LineBasicMaterial({transparent:true,opacity:.45,color:"#0F172A"}));x.e.raycast=()=>{};x.m.add(x.e);}
      }catch(e){x.err=e.message||"No se pudo calcular esta pieza.";st(x.err,"err");}}
    const on=S.sel.includes(n.id);const hu=n.type&&SH[n.type]&&SH[n.type].her,mt=x.m.material;mt.transparent=!!hu;mt.opacity=hu?.55:1;mt.depthTest=!hu;x.m.renderOrder=hu?2:0;mt.color.set(hu?"#EF4444":n.color);x.m.material.emissive.set(on?"#1D4ED8":"#000000");x.m.material.emissiveIntensity=on?.12:0;if(x.e){x.e.material.color.set(on?"#1D4ED8":"#0F172A");x.e.material.opacity=on?1:.45;}coloca(x.m,n); }
  nodes.forEach((x,id)=>{if(!vivos.has(id)){scene.remove(x.m);x.m.geometry.dispose();x.m.material.dispose();nodes.delete(id);}});
  // pieza interior seleccionada: se ve como fantasma
  if(ghost){scene.remove(ghost);ghost.traverse(o=>o.geometry&&o.geometry.dispose());ghost=null;}
  const f=S.sel.length===1&&find(S.sel[0]); if(f&&f.par){const ch=[];let t=f;while(t){ch.unshift(t.n);t=t.par?find(t.par.id):null;} try{ghost=new T3.Group();let g=ghost;ch.forEach(n=>{const a=new T3.Group();coloca(a,n);g.add(a);g=a;});g.add(new T3.Mesh(geo(f.n),new T3.MeshStandardMaterial({color:"#EF4444",transparent:true,opacity:.45,depthTest:false})));scene.add(ghost);}catch(e){ghost=null;}}
  pivote();sweep(S.objs);panel();dib(); }
function pivote(){const t=tops(),o=t[t.length-1];if(!o||(S.modo==="rotate"&&t.length!==1)){tc.detach();return;}coloca(pivot,o);tc.setMode(S.modo);tc.setSpace(S.modo==="rotate"?"local":"world");tc.setTranslationSnap(S.paso);tc.setRotationSnap(Math.PI/12);if(tc.object!==pivot)tc.attach(pivot);}
function mover(p=true){S.objs.forEach(n=>{const x=nodes.get(n.id);if(x)coloca(x.m,n);});if(p)pivote();medidas();dib();}
function sel(id,add){ if(id==null){if(!add)S.sel=[];}else if(add){const i=S.sel.indexOf(id);if(i>=0)S.sel.splice(i,1);else S.sel=[...tops().map(o=>o.id),id];}else S.sel=[id];
  if(S.sel.length&&S.tab==="fig"&&!movil())S.tab="fig";st("");pintar(); }
const movil=()=>root.clientWidth<820;

// ---- historial y guardado ----
function commit(ini){ const j=JSON.stringify(S.objs);if(!ini&&hist[hi]===j)return;hist=hist.slice(0,hi+1);hist.push(j);if(hist.length>80)hist.shift();hi=hist.length-1;botones();clearTimeout(timer);timer=setTimeout(guardar,500); }
function ir(d){if(hi+d<0||hi+d>=hist.length)return;hi+=d;S.objs=JSON.parse(hist[hi]);S.sel=S.sel.filter(i=>find(i));if(S.sel.length>1)S.sel=tops().map(o=>o.id);guardar();st("");pintar();botones();}
function botones(){$('[data-a="undo"]').disabled=hi<=0;$('[data-a="redo"]').disabled=hi>=hist.length-1;}
// El proyecto se guarda solo en este navegador. Si se sigue en otra pestaña, esta deja de guardar para no pisar lo nuevo
const TAB=Math.random().toString(36).slice(2),canal="BroadcastChannel"in window?new BroadcastChannel("e3d-editor"):null;let ajeno=false;
function guardar(){clearTimeout(timer);timer=0;if(ajeno)return;idb("put",datos()).then(()=>canal&&canal.postMessage({guarda:TAB}),()=>{});}
if(canal)canal.onmessage=e=>{if(!ready||ajeno||!e.data||!e.data.guarda||e.data.guarda===TAB)return;ajeno=true;clearTimeout(timer);timer=0;$(".e3ded-aj").hidden=false;};
// en una pestaña oculta el navegador retrasa los temporizadores: al salir se guarda en el momento
document.addEventListener("visibilitychange",()=>{if(document.hidden&&timer)guardar();});
const datos=()=>{const m={};walk(S.objs,n=>{if(n.mid&&meshes.has(n.mid))m[n.mid]=meshes.get(n.mid);});return{app:"expertos3d-editor",ver:1,cama:S.cama,objs:clone(S.objs),meshes:m};};
function cargar(d){ Object.entries(d.meshes||{}).forEach(([k,v])=>meshes.set(k,v));S.objs=d.objs;S.sel=[];S.cama=d.cama||220;$('[data-c="cama"]').value=S.cama;let m=0;walk(S.objs,n=>{m=Math.max(m,n.id);});seq=m+1;dibCama();commit();pintar();vista("iso"); }
function idb(op,val){return new Promise((ok,ko)=>{const r=indexedDB.open("e3d-editor",1);r.onupgradeneeded=()=>r.result.createObjectStore("p");r.onerror=()=>ko(r.error);r.onsuccess=()=>{const t=r.result.transaction("p",op==="get"?"readonly":"readwrite"),s=t.objectStore("p"),q=op==="get"?s.get("ult"):s.put(val,"ult");t.oncomplete=()=>{r.result.close();ok(q.result);};t.onerror=()=>ko(t.error);};});}
const b64=a=>{const u=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);let s="";for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s);};
const ub=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;
function bajar(data,name,type){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([data],{type}));a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2e4);}
const nombre=()=>($('[data-c="nom"]').value.trim()||"pieza").replace(/[\\/:*?"<>|]+/g,"-").slice(0,60);
// comprueba la forma de un proyecto ajeno antes de usarlo
function valida(L,pr=0){ if(!Array.isArray(L)||pr>20||L.length>500)throw 0;return L.map(n=>{const t3=a=>{if(!Array.isArray(a)||a.length!==3||a.some(x=>!isFinite(x)))throw 0;return a.map(Number);};
  const o={id:seq++,name:String(n.name||"Pieza").slice(0,60),color:/^#[0-9a-f]{6}$/i.test(n.color)?n.color:PAL[0],pos:t3(n.pos),rot:t3(n.rot)};
  if(n.kids){if(!["unir","restar","cortar"].includes(n.op)||!n.kids.length)throw 0;o.op=n.op;o.hol=Math.max(0,+n.hol||0);o.kids=valida(n.kids,pr+1);return o;}
  if(n.type==="stl"){o.type="stl";o.mid=String(n.mid);o.p={s:Math.min(1e4,Math.max(1,+n.p.s||100))};return o;}
  if(!SH[n.type])throw 0;o.type=n.type;o.p=defP(n.type);SH[n.type].f.forEach(f=>{const v=n.p[f.k];if(v===undefined)return;if(f.chk)o.p[f.k]=!!v;else if(f.sel){if(f.sel.some(x=>x[0]===v))o.p[f.k]=v;}else if(isFinite(v))o.p[f.k]=Math.min(f.max,Math.max(f.min,+v));});return o;}); }
async function abrirArch(f){ if(!f)return;st("Abriendo "+f.name+"…");try{ if(f.size>6e7)throw Error("El archivo supera 60 MB.");
   if(/\.stl$/i.test(f.name)){const d=readSTL(await f.arrayBuffer()),mid="m"+Date.now();meshes.set(mid,d);const n={id:seq++,type:"stl",mid,name:f.name.replace(/\.stl$/i,"").slice(0,60),color:PAL[S.objs.length%8],p:{s:100},pos:[0,0,0],rot:[0,0,0]};libre(n);S.objs.push(n);S.sel=[n.id];commit();pintar();vista();st("STL abierto. Se interpreta en milímetros.","ok");}
   else{let d,L;try{d=JSON.parse(await f.text());if(d.app!=="expertos3d-editor")throw 0;const M={};Object.entries(d.meshes||{}).forEach(([k,v])=>M[k]={v:new Float32Array(ub(v.v)),t:new Uint32Array(ub(v.t))});L=valida(d.objs);d={objs:L,cama:[180,220,256,300,350].includes(d.cama)?d.cama:220,meshes:M};}catch(e){throw Error("No es un proyecto de este editor ni un STL.");}cargar(d);st("Proyecto abierto.","ok");}
  }catch(e){S.roto=e.tri&&VISOR?{nombre:f.name.replace(/\.stl$/i,""),tri:e.tri}:null;st((e.message||"No se pudo abrir el archivo.")+(e.tri&&!VISOR?" Repáralo en tu laminador y vuelve a abrirlo.":""),"err",S.roto?'<button type="button" data-a="roto">Repararlo en el visor 3D</button>':"");} }

// ---- paso de piezas con el visor 3D ----
// Las dos páginas comparten un registro de este navegador (IndexedDB «e3d-puente»); nada se envía. Formato: visor-3d-online/docs/PUENTE.md
const HORA=36e5,MAXT=5e5,MAXP=100;
let llega=null;
const pte=(op,k,v)=>new Promise((ok,ko)=>{const r=indexedDB.open("e3d-puente",1);r.onupgradeneeded=()=>r.result.createObjectStore("p");r.onerror=()=>ko(r.error);r.onsuccess=()=>{const t=r.result.transaction("p",op==="get"?"readonly":"readwrite"),s=t.objectStore("p"),q=op==="put"?s.put(v,k):s[op](k);t.oncomplete=()=>{r.result.close();ok(q.result);};t.onerror=t.onabort=()=>{r.result.close();ko(t.error);};};});
const borraPte=async(k,id)=>{try{const e=await pte("get",k);if(e&&e.id===id)await pte("delete",k);}catch(e){}};
// Comprueba lo recibido antes de usarlo
function validaPte(e){ if(e.v!==1||e.unidad!=="mm"||!Array.isArray(e.piezas)||!e.piezas.length)throw Error("La pieza ha llegado dañada. Envíala otra vez desde el visor.");
  let n=0;for(const p of e.piezas){if(!(p.v instanceof Float32Array)||!(p.t instanceof Uint32Array)||!p.t.length||p.t.length%3||p.v.length%3||p.v.some(x=>!isFinite(x))||p.t.some(i=>i*3>=p.v.length))throw Error("La pieza ha llegado dañada. Envíala otra vez desde el visor.");n+=p.t.length/3;}
  if(n>MAXT||e.piezas.length>MAXP)throw Error(`El editor admite hasta ${nf(MAXT)} triángulos y ${MAXP} piezas a la vez.`);return e; }
async function recibe(){ const id=llega;llega=null;history.replaceState(null,"",location.pathname+location.search);
  try{ st("Recibiendo la pieza del visor…");let e=null;try{e=await pte("get","editor");}catch(x){}if(!e||e.id!==id||!(Date.now()-e.creado<HORA)){st("La pieza del visor ya no está disponible. Vuelve al visor y envíala otra vez.","err");return;}
    await new Promise(r=>setTimeout(r,30));validaPte(e);
    const N=[],mal=[],antes=S.objs.length;for(const p of e.piezas){const nom=String(p.nombre||"Pieza").slice(0,60),q=centra(p.v),m={v:q.v,t:p.t};if(!solido(m)){mal.push(nom);continue;}
      const mid="m"+id+"-"+N.length;meshes.set(mid,m);N.push({id:seq++,type:"stl",mid,name:nom,color:/^#[0-9a-f]{6}$/i.test(p.color)?p.color.toUpperCase():PAL[0],p:{s:100},pos:q.c,rot:[0,0,0]});}
    if(!N.length)throw Error("El editor solo trabaja con sólidos cerrados. Repara la pieza en el visor y envíala otra vez.");
    // el conjunto se mueve entero: las piezas conservan su posición relativa
    const b=N.map(bb).reduce((a,x)=>({min:a.min.map((y,i)=>Math.min(y,x.min[i])),max:a.max.map((y,i)=>Math.max(y,x.max[i]))})),c=sitio(b,S.objs),d=[+c[0].toFixed(2),+c[1].toFixed(2),-b.min[2]];
    N.forEach(n=>n.pos=n.pos.map((x,i)=>+(x+d[i]).toFixed(4)));S.objs.push(...N);S.sel=N.map(n=>n.id);const nom=$('[data-c="nom"]');if(!antes&&nom.value==="pieza"&&e.nombre)nom.value=String(e.nombre).slice(0,60);
    commit();pintar();vista(antes?null:"iso");if(movil())tab("lst");borraPte("editor",id);
    st((N.length===1?"Pieza recibida del visor":N.length+" piezas recibidas del visor")+", en milímetros."+(antes?" Se ha añadido a tu proyecto.":"")+(mal.length?` No se ha podido usar «${mal[0]}»${mal.length>1?" ni "+(mal.length-1)+" más":""}: no es un sólido cerrado.`:""),mal.length?"err":"ok");
  }catch(x){st(x.message||"No se pudo recibir la pieza.","err");} }
async function alVisor(roto){ try{ let P,av="";
    if(roto){const t=new Uint32Array(roto.tri.length/3);for(let i=0;i<t.length;i++)t[i]=i;P=[{nombre:roto.nombre,color:"#9DB2CE",v:Float32Array.from(roto.tri),t}];}
    else{const x=salen();if(!x.L.length){st("Añade primero una figura.","err");return;}av=x.av;P=x.L.map(o=>{const m=world(o),r=raw(m);m.delete();return{nombre:o.name,color:o.color,v:r.v,t:r.t};}).filter(p=>p.t.length);if(!P.length)throw Error("La pieza está vacía.");}
    const e={v:1,id:Date.now().toString(36)+Math.random().toString(36).slice(2,8),de:"editor",nombre:roto?roto.nombre:nombre(),unidad:"mm",creado:Date.now(),piezas:P,panel:roto?"revisar":"imprimir"},u=location.origin+VISOR+"#desde=editor&n="+e.id;
    try{await pte("put","visor",e);}catch(x){throw Error("Este navegador no deja guardar datos de la página. Descarga el STL y ábrelo en el visor.");}
    setTimeout(()=>borraPte("visor",e.id),6e5);window.name=window.name||"e3d-editor";const w=window.open(u,"_blank");
    if(w)st("Enviado al visor, en una pestaña nueva. Tu proyecto sigue aquí."+av,av?"err":"ok");else st("El navegador ha bloqueado la pestaña nueva."+av,"err",`<a href="${esc(u)}" target="_blank">Abrir el visor 3D</a>`);
  }catch(x){st(x.message||"No se pudo enviar la pieza.","err");} }
// Lo mira al cargar la página y cuando el visor reutiliza esta misma pestaña
function mira(){ const q=new URLSearchParams(location.hash.slice(1));if(q.get("desde")!=="visor"||!q.get("n"))return;llega=q.get("n");(root.classList.contains("is-full")?$(".e3ded-bar"):root).scrollIntoView();if(ready)recibe();else abrir(); }

// ---- acciones ----
function libre(n){ const b=safe(()=>bb(n));if(!b)return;const c=sitio(b,S.objs.filter(o=>o!==n));n.pos[0]=+(n.pos[0]+c[0]).toFixed(2);n.pos[1]=+(n.pos[1]+c[1]).toFixed(2); }
// Cuánto hay que mover una caja para dejarla en la cama sin tocar las demás piezas
function sitio(b,otras){ const w=b.max[0]-b.min[0],d=b.max[1]-b.min[1],cx=(b.min[0]+b.max[0])/2,cy=(b.min[1]+b.max[1])/2,O=otras.map(o=>safe(()=>bb(o))).filter(Boolean),H=S.cama/2;
  const libreEn=(x,y)=>!O.some(q=>q.max[0]>x-w/2-4&&q.min[0]<x+w/2+4&&q.max[1]>y-d/2-4&&q.min[1]<y+d/2+4),C=[];
  for(let x=-H;x<=H;x+=5)for(let y=-H;y<=H;y+=5)if(!x&&!y||Math.abs(x)+w/2<=H&&Math.abs(y)+d/2<=H)C.push([x,y]);
  C.sort((p,q)=>Math.hypot(...p)-Math.hypot(...q)||q[0]-p[0]);let c=C.find(p=>libreEn(...p));
  if(!c)c=[Math.ceil(Math.max(...O.map(q=>q.max[0]))+w/2+6),0];return[c[0]-cx,c[1]-cy]; }
function nuevo(t,p){ const n={id:seq++,type:t,name:SH[t].n,color:PAL[S.objs.length%PAL.length],p:Object.assign(defP(t),p||{}),pos:[0,0,0],rot:[0,0,0]};return n; }
function add(t){ const n=nuevo(t),b=tops()[0];const x=SH[t].her&&b&&safe(()=>bb(b));
  if(x){const L=x.max[2]-x.min[2];if(t==="paso")n.p.L=+Math.max(L,1).toFixed(2);else n.p.L=+Math.max(Math.min(n.p.L,L),1).toFixed(2);n.pos=[+((x.min[0]+x.max[0])/2).toFixed(2),+((x.min[1]+x.max[1])/2).toFixed(2),+(x.max[2]-n.p.L).toFixed(3)];S.objs.push(n);S.sel=[b.id,n.id];commit();pintar();st("Colocado sobre «"+b.name+"». Muévelo si hace falta y pulsa «Restar».","ok");}
  else{safe(()=>libre(n));S.objs.push(n);S.sel=[n.id];commit();pintar();const f=safe(()=>bb(n));if(f&&(S.objs.length===1||S.objs.length<4||Math.max(Math.abs(f.min[0]),f.max[0],Math.abs(f.min[1]),f.max[1])>S.cama*.3)){const s=S.sel;S.sel=[];vista(null);S.sel=s;}st("");} if(movil())tab("obj"); }
function unir(op){ const L=tops();if(L.length<2)return;const bi=+($('[data-c="base"]')||{}).value,base=L.find(o=>o.id===bi)||L[0],K=[base,...L.filter(o=>o!==base)],b=safe(()=>bb(base));if(!b)return;
  const c=[+((b.min[0]+b.max[0])/2).toFixed(3),+((b.min[1]+b.max[1])/2).toFixed(3),+b.min[2].toFixed(3)];
  const g={id:seq++,op,hol:0,name:op==="restar"?base.name.replace(/ con resta$/,"")+" con resta":op==="unir"?"Unión":"Intersección",color:base.color,pos:c,rot:[0,0,0],kids:K.map(o=>({...o,pos:o.pos.map((x,i)=>+(x-c[i]).toFixed(4))}))};
  if(op==="restar"){const h=pn(($('[data-c="hol0"]')||{}).value);if(h>0)g.hol=h;}
  const v=safe(()=>{const m=ev(g);if(m.isEmpty())throw Error(op==="cortar"?"Las piezas no se tocan: no hay nada en común.":"No queda material: la segunda pieza cubre a la primera.");return op==="restar"&&Math.abs(m.volume()-ev(base).volume())<1e-6?1:2;});if(!v)return;
  const i=S.objs.indexOf(base);S.objs=S.objs.filter(o=>!K.includes(o));S.objs.splice(Math.min(i,S.objs.length),0,g);S.sel=[g.id];commit();pintar();st(v===1?"Ojo: las piezas no se tocaban, así que no se ha restado nada.":op==="restar"?"Restado. La pieza retirada sigue en la lista y puedes cambiar sus medidas.":"Hecho. Puedes separarlas cuando quieras.",v===1?"err":"ok"); }
function separar(n){ const M=new T3.Matrix4(),o=new T3.Object3D();coloca(o,n);o.updateMatrix();M.copy(o.matrix);
  const K=n.kids.map(k=>{const q=new T3.Object3D();coloca(q,k);q.updateMatrix();const m=M.clone().multiply(q.matrix),p=new T3.Vector3(),r=new T3.Quaternion(),s=new T3.Vector3();m.decompose(p,r,s);const e=new T3.Euler().setFromQuaternion(r,"ZYX");return{...k,pos:p.toArray().map(x=>+x.toFixed(4)),rot:[e.x,e.y,e.z].map(x=>+(x*180/Math.PI).toFixed(4))};});
  const i=S.objs.indexOf(n);S.objs.splice(i,1,...K);S.sel=K.map(k=>k.id);commit();pintar(); }
function borrar(){ if(!S.sel.length)return;const f=find(S.sel[0]);if(f&&f.par){if(f.par.kids.length<=2||f.par.kids[0]===f.n&&f.par.op==="restar"){st("Para quitar esta pieza, usa antes «Separar» en el grupo.","err");return;}f.par.kids=f.par.kids.filter(k=>k!==f.n);S.sel=[f.par.id];}else{const t=tops();S.objs=S.objs.filter(o=>!t.includes(o));S.sel=[];}commit();pintar(); }
function duplicar(){const L=tops();if(!L.length)return;const b=caja3(L),dx=Math.ceil(b.max.x-b.min.x+5),N=L.map(o=>{const c=reid(clone(o));c.pos[0]+=dx;return c;});S.objs.push(...N);S.sel=N.map(o=>o.id);commit();pintar();}
// Piezas que no tocan la cama: primero las seleccionadas; si ya están apoyadas, todas las demás (los agujeros sin restar se respetan)
const alto=o=>{const b=safe(()=>bb(o));return b&&Math.abs(b.min[2])>.01?b.min[2]:0;};
const sueltas=()=>{const T=tops().filter(alto);return T.length?T:S.objs.filter(o=>!(SH[o.type]&&SH[o.type].her)&&alto(o));};
function aCama(){ const M=sueltas(),n=M.length;if(!n)return;M.forEach(o=>o.pos[2]=+(o.pos[2]-alto(o)).toFixed(4));commit();pintar();
  st(n===1?`Listo: «${M[0].name}» ya toca la cama.`:`Listo: ${n} piezas ya tocan la cama.`,"ok"); }
function alinear(eje,q){const L=tops();if(L.length<2)return;const a=safe(()=>bb(L[0]));if(!a)return;L.slice(1).forEach(o=>{const b=safe(()=>bb(o));if(!b)return;const mv=(i,d)=>o.pos[i]=+(o.pos[i]+d).toFixed(4);
   if(eje==="enc"){mv(0,(a.min[0]+a.max[0]-b.min[0]-b.max[0])/2);mv(1,(a.min[1]+a.max[1]-b.min[1]-b.max[1])/2);mv(2,a.max[2]-b.min[2]);return;}
   const i=+eje;mv(i,q==="0"?a.min[i]-b.min[i]:q==="2"?a.max[i]-b.max[i]:(a.min[i]+a.max[i]-b.min[i]-b.max[i])/2);});commit();pintar();}
function repetir(){const L=tops();if(!L.length)return;const v=k=>pn($(`[data-r="${k}"]`).value),nx=Math.round(v("nx"))||1,ny=Math.round(v("ny"))||1,sx=v("sx")||0,sy=v("sy")||0;if(nx<1||ny<1||nx*ny*L.length>200){st("Como máximo, 200 copias en total.","err");return;}
  const N=[];for(let i=0;i<nx;i++)for(let j=0;j<ny;j++)if(i||j)L.forEach(o=>{const c=reid(clone(o));c.pos[0]=+(c.pos[0]+i*sx).toFixed(3);c.pos[1]=+(c.pos[1]+j*sy).toFixed(3);N.push(c);});S.objs.push(...N);S.sel=[...L,...N].map(o=>o.id);commit();pintar();st(N.length+" copias añadidas.","ok");}
// Piezas que se exportan: las elegidas o todas, sin los agujeros que aún no se han restado
function salen(){ const act=document.activeElement;if(act&&act.tagName==="INPUT"&&root.contains(act))act.blur(); /* en el móvil el campo puede seguir abierto: se aplica antes de exportar */
  const L=$('[data-c="solo"]').checked&&tops().length?tops():S.objs,her=o=>o.type&&SH[o.type]&&SH[o.type].her,M=L.filter(o=>!her(o));return{L:M.length?M:[...L],av:M.length&&M.length<L.length?" Los agujeros sin restar no se han incluido.":""}; }
async function exportar(k){ const{L,av}=salen();if(!L.length){st("Añade primero una figura.","err");return;}const bt=$$('[data-x]');bt.forEach(b=>b.disabled=true);st("Preparando el archivo…");await new Promise(r=>setTimeout(r,30));
  try{ if(k==="stl"){const m=scope(()=>{const u=MF.union(L.map(o=>place(ev(o),o)));if(u.isEmpty())throw Error("La pieza está vacía.");return u;});const r=raw(m);m.delete();const d=stl([r]);bajar(d,nombre()+".stl","model/stl");st(`Listo: ${nombre()}.stl, ${(r.t.length/3).toLocaleString("es-ES")} triángulos, medidas en mm.${av}`,av?"err":"ok");}
   else if(k==="3mf"){const P=L.map(o=>{const m=world(o),r=raw(m);m.delete();return{...r,name:o.name,color:o.color};}).filter(p=>p.t.length);if(!P.length)throw Error("La pieza está vacía.");bajar(await mf3(P),nombre()+".3mf","model/3mf");st(`Listo: ${nombre()}.3mf con ${P.length} ${P.length===1?"objeto":"objetos"}.${av}`,av?"err":"ok");}
   else{const d=datos();Object.keys(d.meshes).forEach(q=>d.meshes[q]={v:b64(d.meshes[q].v),t:b64(d.meshes[q].t)});bajar(JSON.stringify(d),nombre()+".e3d.json","application/json");st("Proyecto guardado. Ábrelo aquí con «Abrir».","ok");}
  }catch(e){st(e.message||"No se pudo crear el archivo.","err");} bt.forEach(b=>b.disabled=false); }
const EJ={
 tornillo(){const a=nuevo("tornillo"),b=nuevo("tuerca");a.pos=[-14,0,0];b.pos=[14,0,0];b.color=PAL[1];return[a,b];},
 caja(){const a=nuevo("hueca",{pos:true});a.pos=[0,-25,0];return[a];},
 soporte(){const a=nuevo("caja",{w:60,d:25,h:4,r:4}),b=nuevo("caja",{w:4,d:25,h:35});b.pos=[-28,0,0];b.color=a.color;const u={id:seq++,op:"unir",hol:0,name:"Escuadra",color:a.color,pos:[0,0,0],rot:[0,0,0],kids:[a,b]};
   const h1=nuevo("paso",{m:"4",L:4});SH.paso.set(h1.p);h1.pos=[18,0,0];const h2=nuevo("paso",{m:"4",L:4});SH.paso.set(h2.p);h2.rot=[0,90,0];h2.pos=[-30,0,22];
   return[{id:seq++,op:"restar",hol:0,name:"Soporte en L",color:a.color,pos:[0,0,0],rot:[0,0,0],kids:[u,h1,h2]}];}};
function ejemplo(k){S.objs=EJ[k]();S.sel=[];commit();pintar();vista("iso");st("Ejemplo cargado. Toca una pieza para cambiar sus medidas.","ok");}

// ---- panel ----
function tab(t){S.tab=t;$$("[data-t]").forEach(b=>b.setAttribute("aria-selected",b.dataset.t===t));$(".e3ded-app").dataset.tab=t;}
const inp=(at,v,l,u="mm")=>`<label class="e3ded-f"><span>${l}</span><span class="e3ded-i"><input type="text" inputmode="decimal" autocomplete="off" ${at} value="${nf(v,3)}"><i>${u}</i></span></label>`;
let medTxt="";
function medidas(){ const f=S.sel.map(find).filter(Boolean),e=$(".e3ded-med");let t="";const L=f.map(x=>x.n);if(L.length){ const r=safe(()=>{if(f[0].par){const b=ev(L[0]).boundingBox();return{s:[0,1,2].map(i=>b.max[i]-b.min[i]),v:ev(L[0]).volume()};}const b=caja3(L);return{s:[b.max.x-b.min.x,b.max.y-b.min.y,b.max.z-b.min.z],v:L.reduce((a,n)=>a+ev(n).volume(),0),z:b.min.z};});
   if(r){t=r.s.map(x=>nf(x)).join(" × ")+" mm · "+nf(r.v/1000)+" cm³";if(r.z!==undefined&&Math.abs(r.z)>.01)t+=r.z>0?` · a ${nf(r.z)} mm de la cama`:` · ${nf(-r.z)} mm bajo la cama`;if(r.s[0]>S.cama||r.s[1]>S.cama)t+=" · no cabe en la cama";}}
  e.textContent=t;e.hidden=!t; }
function lista(L,niv=0,par=null){return L.map((n,i)=>{const on=S.sel.includes(n.id),er=nodes.get(n.id)&&nodes.get(n.id).err;return `<div class="e3ded-li${on?" is-on":""}" style="--n:${niv}">${niv?`<b>${par.op==="restar"&&i?"−":par.op==="cortar"&&i?"∩":i?"+":"·"}</b>`:`<input type="checkbox" data-ck="${n.id}" ${on?"checked":""} aria-label="Seleccionar ${esc(n.name)}">`}<button type="button" data-s="${n.id}"><i style="background:${n.color}"></i>${esc(n.name)}${er?" ⚠":""}</button></div>`+(n.kids?lista(n.kids,niv+1,n):"");}).join("");}
function panel(){ const ac=document.activeElement,fk=ac&&root.contains(ac)&&ac.dataset?[...ac.attributes].filter(a=>/^data-(p|v|c|r|k)$/.test(a.name)).map(a=>`[${a.name}="${a.value}"]`)[0]:null,ss=fk&&ac.selectionStart;
  $(".e3ded-empty").hidden=S.objs.length>0||!!S.elige;$(".e3ded-lst").innerHTML=S.objs.length?lista(S.objs):'<p class="e3ded-p">Todavía no hay piezas.</p>';
  const f=S.sel.map(find).filter(Boolean),T=tops();let h="";
  if(!f.length) h='<p class="e3ded-p">Toca una pieza para cambiar sus medidas. Con Mayús, o con las casillas de «Piezas», eliges varias para unirlas o restarlas.</p>';
  if(T.length>1){ h+=`<div class="e3ded-c"><h4>Combinar ${T.length} piezas</h4><label class="e3ded-f"><span>Pieza principal</span><select data-c="base">${T.map(o=>`<option value="${o.id}">${esc(o.name)}</option>`).join("")}</select></label>
    <p class="e3ded-p">«Restar» quita las demás piezas de la principal.</p>${inp('data-c="hol0"',0,"Holgura por lado al restar")}
    <div class="e3ded-bs"><button type="button" class="is-p" data-o="restar">Restar</button><button type="button" data-o="unir">Unir</button><button type="button" data-o="cortar">Intersecar</button></div></div>
    <div class="e3ded-c"><h4>Alinear con «${esc(T[0].name)}»</h4><div class="e3ded-al">${[["0","X","Izq.","Centro","Der."],["1","Y","Delante","Centro","Detrás"],["2","Z","Abajo","Centro","Arriba"]].map(r=>`<b>${r[1]}</b>${[2,3,4].map(i=>`<button type="button" data-al="${r[0]}" data-q="${i-2}">${r[i]}</button>`).join("")}`).join("")}</div><div class="e3ded-bs"><button type="button" data-al="enc">Poner encima</button></div></div>`; }
  else if(f.length===1){ const {n,par}=f[0];
    h+=`<div class="e3ded-c"><label class="e3ded-f is-w"><span>Nombre</span><input type="text" data-k="name" maxlength="60" value="${esc(n.name)}"></label>`;
    if(n.kids){h+=n.op==="restar"?inp('data-k="hol"',n.hol||0,"Holgura por lado"):"";if(n.op==="restar")h+='<p class="e3ded-p">La holgura agranda el hueco por todos lados. No se aplica a los STL abiertos.</p>';h+='<p class="e3ded-p">Toca una pieza interior en «Piezas» para cambiar sus medidas.</p>';if(!par)h+='<div class="e3ded-bs"><button type="button" data-a="sep">Separar</button></div>';}
    else if(n.type==="stl")h+=inp('data-p="s"',n.p.s,"Escala","%");
    else{const D=SH[n.type];h+=D.f.filter(x=>!x.si||x.si(n.p)).map(x=>x.sel?`<label class="e3ded-f"><span>${x.l}</span><select data-p="${x.k}">${x.sel.map(o=>`<option value="${o[0]}"${o[0]===n.p[x.k]?" selected":""}>${o[1]}</option>`).join("")}</select></label>`:x.chk?`<label class="e3ded-ch"><input type="checkbox" data-p="${x.k}" ${n.p[x.k]?"checked":""}>${x.l}</label>`:inp(`data-p="${x.k}"`,n.p[x.k],x.l,x.int?"":"mm")).join("");
      if(D.nota)h+=`<p class="e3ded-p">${D.nota}</p>`;if(n.p.P&&n.p.P<1)h+='<p class="e3ded-p is-o">Paso de menos de 1 mm: rosca muy fina para una boquilla de 0,4 mm. Imprime antes una prueba.</p>';
      if(n.p.c!==undefined&&n.p.P)h+='<p class="e3ded-p">Con tornillo y tuerca impresos, se suman las dos holguras. Es un punto de partida: <a href="/guias/tolerancias-holguras-impresion-3d" target="_blank" rel="noopener">cómo elegirla</a>.</p>';}
    h+="</div>";
    h+=`<div class="e3ded-c"><h4>Posición y giro</h4><div class="e3ded-3">${["X","Y","Z"].map((a,i)=>inp(`data-v="pos${i}"`,n.pos[i],`<em class="x${i}">${a}</em>`)).join("")}${["X","Y","Z"].map((a,i)=>inp(`data-v="rot${i}"`,n.rot[i],`<em class="x${i}">Giro ${a}</em>`,"°")).join("")}</div></div>`;
    if(!par)h+=`<div class="e3ded-c"><h4>Color</h4><div class="e3ded-col">${PAL.map(c=>`<button type="button" data-col="${c}" aria-label="Color ${c}" aria-pressed="${c===n.color}" style="background:${c}"></button>`).join("")}</div></div>`; }
  const bx=T.length&&safe(()=>caja3(T)),sp=i=>bx&&!bx.isEmpty()?Math.ceil(bx.max.getComponent(i)-bx.min.getComponent(i)+5):20;
  if(T.length) h+=`<details class="e3ded-c"${root.dataset.rep?" open":""}><summary>Repetir en filas</summary><div class="e3ded-2">${inp('data-r="nx"',2,"Columnas (X)","")}${inp('data-r="sx"',sp(0),"Separación X")}${inp('data-r="ny"',1,"Filas (Y)","")}${inp('data-r="sy"',sp(1),"Separación Y")}</div><p class="e3ded-p">La separación se mide entre centros.</p><div class="e3ded-bs"><button type="button" data-a="rep">Crear copias</button></div></details>`;
  $(".e3ded-pr").innerHTML=h;$$('[data-a="dup"],[data-a="del"]').forEach(b=>b.disabled=!S.sel.length);$('[data-m="rotate"]').disabled=T.length!==1;{const c=$('[data-a="cama"]'),v=!sueltas().length;c.disabled=v;c.title=v?S.objs.length?"Todas las piezas ya tocan la cama":"Todavía no hay piezas":"Baja hasta la cama las piezas que están en el aire";}$$("[data-m]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.m===S.modo));
  if(fk){const q=$(fk);if(q){q.focus({preventScroll:true});try{q.setSelectionRange(ss,ss);}catch(e){}}} medidas(); }
function aplica(t){ const f=S.sel.length===1&&find(S.sel[0]);if(!f)return;const n=f.n,d=t.dataset;st("");
  if(d.k==="name"){n.name=t.value.trim()||"Pieza";}
  else if(d.k==="hol"){const x=pn(t.value);if(isNaN(x)||x<0||x>5){st("La holgura debe estar entre 0 y 5 mm.","err");return panel();}n.hol=x;}
  else if(d.v){const x=pn(t.value),i=+d.v[3];if(isNaN(x)||Math.abs(x)>5e3){st("Escribe un número válido.","err");return panel();}n[d.v.slice(0,3)][i]=x;}
  else if(d.p){ if(n.type==="stl"){const x=pn(t.value);if(!(x>=1&&x<=1e4)){st("La escala debe estar entre 1 y 10.000 %.","err");return panel();}n.p.s=x;}
   else{const F0=SH[n.type].f.find(x=>x.k===d.p);if(F0.chk)n.p[d.p]=t.checked;else if(F0.sel){n.p[d.p]=t.value;if(d.p==="m"&&SH[n.type].set)SH[n.type].set(n.p);}
    else{let x=pn(t.value);if(isNaN(x)||x<F0.min||x>F0.max){st(`«${F0.l}» debe estar entre ${nf(F0.min)} y ${nf(F0.max)}.`,"err");return panel();}if(F0.int)x=Math.round(x);const a=n.p[d.p];n.p[d.p]=x;if(n.p.m&&(d.p==="d"||d.p==="P")&&a!==x)n.p.m="0";
     try{ev(n);}catch(e){n.p[d.p]=a;st(e.message,"err");return panel();}}}}
  commit();pintar(); }

// Cierra la ventana inicial y lleva a la lista de figuras
function elegir(){ S.elige=true;$(".e3ded-empty").hidden=true;tab("fig");st("Toca una figura para colocarla en la mesa.");
  const f=$(".e3ded-fig"),q=matchMedia("(prefers-reduced-motion:reduce)").matches;
  if(getComputedStyle($(".e3ded-tabs")).display!=="none"){const p=root.classList.contains("is-full");(p?root:window).scrollBy({top:$(".e3ded-bar").getBoundingClientRect().bottom-(p?0:63),behavior:q?"auto":"smooth"});}
  else $(".e3ded-izq").scrollTop=0;
  f.querySelector("button").focus({preventScroll:true});f.classList.remove("is-av");void f.offsetWidth;f.classList.add("is-av"); }

// ---- eventos ----
function eventos(){ $(".e3ded-open").addEventListener("click",abrir);
  $(".e3ded-fig").innerHTML=GR.map(([t,L])=>`<h4>${t}</h4><div class="e3ded-g">${L.map(k=>`<button type="button" data-f="${k}">${ic(IC[k])}<span>${SH[k].n}</span></button>`).join("")}</div>`).join("");
  root.addEventListener("click",e=>{const b=e.target.closest("button");if(!b||!ready||b.disabled)return;const d=b.dataset;
   if(d.f)add(d.f);else if(d.s)sel(+d.s,e.shiftKey||e.ctrlKey||e.metaKey);else if(d.o)unir(d.o);else if(d.al)alinear(d.al,d.q);else if(d.x)exportar(d.x);else if(d.t)tab(d.t);else if(d.w)vista(d.w);else if(d.e)ejemplo(d.e);else if(d.m){S.modo=d.m;pintar();}
   else if(d.col){const L=tops();L.forEach(o=>o.color=d.col);commit();pintar();}
   else if(d.a)({undo:()=>ir(-1),redo:()=>ir(1),dup:duplicar,del:borrar,cama:aCama,sep:()=>separar(tops()[0]),rep:repetir,open:()=>$(".e3ded-file").click(),full:pleno,visor:()=>alVisor(),roto:()=>S.roto&&alVisor(S.roto),recarga:async()=>{try{const d=await idb("get");if(!d)return;ajeno=false;$(".e3ded-aj").hidden=true;cargar(d);st("Aquí tienes lo último que guardaste en la otra pestaña.","ok");}catch(e){st("No se pudo leer el proyecto guardado.","err");}},
     elegir,nuevo:()=>{S.elige=false;S.objs=[];S.sel=[];commit();pintar();st("Mesa vacía. Con «Deshacer» recuperas lo anterior.","ok");}}[d.a]||(()=>{}))(); });
  root.addEventListener("change",e=>{const t=e.target,d=t.dataset;if(!ready)return;if(d.ck){sel(+d.ck,true);}else if(d.c==="cama"){S.cama=+t.value;dibCama();medidas();}else if(d.c==="paso"){S.paso=+t.value;pivote();}else if(t.classList.contains("e3ded-file")){abrirArch(t.files[0]);t.value="";}else if(d.p||d.v||d.k)aplica(t);});
  root.addEventListener("toggle",e=>{if(e.target.tagName==="DETAILS"&&e.target.closest(".e3ded-pr"))root.dataset.rep=e.target.open?"1":"";},true);
  root.addEventListener("keydown",e=>{if(!ready)return;const t=e.target,en=/INPUT|SELECT|TEXTAREA/.test(t.tagName)&&t.type!=="checkbox";
   if(en){if(e.key==="Enter"&&t.tagName==="INPUT"){e.preventDefault();t.dispatchEvent(new Event("change",{bubbles:true}));}
    if((e.key==="ArrowUp"||e.key==="ArrowDown")&&t.inputMode==="decimal"){const x=pn(t.value);if(!isNaN(x)){e.preventDefault();t.value=nf(x+(e.key==="ArrowUp"?1:-1)*(e.shiftKey?10:e.altKey?.1:1),3);if(!t.dataset.r&&!t.dataset.c)t.dispatchEvent(new Event("change",{bubbles:true}));}}return;} tecla(e);});
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&root.classList.contains("is-full")){pleno();return;}if(ready&&active&&!root.contains(e.target)&&!/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))tecla(e);});
  const v=$(".e3ded-view");v.addEventListener("dragover",e=>e.preventDefault());v.addEventListener("drop",e=>{e.preventDefault();if(ready)abrirArch(e.dataTransfer.files[0]);}); }
function tecla(e){const c=e.ctrlKey||e.metaKey,k=e.key.toLowerCase();let ok=true;
  if(c&&k==="z")ir(e.shiftKey?1:-1);else if(c&&k==="y")ir(1);else if(c&&k==="d")duplicar();else if(k==="delete"||k==="backspace")borrar();
  else if(/^arrow/.test(k)&&tops().length&&!c){const s=S.paso*(e.shiftKey?10:1),i=k==="arrowleft"||k==="arrowright"?0:1,d=k==="arrowright"||k==="arrowup"?1:-1;tops().forEach(o=>o.pos[i]=+(o.pos[i]+d*s).toFixed(3));commit();pintar();}
  else ok=false;if(ok)e.preventDefault();}
function pleno(){const f=root.classList.toggle("is-full");document.documentElement.style.overflow=f?"hidden":"";$('[data-a="full"]').textContent=f?"Salir":"Pantalla completa";if(f){root._p=document.createComment("e3d");root.before(root._p);document.body.appendChild(root);}else if(root._p){root._p.replaceWith(root);}talla();}
eventos();tab("fig");$('[data-a="visor"]').hidden=!VISOR;if(VISOR){mira();addEventListener("hashchange",mira);}
