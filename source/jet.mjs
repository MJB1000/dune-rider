// Jet form against the folding wings:  node jet.mjs
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const src = ['math.js', 'terrain.js', 'physics.js'].map((f) => readFileSync(path.join(here, 'src', f), 'utf8')).join('\n');
await new Function(src + `return (async()=>{await buildTerrain(async()=>{}); STILL=1;
 const dt=1/240, zero=()=>{IN.thr=IN.brk=IN.steer=IN.boost=IN.yaw=IN.lean=IN.tuck=IN.trick=IN.grab=IN.sweep=0;};
 const up=(jet)=>{ zero(); resetBike(700,900,PI/2); B.y+=600; B.vx=30; B.wingOn=1; B.wing=1; B.wdep=1; B.flapOn=1; B.flap=1; B.jetOn=jet; B.jet=jet; B.gR=B.gF=0; for(let i=0;i<1440;i++) stepBike(dt); };
 let nan=0;
 for (const jet of [0,1]) { const n=jet?'jet form  ':'both wings';
   up(jet); { const y1=B.y, x1=B.x; for(let i=0;i<1200;i++) stepBike(dt); console.log(n+' glide: '+(B.speed*3.6).toFixed(0)+' km/h, sink '+((y1-B.y)/5).toFixed(1)+' m/s, '+((B.x-x1)/max(y1-B.y,0.01)).toFixed(1)+':1'); }
   up(jet); { IN.steer=1; let t=0, t45=-1; const y0=B.yaw; for(let i=0;i<960;i++){ stepBike(dt); t+=dt; if(t45<0&&abs(B.lean)>0.6) t45=t; } console.log(n+' turn: banked 35 deg in '+(t45<0?'never':t45.toFixed(2)+' s')+', heading turned '+((B.yaw-y0)*57.3).toFixed(0)+' deg in 4 s, bank '+(B.lean*57.3).toFixed(0)+' deg'+(B.stl?' STALLED':'')); }
   up(jet); { IN.brk=1; let t=0, t20=-1; const p0=B.pitch; for(let i=0;i<480;i++){ stepBike(dt); t+=dt; if(t20<0&&B.pitch-p0>0.35) t20=t; } console.log(n+' pull up: nose 20 deg higher in '+(t20<0?'never':t20.toFixed(2)+' s')+(B.stl?', stalled':', no stall')+(B.folded?', tips folded':'')); }
   up(jet); { IN.boost=1; const y0=B.y; let t=0, top=0, burn=0; while(t<12){ if(B.bst>0.5) burn+=dt; stepBike(dt); t+=dt; top=max(top,B.speed); if(t>1) IN.brk=B.speed>45?0.4:0; } console.log(n+' burn: lit for '+burn.toFixed(1)+' s, top '+(top*3.6).toFixed(0)+' km/h, '+(B.y-y0>=0?'+':'')+(B.y-y0).toFixed(0)+' m after 12 s, tank '+(B.fuel*100).toFixed(0)+'%'); }
   up(jet); { IN.boost=1; for(let i=0;i<2400;i++){ stepBike(dt); if(B.fuel>=0.99) IN.boost=1; } let t=0; IN.boost=0; while(B.fuel<1&&t<60){stepBike(dt);t+=dt;} console.log(n+' refill in the air: '+t.toFixed(1)+' s'); }
   if(!(B.x===B.x&&B.y===B.y&&B.pitch===B.pitch)) nan++;
 }
 // the change itself: both wings out, then jet form asked for
 up(0); B.jetOn=1; let t=0; while(B.jet<1&&t<5){stepBike(dt);t+=dt;} console.log('transform takes '+t.toFixed(2)+' s; wings away clears it: '+(B.wingOn=0, stepBike(dt), B.jetOn===0)); console.log('NaN '+nan);
})()`)();
