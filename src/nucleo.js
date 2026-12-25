// ===== Núcleo: figuras, operaciones y archivos (sin interfaz) =====
// Medidas ISO: paso, entrecaras y alto de tuerca (ISO 4032), alto cabeza hex (ISO 4017),
// Ø cabeza y hexágono Allen (ISO 4762), agujero de paso medio (ISO 273), Ø avellanado
const ISO={3:[.5,5.5,2.4,2,5.5,2.5,3.4,6.7],4:[.7,7,3.2,2.8,7,3,4.5,9],5:[.8,8,4.7,3.5,8.5,4,5.5,11.2],6:[1,10,5.2,4,10,5,6.6,13.4],8:[1.25,13,6.8,5.3,13,6,9,17.9],10:[1.5,16,8.4,6.4,16,8,11,22.4],12:[1.75,18,10.8,7.5,18,10,13.5,26.9],14:[2,21,12.8,8.8,21,12,15.5,30.8],16:[2,24,14.8,10,24,14,17.5,33.6],18:[2.5,27,15.8,11.5,27,14,20,36.5],20:[2.5,30,18,12.5,30,17,22,40.3],22:[2.5,34,19.4,14,33,17,24,44],24:[3,36,21.5,15,36,19,26,48]};
const MS=[...Object.keys(ISO).map(k=>[k,"M"+k]),["0","Personalizada"]];
const SEG=96, S3=Math.sqrt(3);
let W,MF,CS; const stack=[];
function reg(x){ if(stack.length&&x&&x.delete) stack[stack.length-1].push(x); return x; }
// Borra los sólidos intermedios de la memoria WASM y devuelve solo el resultado
function scope(fn){ const l=[]; stack.push(l); let r; try{ r=fn(); }finally{ stack.pop(); for(const x of new Set(l)) if(x!==r){ try{x.delete();}catch(e){} } } return r; }
function initKernel(w){
  W=w; MF=w.Manifold; CS=w.CrossSection;
  const wrap=(o,names)=>names.forEach(n=>{ const f=o[n]; if(typeof f==="function") o[n]=function(...a){ return reg(f.apply(this,a)); }; });
  wrap(MF,["cube","cylinder","sphere","extrude","revolve","union","difference","intersection","hull"]);
  wrap(MF.prototype,["translate","rotate","transform","scale","mirror","add","subtract","intersect","calculateNormals","hull"]);
  wrap(CS,["circle","square","union","hull"]);
  wrap(CS.prototype,["offset","extrude","revolve","translate","rotate","scale","add","subtract","intersect","hull"]);
  // Los sólidos y secciones heredan sus métodos de la clase interna de embind, no de MF.prototype / CS.prototype:
  // sin esto translate, rotate, add… no se apuntan en scope() y la memoria WASM se agota tras ~100 cálculos
  const m0=MF.cube([1,1,1]),c0=CS.square([1,1]),pm=Object.getPrototypeOf(m0),pc=Object.getPrototypeOf(c0);
  if(pm!==MF.prototype) wrap(pm,["translate","rotate","transform","scale","mirror","add","subtract","intersect","calculateNormals","hull"]);
  if(pc!==CS.prototype) wrap(pc,["offset","extrude","revolve","translate","rotate","scale","add","subtract","intersect","hull"]);
  m0.delete(); c0.delete();
}
const poly=p=>reg(new CS([p],"NonZero"));
const cyl=(r1,r2,h,z=0,n=SEG)=>MF.cylinder(h,Math.max(r1,1e-4),Math.max(r2,0),n).translate([0,0,z]);
const rev=p=>poly(p).revolve(SEG);
const ngon=(n,r,a0=0)=>poly(Array.from({length:n},(_,i)=>{const a=a0+i/n*2*Math.PI;return[r*Math.cos(a),r*Math.sin(a)];}));
const rrect=(w,d,r)=>{ w=Math.max(w,.02);d=Math.max(d,.02); r=Math.min(Math.max(r,0),Math.min(w,d)/2-.005);
  if(r<.01) return poly([[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]]);
  const p=[],n=SEG/4; [[1,1,0],[-1,1,1],[-1,-1,2],[1,-1,3]].forEach(([sx,sy,q])=>{ for(let i=0;i<=n;i++){const a=(q+i/n)*Math.PI/2; p.push([sx*(w/2-r)+r*Math.cos(a),sy*(d/2-r)+r*Math.sin(a)]);} });
  return poly(p); };
