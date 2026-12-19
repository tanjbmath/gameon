import * as T from 'three';
import {dirtRoadColor,randomSource} from './landscape.js';

// One deterministic terrain texture, created with the terrain. No extra mesh,
// fullscreen pass, transparency layers, or new assets to fetch.
export function paintTownTerrain(ground){
 const geo=ground.geometry, p=geo.getAttribute('position'), color=geo.getAttribute('color');
 const edge=new T.Color('#4d8178'), sunny=new T.Color('#b2c480'), clover=new T.Color('#73996d'), hue=new T.Color();
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i);
  hue.fromBufferAttribute(color,i);
  const outer=T.MathUtils.smoothstep(Math.max(-x-17,x-54,-z-30,z-37),2,23);
  const brush=1+Math.sin(x*.15+z*.23)*.035+Math.sin(x*.65-z*.29)*.02;
  const field=T.MathUtils.smoothstep(Math.sin(x*.13-z*.17)+Math.cos(z*.20),-.85,1.7);
  // Grass only: preserve the sandy shore and gravel bank gradients.
  const grassy=T.MathUtils.smoothstep(hue.g-hue.r,-.01,.08);
  hue.lerp(clover,(.13+.32*field)*grassy)
    .lerp(sunny,(1-outer)*(.27-.13*field)*grassy)
    .lerp(edge,outer*.62*grassy).multiplyScalar(T.MathUtils.lerp(1,brush,grassy));
  color.setXYZ(i,hue.r,hue.g,hue.b);
 }
 color.needsUpdate=true;
 const c=document.createElement('canvas');c.width=c.height=1024;
 const ctx=c.getContext('2d'),rand=randomSource(886701);
 if(!ctx)return;
 ctx.fillStyle='#f8fbf9';ctx.fillRect(0,0,1024,1024);
 for(let i=0;i<2400;i++){
  const x=rand()*1024,y=rand()*1024;
  ctx.fillStyle=i%3===0?'#b7cfbd30':'#e1e5bc38';
  ctx.beginPath();ctx.ellipse(x,y,2+rand()*6,.55+rand()*1.25,-.52,0,Math.PI*2);ctx.fill();
 }
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;ground.material.map=tex;
}

const clamp01=value=>Math.max(0,Math.min(1,value));

export function townArtStrength(daylight, cold, frost){
  return clamp01(daylight)*(1-Math.max(clamp01(cold),clamp01(frost)));
}

export function createTownDaylight(scene,hemi,sun){
  const warmth=new T.Color('#ffeed0'), air=new T.Color('#b6d3c4');
  const daylightSky=new T.Color('#e8f5dc'), cool=new T.Color('#648e88');
  const sand=new T.Color('#cfb888'), originalRoad=new T.Color(dirtRoadColor);
  const hemiSky=hemi.color.clone(), hemiBase=hemi.groundColor.clone();
  const fog=scene.fog, near=fog.near, far=fog.far;
  // Only the original dirt paths match this colour. Preserve the look of
  // paved, paved-in-progress, and era-specific roads.
  const roadColors=scene.children
    .filter(mesh=>mesh.isMesh&&mesh.material?.color?.equals(originalRoad))
    .map(mesh=>mesh.material.color);

  return (daylight,cold,frost)=>{
    const mix=townArtStrength(daylight,cold,frost);
    hemi.color.copy(hemiSky).lerp(daylightSky,mix);
    hemi.groundColor.copy(hemiBase).lerp(cool,mix);
    hemi.intensity*=1-.04*mix;
    sun.color.lerp(warmth,.41*mix);
    sun.intensity*=1+.04*mix;
    fog.near=near+11*mix;
    fog.far=far-28*mix;
    fog.color.lerp(air,.54*mix);
    for(const color of roadColors)color.copy(originalRoad).lerp(sand,.62*mix);
  };
}
