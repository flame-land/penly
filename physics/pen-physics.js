// Extracted Pen Fight physics. The two-player baseline equations are preserved verbatim;
// collision iteration now checks every unique active pair for future multi-pen matches.
(function(root){
"use strict";
function create({getPens,getBounds,getShake,setShake,onHit,sfx}){
 function collide(A,B){
  for(const ta of A.offs)for(const tb of B.offs){
   const rax=ta*Math.cos(A.a),raz=ta*Math.sin(A.a),rbx=tb*Math.cos(B.a),rbz=tb*Math.sin(B.a);
   const dx=B.x+rbx-A.x-rax,dz=B.z+rbz-A.z-raz,d=Math.hypot(dx,dz),rr=A.r+B.r;if(d>=rr||d<1e-6)continue;
   const nx=dx/d,nz=dz/d,pen=rr-d,s=A.im+B.im;A.x-=nx*pen*A.im/s;A.z-=nz*pen*A.im/s;B.x+=nx*pen*B.im/s;B.z+=nz*pen*B.im/s;
   const vn=(B.vx-B.w*rbz-A.vx+A.w*raz)*nx+(B.vz+B.w*rbx-A.vz-A.w*rax)*nz;if(vn>=0)continue;const imp=-vn,spA=Math.hypot(A.vx,A.vz),spB=Math.hypot(B.vx,B.vz);
   const cA=rax*nz-raz*nx,cB=rbx*nz-rbz*nx,j=-(1+(imp>2.5?.78:imp>1?.5:.2))*vn/(s+cA*cA*A.iI+cB*cB*B.iI);
   A.vx-=j*nx*A.im;A.vz-=j*nz*A.im;B.vx+=j*nx*B.im;B.vz+=j*nz*B.im;A.w-=cA*j*A.iI;B.w+=cB*j*B.iI;
   {const tx=-nz,tz=nx,vt=(B.vx-B.w*rbz-A.vx+A.w*raz)*tx+(B.vz+B.w*rbx-A.vz-A.w*rax)*tz,cAt=rax*tz-raz*tx,cBt=rbx*tz-rbz*tx,jt=Math.max(-.35*j,Math.min(.35*j,-vt/(s+cAt*cAt*A.iI+cBt*cBt*B.iI)));
    A.vx-=jt*tx*A.im;A.vz-=jt*tz*A.im;B.vx+=jt*tx*B.im;B.vz+=jt*tz*B.im;A.w-=cAt*jt*A.iI;B.w+=cBt*jt*B.iI;}
   if(imp>3.5){const h=Math.min(3.5,imp*.35);A.vy=Math.max(A.vy,h);B.vy=Math.max(B.vy,h);}
   setShake(Math.max(getShake(),Math.min(imp>7?.45:.3,-vn*.03)));
   onHit(-vn,(A.x+rax+B.x+rbx)/2,(A.z+raz+B.z+rbz)/2);
  }
 }
 function step(dt){
  const pens=getPens(),{TW,TD,FY}=getBounds();
  for(const p of pens){
   if(p.f){const over=[-1.2,1.2].some(q=>Math.abs(p.x+q*Math.cos(p.a))<TW/2+.1&&Math.abs(p.z+q*Math.sin(p.a))<TD/2+.1);
    p.vy-=16*dt;p.y+=p.vy*dt;if(over){if(p.y<0){p.y=0;p.vy=Math.max(p.vy,0);}const ax=Math.abs(p.x)/(TW/2)>Math.abs(p.z)/(TD/2);if(ax)p.vx+=Math.sign(p.x)*14*dt;else p.vz+=Math.sign(p.z)*14*dt;}else if(!p.th)p.tilt+=3*dt;
    p.x+=p.vx*dt;p.z+=p.vz*dt;if(p.y-1.25*Math.sin(Math.min(1.5,Math.abs(p.tilt)))<=FY+.06){p.vx=p.vz=0;p.vy=0;if(!p.th){p.th=1;sfx('thud');}p.tilt*=Math.exp(-6*dt);p.y=FY+.06+1.25*Math.sin(Math.min(1.5,Math.abs(p.tilt)));}continue;}
   p.x+=p.vx*dt;p.z+=p.vz*dt;p.a+=p.w*dt;
   if(p.y>0||p.vy>0){p.vy-=24*dt;p.y+=p.vy*dt;if(p.y<=0){const lv=-p.vy;p.y=0;p.vy=lv>2?lv*.28:0;if(lv>1.2)sfx('tock',lv);}}p.tilt=p.y*.7;
   const ca=Math.cos(p.a),sa=Math.sin(p.a);let va=p.vx*ca+p.vz*sa,vl=-p.vx*sa+p.vz*ca;
   va*=Math.exp(-1.3*dt);vl*=Math.exp(-3.6*dt);const sp=Math.hypot(va,vl);if(sp>0){const k=Math.max(0,sp-.6*dt)/sp;va*=k;vl*=k;}
   p.vx=va*ca-vl*sa;p.vz=va*sa+vl*ca;p.w*=Math.exp(-1.6*dt);if(p.w){const k=Math.max(0,Math.abs(p.w)-1.2*dt)/Math.abs(p.w);p.w*=k;}
   if(Math.hypot(p.vx,p.vz)<.05)p.vx=p.vz=0;if(Math.abs(p.w)<.08)p.w=0;if(Math.abs(p.x)>TW/2||Math.abs(p.z)>TD/2){p.f=1;p.vy=0;}
  }
  // Stable pair ordering matches the original [0,1] call for a two-pen match.
  for(let i=0;i<pens.length;i++)if(!pens[i].f)for(let j=i+1;j<pens.length;j++)if(!pens[j].f)collide(pens[i],pens[j]);
  for(const p of pens)if(![p.x,p.z,p.a,p.vx,p.vz,p.w,p.y,p.vy].every(Number.isFinite)){p.x=p.z=p.a=p.vx=p.vz=p.w=p.vy=p.y=0;}
 }
 const moving=()=>getPens().some(p=>!p.f&&(p.vx||p.vz||p.w||p.y>0||p.vy>0));
 return Object.freeze({collide,step,moving});
}
root.PEN_PHYSICS=Object.freeze({create});
if(typeof module!=="undefined"&&module.exports)module.exports=root.PEN_PHYSICS;
})(typeof window!=="undefined"?window:globalThis);
