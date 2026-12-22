import * as T from 'three';

export function dressLaterRoom(era,k){
  const {w,d,h,f,box,mesh,oval}=k,industrial=era==='industrial',space=era==='space';
  const wall=industrial?'#9b6456':space?'#617a90':'#e8eef0',floor=industrial?'#696769':space?'#35495b':'#b5bcbc';
  const dark=industrial?'#4d5352':'#394858',metal=industrial?'#a3a49a':'#dce6eb';
  const glow=industrial?'#ffe1ac':'#fbffff',accent=industrial?'#b48753':space?'#64cce4':'#397c83';
  const cyl=(r,h,x,y,z,c,rx=0,rz=0)=>mesh(new T.CylinderGeometry(r,r,h,12),c,x,y,z,rx,0,rz);
  box(w,.15,d,0,-.08,0,floor);
  const count=Math.ceil(w/.8),cols=d/Math.ceil(d/.8);
  for(let i=1;i<count;i++)box(.016,.005,d,-w/2+i*w/count,0,0,dark);
  for(let z=-d/2+cols;z<d/2-.1;z+=cols)box(w,.006,.016,0,0,z,dark);
  for(const side of [-1,1]){
    const z=side*d/2;
    box(w+.16,h,.16,0,h/2,z+side*.08,wall);
    box(w,.34,.09,0,.17,z-side*.053,dark);
    const x=side*w/2;
    box(.16,h,d,x+side*.08,h/2,0,wall);
    box(.09,.34,d,x-side*.053,.17,0,dark);
    if(industrial){
      for(let y=.49,n=0;y<h-.18;y+=.22,n++){
        box(.012,.018,d,x-side*.007,y,0,'#dbc4ae');
        box(w,.018,.012,0,y,z-side*.008,'#dbc4ae');
        for(let v=-d/2+.30+(n%2)*.30;v<d/2-.14;v+=.60)box(.012,.20,.015,x-side*.010,y-.11,v,'#dbc4ae');
        for(let v=-w/2+.30+(n%2)*.30;v<w/2-.14;v+=.60)box(.015,.20,.012,v,y-.11,z-side*.010,'#dbc4ae');
      }
    }
    for(const z0 of [-d*.29,d*.11]){
      const y=industrial?2.43:1.92,portH=industrial?1.20:2.52,portD=industrial?1.43:d*.28;
      box(.081,portH+.14,portD+.12,x-side*.052,y,z0,dark);
      box(.013,portH,portD,x-side*.10,y,z0,industrial?'#8cb1b0':'#8bc2d3');
      for(const bar of [-1,1]){
        box(.035,portH,.047,x-side*.111,y,z0+bar*portD*.17,dark);
        if(industrial)box(.035,.045,portD,x-side*.115,y+bar*.24,z0,dark);
      }
    }
  }
  box(w,.14,d,0,h,0,industrial?'#736967':'#dce3e5');
  for(const z of [-d*.36,0,d*.36]){
    if(industrial){
      box(w,.27,.18,0,h-.24,z,dark);
      cyl(.035,.38,0,h-.43,z,dark);
      cyl(.23,.08,0,h-.64,z,accent);
      oval(.10,0,h-.70,z,glow);
    }else{
      box(w*.67,.056,.12,0,h-.093,z,metal);
      box(w*.66,.018,.096,0,h-.124,z,glow);
    }
  }
  const exit=d/2-.075;
  box(1.24,2.23,.05,0,1.115,exit,dark);
  box(1.1,2.10,.04,0,1.05,exit-.038,industrial?'#715c4c':'#a9d1d6');
  box(.18,.054,.09,.41,1.10,exit-.11,metal);

  const rear=-d/2+.085,poster=(textColor=accent)=>{
    box(2.86,.98,.045,0,2.36,rear,dark);
    box(2.71,.82,.045,0,2.36,rear+.039,textColor);
    for(let i=0;i<5;i++)box(.04,.11+i*.07,.012,-.89+i*.39,2.12+(i%2)*.11,rear+.07,glow);
  };
  function bench(b,y=.78,color=metal){
    const t=industrial?.09:.07;
    box(b.w,.10,b.d,b.x,y,b.z,color);
    for(const x of [-1,1])for(const z of [-1,1])
      box(t,y-.06,t,b.x+x*(b.w/2-.08),(y-.06)/2,b.z+z*(b.d/2-.08),dark);
  }
  function machine(b){
    const q=Math.min(b.w,b.d);
    box(b.w*.92,.23,b.d*.94,b.x,.13,b.z,dark);
    box(b.w*.80,.83,b.d*.79,b.x,.64,b.z,accent);
    box(b.w*.62,.28,b.d*.66,b.x,1.12,b.z,metal);
    if(industrial){
      cyl(q*.31,.18,b.x,1.28,b.z+b.d*.33,dark,Math.PI/2);
      cyl(q*.22,.21,b.x,1.28,b.z+b.d*.34,accent,Math.PI/2);
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4;box(.12,.10,.15,b.x+Math.cos(a)*q*.31,1.28+Math.sin(a)*q*.31,b.z+b.d*.33,dark);
      }
      cyl(.093,.82,b.x-b.w*.30,1.53,b.z,metal);cyl(.124,.12,b.x-b.w*.30,1.94,b.z,accent);
    }else{
      box(b.w*.48,.40,.08,b.x,1.42,b.z+b.d*.19,dark);
      box(b.w*.38,.30,.01,b.x,1.42,b.z+b.d*.19+.049,'#7ed4ce');
    }
  }
  for(const [tag,b] of Object.entries(f)){
    if(/logBench|hopper|wheels|plankStack|balance/.test(tag)){machine(b);continue;}
    if(/bed|sofa|seat/.test(tag)){
      const y=tag==='bed'?.42:.37;
      bench(b,y,dark);box(b.w,.19,b.d,b.x,y+.16,b.z,industrial?'#bc926f':'#7bacb4');
      box(b.w,.38,.12,b.x,y+.29,b.z-b.d*.39,industrial?'#c8ab8c':metal);continue;
    }
    if(tag==='oven'){
      box(b.w,.86,b.d,b.x,.43,b.z,metal);box(b.w*.78,.52,.06,b.x,.40,b.z+b.d/2,dark);
      for(const dx of [-.25,.25])for(const dz of [-.25,.25])cyl(.16,.03,b.x+b.w*dx,.88,b.z+b.d*dz,dark);
      for(let i=0;i<3;i++)cyl(.045,.06,b.x+(i-1)*.22,.73,b.z+b.d/2+.04,accent,Math.PI/2);continue;
    }
    if(tag==='prep'){bench(b);for(let i=0;i<3;i++)cyl(.13,.11,b.x+(i-1)*.26,.89,b.z,accent);continue;}
    if(/bookcase|shel|rack|screen|pantry/.test(tag)){
      for(const y of [.31,.81,1.31,1.78])box(b.w,.07,b.d,b.x,y,b.z,industrial?accent:metal);
      for(const side of [-1,1])box(.06,1.8,b.d,b.x+side*(b.w/2-.04),.90,b.z,dark);
      for(let i=0;i<5;i++)box(.10,.24,.18,b.x+(i-2)*Math.min(.15,b.w*.14),1.46,b.z,i%2?accent:dark);
      continue;
    }
    if(/hearth|stump|chest|sacks|crates|flour/.test(tag)){
      box(b.w*.91,.64,b.d*.92,b.x,.33,b.z,industrial?accent:dark);
      box(b.w,.09,b.d,b.x,.69,b.z,metal);continue;
    }
    if(tag==='plant'){
      cyl(.17,.31,b.x,.16,b.z,metal);oval(.20,b.x,.46,b.z,'#58927a');continue;
    }
    if(/^desk[A-D]$/.test(tag)){
      const top={...b,z:b.z-.19,w:b.w-.09,d:.58};
      bench(top,.77,industrial?'#9b7854':metal);
      bench({...b,z:b.z+.36,w:b.w-.19,d:.30},.39,industrial?'#b68e60':accent);
      if(industrial)box(.29,.012,.34,b.x,.832,b.z-.19,glow);
      else{box(.39,.277,.044,b.x,1.03,b.z-.32,dark);box(.32,.207,.012,b.x,1.03,b.z-.294,'#73c3c9');}
      continue;
    }
    bench(b,tag==='stage'?.44:.77,industrial?'#9b7854':metal);
    if(/desk|teacher|register|toolBench|seedBench|counter/.test(tag)){
      if(industrial){box(.29,.012,.34,b.x,.832,b.z,glow);box(.24,.055,.06,b.x+.19,.866,b.z-.08,dark);}
      else{box(.39,.277,.044,b.x,1.03,b.z-.13,dark);box(.32,.207,.012,b.x,1.03,b.z-.104,'#73c3c9');box(.25,.019,.085,b.x,.84,b.z+.12,dark);}
    }
  }
  poster();
}