// Extrusión convexa con bisel abajo (b) y arriba (t); sec(q) = sección encogida q mm
function bevel(sec,h,b,t){ b=Math.max(0,b);t=Math.max(0,t); if(b+t>h-.01){const k=(h-.01)/(b+t);b*=k;t*=k;}
  if(!b&&!t) return sec(0).extrude(h);
  const e=1e-3,L=[sec(0).extrude(Math.max(h-b-t,e)).translate([0,0,b])];
  if(b) L.push(sec(b).extrude(e)); if(t) L.push(sec(t).extrude(e).translate([0,0,h-e]));
  return MF.hull(L); }
// Varilla roscada ISO de perfil 60°: s=-1 encoge (tornillo), s=+1 agranda (hueco de tuerca); c = holgura real por lado
function thread(d,P,h,c,s,z0=0){
  const R=d/2,root=R-.625*S3/2*P,x0=P/16,k=S3;
  const rr=Math.max(root+s*c,.1),rc=Math.max(R+s*c,rr+.01),line=x=>R+s*2*c-k*(x-x0),r=x=>Math.max(rr,Math.min(rc,line(x)));
  const u=new Set([0,.5]),bp=[x0+(R+s*2*c-rc)/k,x0+(R+s*2*c-rr)/k].map(x=>x/P).filter(x=>x>1e-4&&x<.4999);
  bp.forEach(x=>u.add(x)); const n=d<8?14:d<=12?18:24; for(let i=1;i<n;i++){const x=i/n/2; if(!bp.some(b=>Math.abs(b-x)<.006)) u.add(x);}
  const half=[...u].sort((a,b)=>a-b),pts=[];
  half.forEach(x=>pts.push([x,r(x*P)])); half.slice(1,-1).reverse().forEach(x=>pts.push([1-x,r(x*P)]));
  const turns=h/P; let div=d<8?32:d<=12?40:48; if(turns*div*pts.length*2>4e5) div=Math.max(20,Math.floor(4e5/(turns*pts.length*2)));
  return poly(pts.map(([x,q])=>[q*Math.cos(x*2*Math.PI),q*Math.sin(x*2*Math.PI)])).extrude(h,Math.max(1,Math.round(turns*div)),360*turns).rotate([0,0,360*z0/P]).translate([0,0,z0]);
}
const minor=(d,P)=>d/2-.625*S3/2*P;
const hexBody=(s,h,b,t)=>{ const rc=s/S3,f=z=>s/2*.96+z*S3, zc=(rc-s/2*.96)/S3; // aristas matadas a 30°
  const p=[[0,0]]; if(b&&zc<h/2) p.push([f(0),0],[rc+.01,zc]); else p.push([rc+1,0]);
  if(t&&zc<h/2) p.push([rc+.01,h-zc],[f(0),h]); else p.push([rc+1,h]); p.push([0,h]);
  return ngon(6,rc).extrude(h).intersect(rev(p)); };
