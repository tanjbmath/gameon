// Distinct props share the basic shows' palettes, staging and mesh batch.
const {sin,cos,abs,PI}=Math,tau=2*PI;
const wave=t=>.5+.5*sin(t),cycle=t=>t-Math.floor(t);
export function detailedTownProp(spec,K){
  const {stage,set,track,trio,rise,spin,star,c,a,soft,blue,base,wood,cream,ink,leaf,water,gold,brass,y}=K;
  const clay='#c86649',pink='#e97595',ice='#8ce3eb',dark='#284758';
  const cases={
    'the-longest-scarf'(){
      stage(p=>{for(const x of [-.94,.94]){p.cup(wood,x,.48,0,.041,.06,.96);p.ball(brass,x,.97,0,.06);}});
      const g=set(0,.65,0,p=>{
        for(let i=0;i<9;i++){const x=(i-4)*.203;
          p.box(i%2?clay:cream,x,.26*x*x,.06,.213,.045,.28).rotation.z=.51*x;}
        for(const x of [-.86,.86])for(const z of [-.025,.06,.15])p.beam(clay,[x,.19,z],[x*1.12,-.01,z+.05],.022);
      });
      track(g,(m,t)=>{m.rotation.x=.26*sin(t*1.6);m.position.y=y+.65+.045*sin(t*2);});
    },
    'ribbon-relay'(){
      stage(p=>{p.hoop(cream,0,.02,0,.69,.023,true).scale.x=1.4;p.cup(wood,0,.35,0,.05,.085,.70);p.ball(gold,0,.74,0,.083);});
      const flags=trio((p,i)=>{
        p.beam(wood,[0,0,0],[0,.70,0],.026);
        p.face(i%2?pink:ice,[0,.72,0],[.31,.59,0],[0,.44,0]);
        p.beam(cream,[.01,.65,.015],[.15,.59,.02],.017);
      });
      flags.forEach((g,i)=>track(g,(m,t)=>{const q=t*1.18+i*tau/3;m.position.set(.85*cos(q),y+.08,.55*sin(q));m.rotation.y=-q;}));
    },
    'puzzle-on-the-lawn'(){
      stage(p=>{p.box(base,0,.034,0,1.57,.067,.71);p.box(cream,0,.073,0,1.49,.017,.62);});
      for(const [i,x] of [-.27,0,.27].entries()){
        const g=set(x,.085,0,p=>{
          p.box(c,0,.079,0,.27,.13,.44);
          p.face(blue,[-.135,.15,.21],[.135,.15,.21],[0,.15,.30-i%2*.07]);
          p.beam(gold,[-.124,.155,-.11],[.124,.155,-.11],.026);
          if(i===1)p.hoop(gold,0,.16,.043,.075,.020,true);
          else p.ball(cream,0,.165,.073,.048,.013,.041);
        });
        track(g,(m,t)=>{m.position.x=x*(1+1.19*wave(t));m.position.z=(i-1)*.12*wave(t);});
      }
    },
    'the-feather-quill'(){writing(false);},
    'workshop-blueprint'(){writing(true);},
    'root-vegetable-twins'(){
      const gs=[-.30,.30].map((x,i)=>set(x,0,0,p=>{
        const col=i?soft:clay;p.ball(col,0,.25,0,.128,.225,.112);
        for(const d of [-1,1]){
          p.cup(col,d*.075,.113,.01,.072,.034,.23).rotation.z=d*.48;
          p.ball(leaf,d*.07,.49,0,.042,.132,.027).rotation.z=d*.62;
          p.ball(ink,d*.043,.31,.108,.018);
        }
      }));
      rise(gs,.25);
    },
    'clover-cloth'(){
      stage(p=>{
        p.cup(wood,0,.064,.24,.42,.38,.12);
        for(let j=0;j<5;j++){
          const x=(j-2)*.145,z=.23+.10*sin(j*2),h=.23+.07*cos(j);
          p.beam(leaf,[x,.122,z],[x,h,z],.017);
          for(let i=0;i<3;i++)p.ball(leaf,x+.055*cos(i*tau/3),h,z+.055*sin(i*tau/3),.055,.026,.056);
        }
        for(const x of [-.72,.72])p.cup(wood,x,.51,0,.036,.06,1.02);
        p.beam(wood,[-.73,.92,0],[.73,.92,0],.039);
      });
      const g=set(0,.92,-.10,p=>{p.box(blue,0,-.18,0,1.16,.37,.04);
        for(const z of [-.22,-.07])p.box(cream,0,z,.023,1.17,.04,.022);});
      track(g,(m,t)=>{m.rotation.x=.46*sin(t*1.42);m.scale.y=.82+.18*wave(t);});
    },
    'twig-bridge-trial'(){
      stage(p=>{
        for(const x of [-.65,.65])p.box(base,x,.077,0,.21,.15,.68);
        for(let i=0;i<11;i++)p.beam(wood,[-.71+i*.142,.183,-.32],[-.71+i*.142,.183,.32],.054);
        for(const z of [-.26,.26])p.beam(cream,[-.76,.207,z],[.76,.207,z],.025);
      });
      const g=set(0,.235,0,p=>{
        p.box(wood,0,.147,0,.34,.077,.33);
        for(const x of [-.112,.112])for(const z of [-.174,.174])p.cup(base,x,.078,z,.087,.087,.046,8).rotateX(PI/2);
        for(const z of [-.085,0,.085])p.beam(brass,[-.173,.227,z],[.173,.227,z],.052);
      });
      track(g,(m,t)=>m.position.x=.54*sin(t*1.3));
    },
    'herbalists-tray'(){
      stage(p=>{
        p.box(wood,0,.108,0,1.17,.10,.58);
        for(const x of [-.51,.51])for(const z of [-.23,.23])p.cup(wood,x,.076,z,.05,.065,.15);
        for(const z of [-.19,-.07,.06,.18])p.beam(cream,[-.55,.169,z],[.55,.169,z],.023);
      });
      const gs=trio((p,i)=>{
        for(let k=0;k<5;k++){const x=(k-2)*.066;p.beam(leaf,[0,.025,-.13],[x,.12,.15],.017);
          p.ball([leaf,'#779952',pink][i],x,.135,.128,.052,.023,.092).rotation.y=x*3;}
        p.hoop(cream,0,.049,-.07,.055,.018);
      },.34);
      gs.forEach((g,i)=>track(g,(m,t)=>{m.position.y=y+.167+.075*wave(t*1.4+i);m.rotation.y=.24*sin(t+i);}));
    },
    'clay-cup-kiln'(){
      stage(p=>{
        p.cup(clay,-.31,.20,-.21,.29,.31,.40,10);p.ball(clay,-.31,.44,-.21,.286,.231,.274);
        p.hoop(ink,-.31,.255,.052,.135,.038);p.ball(ink,-.31,.255,.051,.122,.12,.037);
        p.ball(gold,-.31,.218,.086,.062,.059,.029);p.cup(base,.35,.09,.09,.28,.26,.18);
      });
      const g=set(.35,.188,.09,p=>{
        p.cup(wood,0,.024,0,.29,.29,.047);p.cup(clay,0,.163,0,.125,.086,.23);
        p.hoop(cream,0,.279,0,.111,.023,true);p.ball(wood,.113,.164,.021,.052,.066,.044);
      });
      spin(g,2.2);
    },
    'steam-whistle-display'(){
      stage(p=>{
        p.box(ink,0,.083,0,.77,.165,.49);
        p.cup(brass,0,.39,0,.13,.21,.51);p.cup(gold,0,.68,0,.166,.166,.135);
        p.cup(brass,0,.92,0,.114,.133,.31);p.hoop(ink,0,.830,0,.125,.026,true);
        p.hoop(ink,0,1.073,0,.084,.026,true);
        p.beam(wood,[.11,.31,0],[.43,.45,0],.044);p.ball(clay,.43,.45,0,.078);
      });
      vapour(0,1.12,0,.70);
    },
    'steam-kettle-circle'(){
      stage(p=>{
        p.ball(clay,0,.30,-.09,.32,.255,.283);p.cup(brass,0,.494,-.09,.193,.243,.075);
        p.ball(wood,0,.556,-.09,.056);p.hoop(ink,-.20,.424,-.08,.156,.03);
        p.beam(clay,[.24,.30,-.09],[.43,.43,-.09],.076);
        p.beam(clay,[.43,.43,-.09],[.53,.59,-.09],.060);
        p.hoop(cream,.53,.59,-.09,.046,.018,true);
      });
      for(const [i,x] of [-.45,.40].entries()){
        const g=set(x,0,.234,p=>{
          p.cup(i?blue:c,0,.10,0,.102,.076,.20);
          p.hoop(cream,0,.203,0,.088,.017,true);p.hoop(i?blue:c,.102,.102,.01,.055,.019);
        });
        track(g,(m,t)=>{m.position.x=x*(.87+.13*wave(t*1.6));m.position.y=y+.072*wave(t*1.6);});
      }
      vapour(.53,.64,-.09,.67);
    },
    'tunnel-ventilator'(){
      stage(p=>{
        p.box(base,0,.055,-.05,1.34,.11,.55);
        p.cup(base,0,.64,-.055,.48,.45,.34).rotateX(PI/2);
        p.hoop(brass,0,.64,.132,.442,.052);p.cup(ink,0,.64,.159,.40,.40,.03).rotateX(PI/2);
      });
      const fan=set(0,.64,.21,p=>{
        for(let i=0;i<5;i++){const q=i*tau/5;p.box(ice,.22*cos(q),.22*sin(q),0,.34,.096,.036).rotation.z=q+.26;}
        p.ball(gold,0,0,.041,.111);
      });
      const ribbon=set(.69,.70,.23,p=>{
        for(let i=0;i<5;i++)p.box(i%2?cream:clay,-.073*i,0,.023*i,.079,.128,.042).rotation.z=.10*i;
      });
      track(fan,(m,t)=>m.rotation.z=t*4.4);
      track(ribbon,(m,t)=>{m.rotation.y=.17+.91*wave(t*2.3);m.rotation.z=.24*sin(t*3.1);});
    },
    'pressed-flower-album'(){
      stage(p=>{
        p.box(blue,0,.078,0,1.48,.123,.86);p.box(cream,0,.146,0,1.39,.052,.79);
        for(const [i,x,z] of [[0,-.49,-.153],[1,-.26,.148],[2,.25,-.181],[3,.50,.063],[4,.16,.198]]){
          p.beam(leaf,[x-.055,.179,z+.059],[x,.179,z],.016);petals(p,x,.181,z,[pink,blue,clay,leaf,'#aa75ce'][i],.088);
        }
      });
      const page=set(0,.172,0,p=>{p.box(cream,.344,.019,0,.688,.031,.78);p.box(base,.46,.038,-.15,.18,.015,.065);});
      track(page,(m,t)=>m.rotation.z=.90+1.05*wave(t*.87));
    },
    'laundry-line-pulley'(){clothes(false);},
    'balcony-clothes-lab'(){clothes(true);},
    'mechanical-music-box'(){
      stage(p=>{
        p.box(blue,0,.06,0,1.21,.12,.70);p.box(wood,0,.135,0,1.13,.052,.63);
        for(const x of [-.51,.51])p.box(wood,x,.289,0,.11,.267,.59);
        for(let i=0;i<6;i++)p.beam(ink,[-.37+i*.143,.173,.22],[-.37+i*.143,.201,.43],.026);
      });
      const g=set(0,.34,0,p=>{
        p.cup(brass,0,0,0,.18,.18,.865,12).rotateZ(PI/2);
        for(const x of [-.389,.389])p.hoop(cream,x,0,0,.183,.025).rotation.y=PI/2;
        for(let i=0;i<13;i++){const q=i*1.92;p.ball([pink,ice,leaf,gold][i%4],-.365+i*.061,.197*cos(q),.197*sin(q),.042);}
      });
      track(g,(m,t)=>m.rotation.x=t*2.7);
      for(const [i,x] of [-.31,0,.31].entries()){
        const n=set(x,.52,.18,p=>{const col=[blue,clay,leaf][i];p.ball(col,0,0,0,.065,.047,.034);p.beam(col,[.049,.01,0],[.049,.21,0],.018);});
        track(n,(m,t)=>{const w=wave(t*5.2-i*2);m.position.y=y+.55+.37*w;m.scale.setScalar(.32+.73*w);});
      }
    },
    'street-art-shapes'(){
      stage(p=>{
        p.box(ink,0,.69,-.21,1.77,1.26,.15);p.box(cream,0,.69,-.126,1.68,1.17,.038);
        for(const x of [-.73,.73])p.beam(wood,[x,.02,.11],[x,.55,-.15],.047);
      });
      for(const [i,x,h,col] of [[0,-.49,.91,clay],[1,.37,.83,blue],[2,.08,.43,leaf],[3,.49,.26,'#9b78bf'],[4,-.31,.28,gold]]){
        const g=set(x,h,-.096,p=>{
          if(i%2)p.face(col,[-.26,-.19,0],[.28,-.18,0],[.079,.25,0]);
          else p.ball(col,0,0,0,.241,.228,.024);
        });
        track(g,(m,t)=>{const w=wave(t*.88-i*.48);m.scale.setScalar(.09+.91*w);m.position.y=y+h+.10*(1-w);});
      }
    },
    'magnet-maze'(){
      const path=[[-.57,-.25],[.51,-.25],[.51,-.012],[-.34,-.012],[-.34,.235],[.57,.235]];
      stage(p=>{
        p.box(ink,0,.059,0,1.43,.116,.74);p.box(cream,0,.127,0,1.36,.033,.66);
        for(let i=1;i<path.length;i++)p.beam(i%2?blue:c,[path[i-1][0],.152,path[i-1][1]],[path[i][0],.152,path[i][1]],.030);
        for(const x of [-.39,.27])p.box(base,x,.19,.10,.30,.12,.043);
        p.cup(leaf,.57,.157,.235,.068,.068,.021);
      });
      const g=set(0,.184,0,p=>{
        p.hoop(clay,0,.06,0,.083,.031,true);p.box(clay,0,.06,-.055,.19,.063,.098);
        p.box(cream,-.074,.062,.059,.081,.070,.071);p.box(ice,.074,.062,.059,.081,.070,.071);
      });
      track(g,(m,t)=>{
        const u=wave(t*.97)*(path.length-1),i=Math.min(Math.floor(u),path.length-2),f=u-i;
        m.position.set(path[i][0]+f*(path[i+1][0]-path[i][0]),y+.181,path[i][1]+f*(path[i+1][1]-path[i][1]));
      });
    },
    'rain-gauge-swap'(){
      stage(p=>{
        p.box(ink,0,.066,0,1.38,.131,.51);
        for(const [i,x] of [-.44,0,.44].entries()){
          const h=.98+i*.12;p.cup(ice,x,.129,0,.149,.155,.094);
          for(const d of [-1,1])p.beam(water,[x+d*.126,.17,0],[x+d*.126,h,0],.027);
          p.hoop(ice,x,h,0,.123,.024,true);
          for(let j=0;j<6;j++)p.box(j%2?ink:blue,x+.10,.25+j*.106,.038,.094,.025,.033);
        }
      });
      const gs=trio((p,i)=>{
        p.ball([clay,blue,leaf][i],0,0,0,.106,.082,.104);p.ball(cream,0,.059,.031,.042,.025,.035);
      },.44);
      gs.forEach((g,i)=>track(g,(m,t)=>m.position.y=y+.253+.64*wave(t*1.55-i*.82)));
    },
    'postcard-scanner'(){
      stage(p=>{
        p.box(dark,0,.075,0,1.53,.145,.74);
        for(const [i,x] of [-.44,0,.44].entries()){
          p.box(cream,x,.159,0,.32,.033,.49);p.box([pink,water,leaf][i],x-.064,.181,-.095,.13,.014,.158);
          p.box(gold,x+.091,.184,-.157,.058,.02,.075);
          for(const z of [.045,.151])p.box(blue,x,.18,z,.23,.012,.021);
        }
        for(const x of [-.68,.68])p.cup(ink,x,.29,.25,.055,.075,.53);
        p.beam(base,[-.72,.56,.25],[.72,.56,.25],.048);
      });
      const g=set(0,.57,.25,p=>{
        p.box(c,0,.016,0,.23,.162,.19);p.box(ice,0,-.057,-.058,.17,.055,.102);
        p.beam(ice,[.012,-.058,-.055],[.012,-.406,-.51],.023);p.box(ice,.011,-.398,-.31,.064,.021,.45);
      });
      track(g,(m,t)=>m.position.x=.58*sin(t*1.7));
    },
    'starlight-walk'(){
      const dots=[[-.71,.17],[-.49,-.08],[-.17,.12],[.02,-.16],[.31,-.24],[.60,-.09],[.76,.17]];
      stage(p=>{
        for(let i=1;i<dots.length;i++){
          const [a,b]=dots[i-1],[c,d]=dots[i];
          p.beam(ink,[a,1.04+b,0],[c,1.04+d,0],.042);
          p.beam(ice,[a,1.04+b,.031],[c,1.04+d,.031],.022);
        }
      });
      dots.forEach(([x,h],i)=>{
        const g=set(x,1.04+h,.056,p=>star(p,i%2?cream:gold,i%3?.136:.18));
        track(g,(m,t)=>{m.scale.setScalar(.77+.28*wave(t*2-i*.61));m.rotation.z=.15*sin(t+i);});
      });
    },
    'roll-and-rest-chair'(){
      stage(p=>p.hoop(water,0,.022,0,.71,.027,true));
      const g=set(0,.35,0,p=>{
        p.ball(base,0,.05,0,.37,.093,.33);
        for(const d of [-1,1]){
          p.ball(ice,d*.252,.022,.13,.10,.042,.103);
          p.beam(cream,[d*.259,.22,-.17],[d*.267,.51,-.15],.040);
          p.ball(cream,d*.265,.52,.007,.052,.055,.209);
        }
        p.ball(c,0,.25,.021,.276,.094,.260);
        p.ball(blue,0,.50,-.187,.28,.264,.072).rotation.x=-.16;
        p.ball(cream,0,.61,-.131,.232,.138,.039);
        p.beam(ink,[0,.16,.16],[0,.051,.39],.054);p.box(blue,0,.049,.402,.29,.062,.131);
      });
      track(g,(m,t)=>{m.position.set(.42*sin(t),y+.36+.095*cos(t*2),.35*cos(t));m.rotation.y=.66*sin(t*.93);});
    },
    'comet-post'(){
      stage(p=>{
        p.box(blue,0,.133,-.04,.49,.259,.43);p.ball(c,0,.247,-.04,.243,.152,.205);
        p.box(ink,0,.253,.181,.273,.096,.049);p.box(cream,0,.260,.208,.226,.055,.027);
      });
      const lid=set(0,.369,-.20,p=>p.box(ice,0,0,.149,.468,.057,.313));
      const mail=set(0,.383,0,p=>{p.box(cream,0,.033,0,.253,.058,.208);p.face(pink,[-.094,.063,-.06],[.094,.063,-.06],[0,.063,.061]);});
      const comet=set(0,1.61,0,p=>{p.ball(cream,.29,0,0,.144);
        for(let i=0;i<5;i++)p.ball(i%2?ice:soft,.157-i*.157,0,0,.111-i*.014,.088-i*.010,.070);});
      track(comet,(m,t)=>{const f=cycle(t*.32);m.position.set(-.92+1.94*f,y+1.67-.34*f,.20*sin(f*tau));m.scale.setScalar(.12+.88*sin(f*PI)**.30);});
      track(lid,(m,t)=>m.rotation.x=-1.31*wave(t*.32*tau-PI/2));
      track(mail,(m,t)=>{m.position.y=y+.282+.31*wave(t*.32*tau-PI/2);m.rotation.y=.34*sin(t);});
    },
    'laser-pinball'(){
      stage(p=>{
        for(const x of [-.51,.51])for(const z of [-.36,.36])p.cup(base,x,.155,z,.071,.080,.31);
        p.box(ink,0,.362,0,1.43,.151,.97);p.box(blue,0,.449,0,1.26,.036,.81);
        for(const d of [-1,1]){p.box(cream,d*.656,.51,0,.065,.101,.95);p.box(ice,0,.51,d*.44,1.30,.10,.059);}
        for(const [i,x,z] of [[0,-.34,-.13],[1,.27,-.113],[2,0,.143]]){
          p.cup(dark,x,.509,z,.101,.113,.118);p.hoop([gold,pink,ice][i],x,.58,z,.106,.028,true);
        }
        p.beam(ice,[-.53,.478,-.34],[.53,.478,.34],.016);
      });
      for(const [i,color] of [pink,cream,ice].entries()){
        const g=set(0,.55,0,p=>{p.ball(color,0,0,0,.081);p.ball(cream,-.029,.043,.027,.028);});
        track(g,(m,t)=>{const q=t*(1.4+i*.217)+i*1.71;
          m.position.set(.53*(1-4*abs(cycle(q*.38)-.5)),y+.56+.12*abs(sin(q*3.1)),.34*cos(q*2.2));});
      }
    },
    'airlock-garden'(){
      stage(p=>{
        p.cup(base,0,.096,0,.649,.673,.19,10);p.hoop(ice,0,.205,0,.60,.034,true);p.cup(wood,0,.241,0,.46,.45,.083,9);
        for(let i=0;i<5;i++){const q=i*tau/5,x=.269*cos(q),z=.269*sin(q);
          p.beam(leaf,[x,.29,z],[x,.54,z],.021);petals(p,x,.557,z,[pink,gold,blue,ice,cream][i],.080);}
      });
      for(const d of [-1,1]){
        const g=set(d*.15,.24,0,p=>{
          const r=.54;
          for(const q of [-.66,0,.66])for(let i=0;i<7;i++){
            const a=i*PI/14,b=(i+1)*PI/14, v=a=>[d*r*cos(a)*cos(q),r*sin(a),r*cos(a)*sin(q)];
            p.beam(q?water:ice,v(a),v(b),.021);
          }
        });
        track(g,(m,t)=>{const w=wave(t*1.12);m.position.x=d*(.05+.41*w);m.rotation.z=-d*.64*w;});
      }
    },
    'water-in-low-gravity'(){
      stage(p=>{p.cup(base,0,.062,0,.57,.56,.12);p.hoop(water,0,.127,0,.516,.031,true);p.hoop(ice,0,.129,0,.34,.015,true);});
      for(const [i,d] of [-1,1].entries()){
        const g=set(d*.30,.75,0,p=>{p.ball(i?water:ice,0,0,0,.204,.229,.201);p.ball('#e5fbff',-.06,.104,.144,.054,.046,.038);});
        track(g,(m,t)=>{const w=wave(t*1.55);m.position.set(d*(.125+.33*w),y+.72+.17*sin(t*.86+i*.26),.080*cos(t+i));m.scale.set(1+.14*(1-w),1-.10*(1-w),1);});
      }
    },
  };
  function vapour(x,h,z,up){
    for(let i=0;i<4;i++){
      const g=set(x,h,z,p=>{p.ball('#f5eee1',0,0,0,.113,.082,.086);p.ball(cream,-.072,.027,0,.065,.043,.058);});
      track(g,(m,t)=>{const q=cycle(t*.71+i*.25);m.position.set(x+.19*q+.052*sin(t+i),y+h+up*q,z-.12*q);m.scale.setScalar(.10+1.16*sin(q*PI));});
    }
  }
  function writing(plan){
    stage(p=>{
      p.box(plan?base:wood,0,.042,0,1.49,.082,.783);p.box(plan?'#49719b':cream,0,.093,0,1.40,.027,.73);
      if(plan){
        for(const x of [-.56,-.35,-.14,.07,.28,.49])p.box('#7093b5',x,.111,0,.015,.009,.65);
        for(const z of [-.29,-.15,.01,.17,.33])p.box('#7093b5',0,.111,z,1.28,.009,.015);
        p.hoop(ice,.38,.119,.09,.137,.020,true);p.box(ice,-.49,.117,.22,.25,.016,.064);
      }else{p.cup(blue,-.5,.172,-.25,.076,.087,.148);p.hoop(ink,-.50,.247,-.25,.058,.018,true);}
    });
    const tip=f=>[-.44+.91*f,.151*sin(f*4.4)-.081];
    const tool=set(0,.113,0,p=>{
      p.beam(plan?cream:ink,[0,.021,0],[.251,.56,0],.022);
      if(plan)p.ball(clay,.236,.524,0,.056,.065,.057);
      else p.ball(soft,.189,.432,0,.112,.221,.035).rotation.z=-.44;
    });
    const marks=Array.from({length:8},(_,i)=>set(0,.118,0,p=>{
      const [x,z]=tip(i/8),[a,b]=tip((i+1)/8);p.beam(plan?cream:blue,[x,0,z],[a,0,b],.022);
    }));
    track(tool,(g,t)=>{
      const f=cycle(t*.31),k=Math.min(f*1.28,1),[x,z]=tip(k);
      g.position.set(x,y+.12+(f>.80?.16*wave(t*1.75):0),z);
      marks.forEach((m,i)=>{m.visible=k>=.125+i/8&&f>.05;});
    });
  }
  function petals(p,x,h,z,col,r){
    for(let i=0;i<5;i++){const q=i*tau/5;p.ball(col,x+r*.69*cos(q),h,z+r*.69*sin(q),r*.54,.024,r*.54);}
    p.ball(gold,x,h+.010,z,r*.44,.024,r*.44);
  }
  function clothes(balcony){
    stage(p=>{
      for(const x of [-.94,.94]){
        p.beam(wood,[x,.04,0],[x,1.24,0],.046);p.ball(brass,x,1.257,0,.092);
        if(!balcony)p.hoop(ink,x,1.14,.066,.109,.034);
      }
      p.beam(cream,[-.94,1.17,.067],[.94,1.17,.067],.026);
      if(balcony)for(const h of [.22,.54])p.beam(wood,[-.94,h,.08],[.94,h,.08],.039);
    });
    [-.49,0,.49].forEach((x,i)=>{
      const g=set(x,1.14,.092,p=>{
        const col=[clay,ice,blue][i];p.box(col,0,-.261,0,.31,.506,.037);p.box(cream,0,-.394,.024,.31,.068,.032);
        for(const d of [-1,1])p.box(brass,d*.116,.014,0,.045,.087,.048);
        if(i===1)for(const d of [-1,1])p.box(col,d*.192,-.085,0,.143,.18,.041).rotation.z=d*.39;
      });
      track(g,(m,t)=>{m.position.x=x+(balcony?0:.11*sin(t*1.36));m.rotation.x=.45*sin(t*2+i*.60);});
    });
  }
  const fn=cases[spec.id];
  if(!fn)return false;
  fn();return true;
}
