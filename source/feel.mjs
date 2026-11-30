// Weight, tyres and rider weight shift:  node feel.mjs
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const src = ['math.js', 'terrain.js', 'physics.js'].map((f) => readFileSync(path.join(here, 'src', f), 'utf8')).join('\n');
await new Function(src + `return (async()=>{await buildTerrain(async()=>{}); STILL=1;
 const dt=1/240, zero=()=>{IN.thr=IN.brk=IN.steer=IN.boost=IN.yaw=IN.lean=IN.tuck=IN.trick=IN.grab=0; if('sweep' in IN) IN.sweep=0;};
 // 1. a plain drop, wings away: how long it takes against a stone in a vacuum
 for (const h of [5, 20, 60]) { zero(); resetBike(700,900,PI/2); B.y+=h; B.gR=B.gF=0; let t=0; while(B.gR===0&&B.gF===0&&B.crash<=0&&t<20){stepBike(dt);t+=dt;} console.log('drop '+h+' m: '+t.toFixed(2)+' s (vacuum '+Math.sqrt(2*h/9.81).toFixed(2)+' s), falling at '+(-B.vy).toFixed(1)+' m/s'); }
 // 2. turning the bike in the air with the rider's weight
 for (const ln of [-1, 1]) { zero(); resetBike(700,900,PI/2); B.y+=80; B.vx=20; let a5=0; for(let i=0;i<240;i++){ if(i===24) IN.lean=ln; stepBike(dt); if(i===24+120) a5=B.pitch; } console.log('air, weight '+(ln<0?'back':'forward')+': '+(a5*57.3).toFixed(0)+' deg after 0.5 s, '+(B.pitch*57.3).toFixed(0)+' deg after 0.9 s, turning at '+(B.q*57.3).toFixed(0)+' deg/s'); }
 // 3. wheelie from 30 km/h on the flattest ground: throttle alone, then with the weight back
 let fx=700, fz=900, bs=9; for(let i=0;i<4000;i++){ const x=(i*97.3)%4000, z=(i*61.7)%4000; groundNormal(x,z); const s=1-_gn[1]; if(s<bs){bs=s;fx=x;fz=z;} }
 for (const ln of [0,-1]) { zero(); resetBike(fx,fz,PI/2); B.vx=8.3; let t=0, top=0; IN.thr=1; IN.lean=ln; while(t<4&&B.crash<=0){stepBike(dt);t+=dt; top=max(top,B.pitch);} console.log('wheelie, weight '+(ln?'back':'neutral')+': nose up to '+(top*57.3).toFixed(0)+' deg, '+(B.crash>0?'went over at '+t.toFixed(1)+' s':'stayed up')+', '+(B.speed*3.6).toFixed(0)+' km/h'); }
 // 4. climbing: a soft and a firm face of 24 to 31 degrees, attacked from 25 m below at three speeds
 const face=(wantSoft)=>{ for(let i=0;i<90000;i++){ const x=(i*37.91)%4096, z=(i*71.37)%4096; groundNormal(x,z); const nx=_gn[0], ny=_gn[1], nz=_gn[2], sl=Math.acos(ny); if(sl<0.42||sl>0.55) continue; const pack=RMK[(round(x*0.5)&HM)+(round(z*0.5)&HM)*HN], lee=nx/max(ny,0.3), soft=sstep(0.2,0.5,lee)*(1-pack); if(wantSoft?soft>0.8:soft<0.05&&pack<0.3) return [x,z,nx,nz,sl]; } return null; };
 for (const ws of [0,1]) { const f=face(ws); if(!f){console.log('no '+(ws?'soft':'firm')+' face found'); continue;} const [x,z,nx,nz,sl]=f, hl=hypot(nx,nz), dx=-nx/hl, dz=-nz/hl;
   for (const v of [8,14,22]) { zero(); resetBike(x-dx*25,z-dz*25,Math.atan2(dx,dz)); B.vx=dx*v; B.vz=dz*v; IN.thr=1; let t=0, y0=B.y, top=B.y, bur=0, stuck=0; while(t<8&&B.crash<=0){stepBike(dt);t+=dt; top=max(top,B.y); bur=max(bur,B.bury); if(B.speed<1.5&&t>1) stuck+=dt;} console.log((ws?'soft':'firm')+' face '+(sl*57.3).toFixed(0)+' deg, in at '+(v*3.6).toFixed(0)+' km/h: climbed '+(top-y0).toFixed(1)+' m, buried '+bur.toFixed(2)+', stuck '+stuck.toFixed(1)+' s'+(B.crash>0?' CRASH':'')); } }
 // 5. side-hill: across a 20 degree face at 40 km/h, hands off the bars: metres slid downhill in 3 s
 { let f=null; for(let i=0;i<90000&&!f;i++){ const x=(i*37.91)%4096, z=(i*71.37)%4096; groundNormal(x,z); const sl=Math.acos(_gn[1]); if(sl>0.33&&sl<0.37) f=[x,z,_gn[0],_gn[2]]; }
   if(f){ const [x,z,nx,nz]=f, hl=hypot(nx,nz), ax=-nz/hl, az=nx/hl, y0=Math.atan2(ax,az); zero(); resetBike(x,z,y0); B.vx=ax*11; B.vz=az*11; IN.thr=0.5; let t=0; while(t<3&&B.crash<=0){stepBike(dt);t+=dt;} const d=(B.x-x)*nx/hl+(B.z-z)*nz/hl; console.log('side-hill 20 deg: '+d.toFixed(1)+' m downhill in 3 s, heading turned '+((B.yaw-y0)*57.3).toFixed(0)+' deg'+(B.crash>0?' CRASH':'')); } }
 // 6. wing sweep: steady glide at each setting, hands off, after 25 s
 for (const sw of [0, 0.25, 0.5, 0.75, 1]) { zero(); resetBike(700,900,PI/2); B.y+=600; B.vx=27; B.wingOn=1; B.wing=1; B.wdep=1; B.gR=B.gF=0; if(!('sweep' in IN)&&sw) continue; IN.sweep=sw; let t=0, y1=0, x1=0; while(t<25&&B.crash<=0){ stepBike(dt); t+=dt; if(abs(t-20)<dt/2){y1=B.y;x1=B.x;} } console.log('sweep '+(sw*100).toFixed(0)+'%: span '+(B.wing*100).toFixed(0)+'%, '+(B.speed*3.6).toFixed(0)+' km/h, sink '+((y1-B.y)/5).toFixed(1)+' m/s, glide '+((B.x-x1)/max(y1-B.y,0.01)).toFixed(1)+':1'); }
 // 7. the stoop: how soon the nose is 60 degrees down after F, and how far 2 s of steering swings the dive
 { zero(); resetBike(700,900,PI/2); B.y+=600; B.vx=27; B.wingOn=1; B.wing=1; B.wdep=1; B.gR=B.gF=0; for(let i=0;i<480;i++) stepBike(dt); IN.tuck=1; let t=0, t60=-1; while(t<3){ stepBike(dt); t+=dt; if(t60<0&&B.pitch<-1.05) t60=t; } const y0=B.yaw; IN.steer=1; for(let i=0;i<480;i++) stepBike(dt); console.log('stoop: nose 60 deg down '+(t60<0?'never':t60.toFixed(2)+' s')+' after F; 2 s of steering swings the dive '+((B.yaw-y0)*57.3).toFixed(0)+' deg, '+(B.speed*3.6).toFixed(0)+' km/h after 5 s'); }
})()`)();