const F=(k,l,v,min,max,o={})=>({k,l,v,min,max,...o});
const mSel={k:"m",l:"Métrica",v:"8",sel:MS};
const HOL="Holgura por lado";
const iso=(p,o)=>{ const r=ISO[p.m]; if(r) Object.entries(o).forEach(([k,f])=>p[k]=typeof f==="number"?r[f]:f(+p.m,r)); };
// Cada figura: n nombre, f campos, b(p,g) constructor (g = agrandado uniforme para restar con holgura)
const SH={
 caja:{n:"Caja",f:[F("w","Ancho (X)",40,.1,1e3),F("d","Fondo (Y)",30,.1,1e3),F("h","Alto (Z)",10,.1,1e3),F("r","Redondeo de esquinas",0,0,500),F("bi","Bisel inferior",0,0,100),F("bs","Bisel superior",0,0,100)],
  b:(p,g)=>bevel(q=>rrect(p.w+2*g-2*q,p.d+2*g-2*q,p.r?Math.max(p.r+g-q,0):0),p.h+2*g,p.bi,p.bs).translate([0,0,-g])},
 cilindro:{n:"Cilindro",f:[F("d","Diámetro",20,.1,1e3),F("h","Alto (Z)",20,.1,1e3),F("bi","Bisel inferior",0,0,100),F("bs","Bisel superior",0,0,100)],
  b:(p,g)=>{const R=p.d/2+g;return bevel(q=>CS.circle(Math.max(R-q,.01),SEG),p.h+2*g,p.bi,p.bs).translate([0,0,-g]);}},
 esfera:{n:"Esfera",f:[F("d","Diámetro",20,.1,1e3)],b:(p,g)=>MF.sphere(p.d/2+g,SEG).translate([0,0,p.d/2])},
 cono:{n:"Cono",f:[F("d1","Diámetro inferior",24,0,1e3),F("d2","Diámetro superior",8,0,1e3),F("h","Alto (Z)",20,.1,1e3)],
  b:(p,g)=>{const t=(p.d1-p.d2)/2/p.h,e=g*Math.sqrt(1+t*t);let a=p.d1/2+(g?e+t*g:0),b=p.d2/2+(g?e-t*g:0);a=Math.max(a,0);b=Math.max(b,0);
   if(a<1e-3&&b<1e-3) throw Error("El cono necesita al menos un diámetro mayor que cero."); return rev([[0,0],...(a>0?[[a,0]]:[]),...(b>0?[[b,p.h+2*g]]:[]),[0,p.h+2*g]]).translate([0,0,-g]);}},
 prisma:{n:"Prisma",f:[F("n","Número de lados",6,3,24,{int:1}),F("s","Entre caras",20,.1,1e3),F("h","Alto (Z)",15,.1,1e3),F("bi","Bisel inferior",0,0,100),F("bs","Bisel superior",0,0,100)],
  b:(p,g)=>bevel(q=>ngon(p.n,Math.max(p.s/2+g-q,.01)/Math.cos(Math.PI/p.n),Math.PI/p.n-Math.PI/2),p.h+2*g,p.bi,p.bs).translate([0,0,-g]),nota:"«Entre caras» es el diámetro del círculo que cabe dentro."},
 tubo:{n:"Tubo",f:[F("de","Diámetro exterior",24,.2,1e3),F("di","Diámetro interior",18,.1,999),F("h","Alto (Z)",20,.1,1e3)],
  b:(p,g)=>{if(p.di>=p.de) throw Error("El diámetro interior debe ser menor que el exterior.");const a=p.di/2-g,o=cyl(p.de/2+g,p.de/2+g,p.h+2*g,-g);return a>.01?o.subtract(cyl(a,a,p.h+2*g+2,-g-1)):o;}},
 cuna:{n:"Cuña",f:[F("w","Ancho (X)",30,.1,1e3),F("d","Fondo (Y)",20,.1,1e3),F("h","Alto (Z)",20,.1,1e3)],
  b:(p,g)=>{let c=poly([[-p.w/2,0],[p.w/2,0],[-p.w/2,p.h]]);if(g>0)c=c.offset(g,"Miter",4);else if(g<0)c=c.offset(g,"Miter",4);return c.extrude(p.d+2*g).rotate([90,0,0]).translate([0,p.d/2+g,0]);}},
 anillo:{n:"Anillo",f:[F("de","Diámetro exterior",30,.2,1e3),F("t","Grosor",5,.1,500)],
  b:(p,g)=>{if(p.t*2>=p.de) throw Error("El grosor debe ser menor que la mitad del diámetro.");return CS.circle(p.t/2+g,48).translate([(p.de-p.t)/2,0]).revolve(SEG).translate([0,0,p.t/2]);}},
 ranura:{n:"Ranura",f:[F("l","Largo total (X)",30,.1,1e3),F("w","Ancho (Y)",8,.1,1e3),F("h","Alto (Z)",10,.1,1e3)],
  b:(p,g)=>{const l=Math.max(p.l,p.w)+2*g,w=p.w+2*g;return rrect(l,w,w/2).extrude(p.h+2*g).translate([0,0,-g]);},nota:"Réstala de otra pieza para hacer un agujero alargado."},
 hueca:{n:"Caja con tapa",f:[F("w","Ancho interior (X)",60,1,1e3),F("d","Fondo interior (Y)",40,1,1e3),F("h","Alto interior (Z)",25,1,1e3),F("t","Pared",2,.4,50),F("s","Suelo y tapa",2,.4,50),F("r","Redondeo exterior",3,0,200),{k:"pos",l:"Postes para tornillos",v:false,chk:1},F("dp","Agujero del poste",2.5,.5,50,{si:p=>p.pos}),{k:"tapa",l:"Añadir tapa al lado",v:true,chk:1},F("c","Holgura de la tapa por lado",.2,0,3,{si:p=>p.tapa})],
  b:(p,g)=>{const W0=p.w+2*p.t,D0=p.d+2*p.t,ri=Math.max(p.r-p.t,0);
   let o=rrect(W0+2*g,D0+2*g,p.r+g).extrude(p.h+p.s+2*g).translate([0,0,-g]).subtract(rrect(p.w-2*g,p.d-2*g,ri).extrude(p.h+g+1).translate([0,0,p.s+g]));
   const pr=p.dp/2+Math.max(1.6,p.t*.8),px=p.w/2-pr+.2,py=p.d/2-pr+.2,L=[];
   if(p.pos){ if(px<pr||py<pr) throw Error("Los postes no caben: aumenta el interior o reduce el agujero.");
    const lip=p.tapa?2.5:0; [[1,1],[1,-1],[-1,1],[-1,-1]].forEach(([a,b])=>{const at=[a*px,b*py,0];
     const hp=Math.max(p.h-lip,1); o=o.add(cyl(pr,pr,hp+.2,p.s-.2).add(rrect(pr,pr,0).extrude(hp+.2).translate([a*pr/2,b*pr/2,p.s-.2])).translate(at)).subtract(cyl(p.dp/2,p.dp/2,hp+1,p.s).translate(at)); L.push(at); }); }
   if(p.tapa){ let l=rrect(W0+2*g,D0+2*g,p.r+g).extrude(p.s+2*g).translate([0,0,-g]);
    const a=p.w-2*p.c,b=p.d-2*p.c,rl=Math.max(ri-p.c,0); l=l.add(rrect(a,b,rl).subtract(rrect(a-2*p.t,b-2*p.t,Math.max(rl-p.t,0))).extrude(2.5+.2).translate([0,0,p.s-.2]));
    if(p.pos) L.forEach(at=>{ l=l.add(cyl(pr,pr,2.5+.2,p.s-.2).translate(at)).subtract(cyl(p.dp/2+.45,p.dp/2+.45,p.s+4,-1).translate(at)); });
    o=o.add(l.translate([0,D0+8,0])); }
   return o;},nota:"La tapa sale plana, con un borde que entra en la caja. El agujero de la tapa es 0,9 mm más ancho que el del poste."},
 tornillo:{n:"Tornillo",f:[mSel,F("d","Diámetro",8,1,200),F("P","Paso",1.25,.2,20),F("L","Largo de la rosca",25,1,500),{k:"cab",l:"Cabeza",v:"hex",sel:[["hex","Hexagonal"],["allen","Cilíndrica Allen"],["no","Sin cabeza (varilla)"]]},F("s","Entrecaras",13,1,300,{si:p=>p.cab==="hex"}),F("k","Alto de la cabeza",5.3,.5,200,{si:p=>p.cab==="hex"}),F("dk","Diámetro de la cabeza",13,1,300,{si:p=>p.cab==="allen"}),F("kk","Alto de la cabeza",8,.5,200,{si:p=>p.cab==="allen"}),F("sk","Hexágono interior",6,.5,200,{si:p=>p.cab==="allen"}),F("c",HOL,.15,0,2)],
  set:p=>iso(p,{d:m=>m,P:0,s:1,k:3,dk:4,kk:m=>m,sk:5}),
  b:(p,g)=>{chkT(p);const c=Math.abs(p.c-g),s=p.c-g>=0?-1:1,k=p.cab==="hex"?p.k:p.cab==="allen"?p.kk:0,h=p.L+k,R=p.d/2+1,ch=Math.min(.625*S3/2*p.P+.2,h/3),r0=Math.max(minor(p.d,p.P)-p.c+g-.1,.1),r1=r0+ch+.15;
   let o=thread(p.d,p.P,h+2*g,c,s,-g).intersect(rev([[0,-g],[k?R+1:r0+g,-g],[k?R+1:r1,k?-g+.01:ch],[r1,h-ch],[r0,h+g],[0,h+g]]));
   // el tramo de rosca con radio r1 se corta al diámetro exterior real
   if(p.cab==="hex") o=o.add(hexBody(p.s+2*g,k+2*g,1,0).translate([0,0,-g]));
   if(p.cab==="allen"){ o=o.add(bevel(q=>CS.circle(p.dk/2+g-q,SEG),k+2*g,Math.min(.6,p.dk*.05),0).translate([0,0,-g])); if(!g) o=o.subtract(ngon(6,(p.sk+.2)/S3).extrude(p.d/2+1).translate([0,0,-1])); }
   return o;},nota:"Rosca real a derechas, perfil de 60°."},
 tuerca:{n:"Tuerca",f:[mSel,F("d","Diámetro",8,1,200),F("P","Paso",1.25,.2,20),{k:"fo",l:"Forma",v:"hex",sel:[["hex","Hexagonal"],["red","Redonda"]]},F("s","Entrecaras o diámetro",13,1,400),F("h","Alto (Z)",6.8,.5,400),F("c",HOL,.15,0,2)],
  set:p=>iso(p,{d:m=>m,P:0,s:1,h:2}),
  b:(p,g)=>{chkT(p);if(p.s/2<p.d/2+p.c+.4) throw Error("La tuerca es demasiado estrecha para ese diámetro.");
   const b=p.fo==="hex"?hexBody(p.s+2*g,p.h+2*g,1,1).translate([0,0,-g]):bevel(q=>CS.circle(p.s/2+g-q,SEG),p.h+2*g,.5,.5).translate([0,0,-g]);
   const c=p.c-g,a=p.d/2+c+.2,i=Math.max(minor(p.d,p.P)+c-.1,.05),ch=Math.min(a-i,p.h/3);
   return b.subtract(thread(p.d,p.P,p.h+2*p.P+2*g,Math.abs(c),c>=0?1:-1,-p.P-g)).subtract(cyl(a+1,i,ch+1,-1-g+.0).translate([0,0,0])).subtract(cyl(i,a+1,ch+1,p.h-ch+g));},nota:"Rosca real a derechas, perfil de 60°."},
 rosca:{n:"Agujero roscado",f:[mSel,F("d","Diámetro",8,1,200),F("P","Paso",1.25,.2,20),F("L","Profundidad",15,1,500),F("c",HOL,.15,0,2)],
  set:p=>iso(p,{d:m=>m,P:0}),her:1,
  b:(p,g)=>{chkT(p);const c=p.c+g,ch=.625*S3/2*p.P+.2,r=p.d/2+c+.2;return thread(p.d,p.P,p.L,Math.abs(c),c>=0?1:-1).add(cyl(Math.max(r-ch,.05),r,ch,p.L-ch));},nota:"Es el molde de la rosca: colócalo en la pieza y usa «Restar». La boca queda arriba."},
 paso:{n:"Agujero para tornillo",f:[mSel,F("d","Diámetro de paso",9,.5,200),F("L","Profundidad total",12,.5,500),{k:"cab",l:"Alojamiento",v:"av",sel:[["av","Avellanado a 90°"],["ci","Cabeza cilíndrica"],["hx","Tuerca o cabeza hexagonal"],["no","Ninguno"]]},F("da","Diámetro del avellanado",17.9,.5,300,{si:p=>p.cab==="av"}),F("dc","Diámetro del alojamiento",14,.5,300,{si:p=>p.cab==="ci"}),F("s","Entrecaras del alojamiento",13.4,.5,300,{si:p=>p.cab==="hx"}),F("k","Profundidad del alojamiento",8,.2,300,{si:p=>p.cab==="ci"||p.cab==="hx"})],
  set:p=>iso(p,{d:6,da:7,dc:(m,r)=>r[4]+1,s:(m,r)=>+(r[1]+.4).toFixed(2),k:m=>m}),her:1,
  b:(p,g)=>{const r=p.d/2+g,L=p.L;let o=cyl(r,r,L);
   if(p.cab==="av"){const a=p.da/2+g;if(a>r){const h=Math.min(a-r,L);o=o.add(cyl(a-h,a,h,L-h));}}
   if(p.cab==="ci"){const h=Math.min(p.k,L);o=o.add(cyl(p.dc/2+g,p.dc/2+g,h,L-h));}
   if(p.cab==="hx"){const h=Math.min(p.k,L);o=o.add(ngon(6,(p.s+2*g)/S3).extrude(h).translate([0,0,L-h]));}
   return o;},nota:"Colócalo en la pieza con la parte ancha hacia fuera y usa «Restar»."}
};
function chkT(p){ if(p.P*1.1>p.d/2) throw Error("El paso es demasiado grande para ese diámetro."); }
const defP=t=>{const p={};SH[t].f.forEach(f=>p[f.k]=f.v);if(SH[t].set)SH[t].set(p);return p;};
// ---- evaluación con caché ----
const cache=new Map(), meshes=new Map();
const nkey=n=>n.kids?n.op+"|"+(n.hol||0)+"("+n.kids.map(c=>nkey(c)+"@"+c.pos+"/"+c.rot).join(";")+")":n.type+JSON.stringify(n.p)+(n.mid||"")+(n.k||1);
const place=(m,n)=>m.rotate(n.rot).translate(n.pos);
function ev(n,g=0){ const k=nkey(n)+"#"+g; if(cache.has(k)){const v=cache.get(k);cache.delete(k);cache.set(k,v);return v;}
  const m=scope(()=>{
    if(n.kids){ const h=n.hol||0;
      if(n.op==="restar") return place(ev(n.kids[0],g),n.kids[0]).subtract(MF.union(n.kids.slice(1).map(c=>place(ev(c,h-g),c))));
      const L=n.kids.map(c=>place(ev(c,g),c)); return n.op==="cortar"?MF.intersection(L):MF.union(L); }
    if(n.type==="stl"){ const d=meshes.get(n.mid); if(!d) throw Error("Falta el archivo STL de «"+n.name+"»."); const s=(n.p.s||100)/100;
      return reg(new MF(new W.Mesh({numProp:3,vertProperties:d.v,triVerts:d.t}))).scale([s,s,s]); }
    return SH[n.type].b(n.p,g); });
  const st=m.status(); if(st!=="NoError"&&st!==0){ m.delete(); throw Error("La geometría no es válida ("+st+")."); }
  cache.set(k,m); return m; }
