// Pen Fight 3D model builder.
// Rendering-only module. Physics bodies and collision calculations stay in index.html.
(function(){
function mat(t,c){const o={color:c,side:2};
 if(t==='m'||t==='g'||t==='k')Object.assign(o,{metalness:1,roughness:.22});else if(t==='r')o.roughness=.85;else if(t==='t')Object.assign(o,{transparent:true,opacity:.55,roughness:.08,depthWrite:false});else Object.assign(o,{roughness:.25,metalness:.05});
 return(t==='p'||t==='t')?new THREE.MeshPhysicalMaterial(Object.assign(o,{clearcoat:1,clearcoatRoughness:.08})):new THREE.MeshStandardMaterial(o);}
const T=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'));const t=new THREE.CanvasTexture(c);t.anisotropy=1;t.encoding=THREE.sRGBEncoding;return t;};
function clipGeo(len,w){const s=new THREE.Shape(),h=w/2;s.moveTo(-len/2,-h);s.lineTo(len/2-h,-h);s.quadraticCurveTo(len/2+h,-h,len/2+h,0);s.quadraticCurveTo(len/2+h,h,len/2-h,h);s.lineTo(-len/2,h);s.lineTo(-len/2,-h);
 const g=new THREE.ExtrudeGeometry(s,{depth:.012,bevelEnabled:true,bevelSize:.008,bevelThickness:.008,bevelSegments:4,curveSegments:12});g.translate(0,0,-.006);return g;}
function penGroup(ch){const p=new THREE.Group();
 ch.s.forEach(([a,b,r0,r1,t,c,sd],k)=>{let geo,m;
  if(sd){geo=new THREE.CylinderGeometry(r1,r0,b-a,sd);}
  else if(t==='r'||t==='k'){const per=t==='k'?.022:.04,n=Math.max(8,Math.round((b-a)/per)*6),pts=[];for(let i=0;i<=n;i++){const u=i/n,rr=r0+(r1-r0)*u+(i>0&&i<n?.0045*Math.sin(u*(b-a)/per*Math.PI*2):0);pts.push(new THREE.Vector2(i===0||i===n?rr-.01:rr,a+(b-a)*u));}pts.unshift(new THREE.Vector2(0,a));pts.push(new THREE.Vector2(0,b));geo=new THREE.LatheGeometry(pts,64);}
  else{const f=Math.min(.014,(b-a)/4);geo=new THREE.LatheGeometry([[0,a],[Math.max(r0-f,.005),a],[r0,a+f*.6],[r0,a+f],[r1,b-f],[r1,b-f*.6],[Math.max(r1-f,.005),b],[0,b]].map(q=>new THREE.Vector2(q[0],q[1])),64);}
  m=new THREE.Mesh(geo,mat(t,c));m.rotation.z=-Math.PI/2;if(sd)m.position.x=(a+b)/2;if(ch.flat===k)m.scale.z=.4;p.add(m);});
 if(ch.flat!==undefined){const sl=new THREE.Mesh(new THREE.BoxGeometry(.3,.02,.008),new THREE.MeshStandardMaterial({color:0x111111}));sl.position.set(1.08,0,0);p.add(sl);}
 if(ch.l){const[tx,a,b,r,col]=ch.l,lab=T(128,512,x=>{x.translate(64,256);x.rotate(-Math.PI/2);x.fillStyle=col;x.font='bold 40px sans-serif';x.textAlign='center';x.fillText(tx,0,14);});
  const d=new THREE.Mesh(new THREE.CylinderGeometry(r+.002,r+.002,b-a,48,1,true,-Math.PI/2-.55,1.1),new THREE.MeshStandardMaterial({map:lab,transparent:true,roughness:.4,depthWrite:false}));d.rotation.z=-Math.PI/2;d.position.x=(a+b)/2;p.add(d);}
 if(ch.c){const k=new THREE.Mesh(clipGeo(ch.c[1],.07),mat('m',ch.c[2]));k.rotation.x=Math.PI/2;k.position.set(ch.c[0],.15,0);p.add(k);const pv=new THREE.Mesh(new THREE.SphereGeometry(.032,20,14),mat('m',ch.c[2]));pv.position.set(ch.c[0]-ch.c[1]/2,.15,0);p.add(pv);}
 if(ch.ball){const bl=new THREE.Mesh(new THREE.SphereGeometry(ch.ball[1],24,16),mat('m',0xdddddd));bl.position.x=ch.ball[0];p.add(bl);}
 return p;}
window.PEN_RENDERER = Object.freeze({ createModel: penGroup });
})();
