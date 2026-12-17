// Original rigid parts for Alderbrook's optional encounters. Forward is +Z.
import {pi,root,block,round,ball,brass,copper,night,mint,glow,ivory,star,
  dark,berry,jade,violet,pink,ice,sides,joint,eye,band,exportModel} from './rigid-parts.mjs';
const save=name=>exportModel(name,'visitors');
const leaf='#95cc41',fern='#286649',cream='#ffde95',teal='#337080',rust='#cc6332';

// Moss Hopper. Tucked spring feet, layered leaf mantle and twin fiddleheads.
ball(root,fern,0,.55,-.1,.66,.55,.71,1);
ball(root,cream,0,.46,.3,.53,.41,.44,1);
ball(root,'#64a441',0,.83,-.18,.71,.44,.69,1);
ball(root,dark,0,.48,.745,.057,.035,.029);
for(const d of sides) {
  const foot=joint('Foot',d,.48,.42,-.17);
  ball(foot,'#60983c',d*.03,-.08,0,.262,.316,.31);
  ball(foot,fern,d*.025,-.31,.22,.23,.122,.36);
  ball(root,leaf,d*.28,.22,.44,.121,.15,.17);
  eye(root,d*.227,.588,.69,.089,dark);
  ball(root,'#ff9271',d*.344,.483,.633,.082,.043,.036);
  const ear=joint('Frond',d,.26,1.08,-.24);
  ball(ear,fern,.10*d,.203,-.035,.088,.32,.089).rotation.z=-.46*d;
  ball(ear,leaf,.24*d,.398,-.041,.181,.272,.132).rotation.z=-.81*d;
  ball(ear,cream,.23*d,.403,.046,.052,.176,.035).rotation.z=-.81*d;
  for(let i=0;i<4;i++) {
    const a=.24+i*.69;
    ball(root,i%2?leaf:'#82bb3d',d*.52*Math.sin(a),.91,.54*Math.cos(a)-.10,.238,.157,.23);
  }
  ball(root,berry,d*.43,1.08,.14,.09,.093,.09);
}
ball(root,leaf,0,1.012,.376,.19,.125,.207);
await save('mossHopper');

// Scrap Golem. Single axle, oversized pauldrons and mismatched salvage.
const wheel=joint('Wheel',1,0,.361,0);
round(wheel,dark,0,0,0,.338,.338,.53,12).rotation.z=pi/2;
for(let i=0;i<10;i++) {
  const a=i*pi/5;
  block(wheel,i%2?'#948f75':'#675545',0,.325*Math.cos(a),.325*Math.sin(a),.57,.07,.103).rotation.x=a;
}
block(root,teal,0,.884,0,.99,.672,.669);
block(root,night,0,.834,.341,.733,.359,.089);
for(let i=-2;i<=2;i++)block(root,i===0?glow:copper,.128*i,.81,.4,.063,.219,.065);
round(root,rust,0,1.39,0,.39,.469,.44,8);
band(root,brass,1.587,.438,.098);
block(root,night,0,1.383,.33,.686,.275,.18);
for(const d of sides) {
  round(wheel,brass,.299*d,0,0,.226,.226,.071,10).rotation.z=pi/2;
  eye(root,d*.153,1.394,.433,.079,ice);
  const arm=joint('Arm',d,.622,1.166,0);
  block(arm,night,d*.12,-.294,.043,.262,.63,.325);
  block(arm,d<0?rust:brass,d*.043,-.018,0,.503,.41,.744).rotation.z=-.16*d;
  for(const x of [-.086,.086])block(arm,night,x+d*.043,-.028,.384,.067,.27,.039).rotation.z=-.41;
  round(arm,teal,d*.139,-.579,.051,.244,.215,.304,8);
  round(arm,copper,d*.139,-.495,.051,.256,.255,.09,8);
  round(root,copper,d*.325,1.393,-.328,.116,.11,d<0?.93:.71,8);
  round(root,brass,d*.325,d<0?1.806:1.682,-.328,.138,.133,.106,8);
}
await save('scrapGolem');

// Spore Floater. Opaque jewel facets and a luminous skirt keep overdraw low.
ball(root,'#524eac',0,.95,0,.595,.578,.544,1);
ball(root,night,0,.919,.336,.456,.324,.255,1);
ball(root,violet,0,1.257,-.08,.674,.525,.655,1);
band(root,mint,1.182,.661,.048);
for(let i=0;i<10;i++) {
  const a=i*pi/5;
  ball(root,i%2?'#7972db':'#a693ff',.568*Math.sin(a),1.304,.553*Math.cos(a)-.036,.213,.141,.204);
}
for(const d of sides) {
  eye(root,d*.151,.938,.562,.083,mint);
  const fin=joint('Fin',d,.401,.824,.01);
  ball(fin,ice,d*.263,0,0,.394,.128,.169).rotation.z=.35*d;
  ball(fin,jade,d*.434,.065,-.069,.184,.074,.137).rotation.z=.35*d;
  for(let i=0;i<2;i++) {
    const tail=joint(i?'Tendril':'Ribbon',d,i?.33:.16,.679,i?-.17:.09);
    const len=i?.39:.568;
    ball(tail,violet,0,-len*.45,0,.069,len*.61,.069);
    ball(tail,i?pink:mint,0,-len,0,.098,.111,.094);
  }
  ball(root,pink,d*.288,1.602,.298,.081,.073,.096);
}
star(root,0,1.528,.538,.14,ivory);
await save('sporeFloater');

// Distinct offerings mark the moment of contact.
round(root,copper,0,.143,0,.315,.223,.266,10);
band(root,brass,.263,.334,.064);
for(let i=0;i<6;i++)ball(root,i%2?berry:'#ac264b',.175*Math.cos(i*pi/3),.33,.175*Math.sin(i*pi/3),.128,.134,.128);
ball(root,berry,0,.439,0,.134,.133,.134);
ball(root,leaf,.088,.536,0,.146,.05,.074).rotation.z=.62;
await save('berries');
round(root,copper,0,.122,0,.282,.282,.18,10);
for(let i=0;i<8;i++)block(root,brass,.291*Math.sin(i*pi/4),.141,.291*Math.cos(i*pi/4),.114,.146,.173).rotation.y=i*pi/4;
band(root,teal,.215,.165,.141);
band(root,ice,.293,.096,.046);
await save('cog');
round(root,night,0,.118,0,.331,.363,.219,10);
band(root,mint,.203,.344,.071);
ball(root,ice,0,.291,0,.205,.318,.211);
for(const d of sides)ball(root,violet,d*.241,.309,0,.088,.23,.229).rotation.z=-.389*d;
await save('beacon');