function sweep(nodes){ if(cache.size<90) return; const use=new Set(),w=n=>{const k=nkey(n)+"#";for(const c of cache.keys())if(c.startsWith(k))use.add(c);(n.kids||[]).forEach(w);};nodes.forEach(w);
  for(const [k,m] of cache){ if(cache.size<60) break; if(!use.has(k)){m.delete();cache.delete(k);} } }
const world=n=>scope(()=>place(ev(n),n));
const raw=m=>{const g=m.getMesh();const np=g.numProp;let v=g.vertProperties;if(np!==3){const o=new Float32Array(v.length/np*3);for(let i=0,j=0;i<v.length;i+=np){o[j++]=v[i];o[j++]=v[i+1];o[j++]=v[i+2];}v=o;}return{v,t:g.triVerts};};
// ---- archivos ----
function stl(list){ let n=0;list.forEach(m=>n+=m.t.length/3);const b=new ArrayBuffer(84+50*n),d=new DataView(b);
  new TextEncoder().encode("EXPERTOS3D editor - unidades: mm").forEach((c,i)=>d.setUint8(i,c));d.setUint32(80,n,true);let o=84;
  for(const {v,t} of list) for(let i=0;i<t.length;i+=3){const a=t[i]*3,e=t[i+1]*3,c=t[i+2]*3,ux=v[e]-v[a],uy=v[e+1]-v[a+1],uz=v[e+2]-v[a+2],wx=v[c]-v[a],wy=v[c+1]-v[a+1],wz=v[c+2]-v[a+2];
   let x=uy*wz-uz*wy,y=uz*wx-ux*wz,z=ux*wy-uy*wx;const l=Math.hypot(x,y,z)||1;[x/l,y/l,z/l].forEach((q,j)=>d.setFloat32(o+4*j,q,true));
   [a,e,c].forEach((q,j)=>{for(let r=0;r<3;r++)d.setFloat32(o+12+12*j+4*r,v[q+r],true);});o+=50;}
  return new Uint8Array(b); }
const num=x=>{const s=x.toFixed(5);return s.replace(/\.?0+$/,"")||"0";}, esc=s=>String(s).replace(/[<>&"]/g,c=>({"<":"&lt;",">":"&gt;","&":"&amp;",'"':"&quot;"}[c]));
function mf3(list){ const p=['<?xml version="1.0" encoding="UTF-8"?>\n<model unit="millimeter" xml:lang="es" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">\n<metadata name="Application">EXPERTOS3D editor</metadata>\n<resources>\n<basematerials id="1">'];
  list.forEach(m=>p.push(`<base name="${esc(m.name)}" displaycolor="${m.color.toUpperCase()}"/>`));p.push("</basematerials>\n");
  list.forEach((m,i)=>{p.push(`<object id="${i+2}" type="model" name="${esc(m.name)}" pid="1" pindex="${i}"><mesh><vertices>`);const v=m.v,t=m.t,a=[];
   for(let j=0;j<v.length;j+=3)a.push(`<vertex x="${num(v[j])}" y="${num(v[j+1])}" z="${num(v[j+2])}"/>`);p.push(a.join(""),"</vertices><triangles>");const b=[];
   for(let j=0;j<t.length;j+=3)b.push(`<triangle v1="${t[j]}" v2="${t[j+1]}" v3="${t[j+2]}"/>`);p.push(b.join(""),"</triangles></mesh></object>\n");});
  p.push("</resources>\n<build>");list.forEach((m,i)=>p.push(`<item objectid="${i+2}"/>`));p.push("</build>\n</model>\n");const e=new TextEncoder();
  return zip([["[Content_Types].xml",'<?xml version="1.0" encoding="UTF-8"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>'],["_rels/.rels",'<?xml version="1.0" encoding="UTF-8"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>'],["3D/3dmodel.model",p.join("")]].map(([n,d])=>({n,d:e.encode(d)}))); }
async function zip(files){ const T=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;T[n]=c>>>0;}
  const crc=d=>{let c=0xFFFFFFFF;for(let i=0;i<d.length;i++)c=T[(c^d[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0;},out=[],cen=[];let off=0;
  for(const f of files){ const n=new TextEncoder().encode(f.n),c=crc(f.d);let d=f.d,m=0;
   if(window.CompressionStream&&d.length>2e3){try{d=new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new CompressionStream("deflate-raw"))).arrayBuffer());m=8;}catch(e){d=f.d;m=0;}}
   const h=new DataView(new ArrayBuffer(30));h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(8,m,true);h.setUint16(12,33,true);h.setUint32(14,c,true);h.setUint32(18,d.length,true);h.setUint32(22,f.d.length,true);h.setUint16(26,n.length,true);out.push(new Uint8Array(h.buffer),n,d);
   const q=new DataView(new ArrayBuffer(46));q.setUint32(0,0x02014b50,true);q.setUint16(4,20,true);q.setUint16(6,20,true);q.setUint16(10,m,true);q.setUint16(14,33,true);q.setUint32(16,c,true);q.setUint32(20,d.length,true);q.setUint32(24,f.d.length,true);q.setUint16(28,n.length,true);q.setUint32(42,off,true);cen.push(new Uint8Array(q.buffer),n);off+=30+n.length+d.length;}
  const cs=cen.reduce((a,x)=>a+x.length,0),e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cs,true);e.setUint32(16,off,true);
  return new Uint8Array(await new Blob([...out,...cen,e.buffer]).arrayBuffer()); }
function readSTL(buf){ const d=new DataView(buf);let tri=[];const n=buf.byteLength>=84?d.getUint32(80,true):0;
  if(buf.byteLength>=84&&84+50*n<=buf.byteLength&&n){ if(n>5e5) throw Error("El STL tiene más de 500.000 triángulos. Redúcelo antes de abrirlo."); tri=new Float32Array(n*9);for(let i=0;i<n;i++)for(let j=0;j<9;j++)tri[i*9+j]=d.getFloat32(96+50*i+4*j,true); }
  else { const s=new TextDecoder().decode(buf),r=/vertex\s+(\S+)\s+(\S+)\s+(\S+)/g;let m;while((m=r.exec(s)))tri.push(+m[1],+m[2],+m[3]); if(!tri.length||tri.length%9||tri.some(x=>!isFinite(x))) throw Error("No parece un archivo STL válido."); }
  let a=[1/0,1/0,1/0],b=[-1/0,-1/0,-1/0];for(let i=0;i<tri.length;i++){const j=i%3;a[j]=Math.min(a[j],tri[i]);b[j]=Math.max(b[j],tri[i]);}
  const cx=(a[0]+b[0])/2,cy=(a[1]+b[1])/2,cz=a[2];
  // 1.º se unen vértices idénticos; si no cierra, con tolerancias crecientes
  for(const q of [0,1e5,1e4,1e3]){ const f=q?x=>Math.round(x*q):x=>x,map=new Map(),v=[],t=[],T=[];
   for(let i=0;i<tri.length;i+=3){const k=f(tri[i])+","+f(tri[i+1])+","+f(tri[i+2]);let n=map.get(k);if(n===undefined){n=v.length/3;map.set(k,n);v.push(tri[i]-cx,tri[i+1]-cy,tri[i+2]-cz);}t.push(n);}
   for(let i=0;i<t.length;i+=3)if(t[i]!==t[i+1]&&t[i+1]!==t[i+2]&&t[i]!==t[i+2])T.push(t[i],t[i+1],t[i+2]);
   const o={v:new Float32Array(v),t:new Uint32Array(T)};
   if(solido(o)) return o; }
  const e=Error("El STL tiene huecos o caras sueltas y no se puede editar.");e.tri=tri;throw e; }
// ¿Es un sólido cerrado y al derecho?
function solido(o){ let ok=false;scope(()=>{try{const m=reg(new MF(new W.Mesh({numProp:3,vertProperties:o.v,triVerts:o.t})));ok=m.status()==="NoError"&&!m.isEmpty()&&m.volume()>0;}catch(e){}});return ok; }
// Malla con coordenadas absolutas -> malla centrada en su base y el punto donde estaba
function centra(v){ const a=[1/0,1/0,1/0],b=[-1/0,-1/0,-1/0];for(let i=0;i<v.length;i++){const j=i%3;if(v[i]<a[j])a[j]=v[i];if(v[i]>b[j])b[j]=v[i];}
  const c=[(a[0]+b[0])/2,(a[1]+b[1])/2,a[2]].map(x=>+x.toFixed(3)),o=new Float32Array(v.length);for(let i=0;i<v.length;i++)o[i]=v[i]-c[i%3];return{v:o,c}; }
