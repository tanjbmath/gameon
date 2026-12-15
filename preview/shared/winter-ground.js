import {Color, MathUtils} from 'three';
import {riverAt, riverHalfWidth, shoreline} from '../../src/settlement/definitions.js';
import {roadDistance} from '../../src/settlement/layout.js';

// Cold shadows and softer windblown banks belong to the terrain itself. Blend
// across vertices instead of laying a second, flat layer over the landscape.
const frost = new Color('#a6b5aa');
const snowShade = new Color('#c3d6e4');
const snowLight = new Color('#f9fdff');
const mix = MathUtils.smoothstep;
export function dressWinterGround(ground) {
  const {position, color} = ground.geometry.attributes;
  const surface = new Color(), drift = new Color();
  for (let i=0; i<position.count; i++) {
    const x=position.getX(i), z=position.getZ(i), y=position.getY(i);
    const bank=Math.abs(x-riverAt(z))-riverHalfWidth(z);
    const road=roadDistance(x,z);
    const dry=mix(bank,.35,1.55)*(1-mix(z,shoreline(x)-2,shoreline(x)-.4));
    const verge=mix(road,.92,3.4);
    const sweeps=.52 + .24*Math.sin(x*.33+z*.17) + .17*Math.cos(z*.49-x*.23)
      + .12*Math.sin(x*.96+z*.73);
    const pockets=mix(sweeps,.47,.69);
    const ridge=mix(y,.9,5.5);
    const riverbank=mix(bank,.55,2.2)*(1-mix(bank,3.1,6.8));
    const amount=Math.min(1, pockets*.99+ridge*.38+riverbank*.39)*dry*verge;
    surface.fromBufferAttribute(color,i).lerp(frost,.3*dry*verge);
    drift.copy(snowShade).lerp(snowLight, .4 + .5*pockets);
    surface.lerp(drift,amount*.98);
    color.setXYZ(i,surface.r,surface.g,surface.b);
  }
  color.needsUpdate=true;
}

// The alternative winter treatment is for local review only. No gameplay page
// imports it, and the normal season palette is unchanged in every other season.
export function winterGroundOptions(state) {
  // The era galleries show each season at its settled look, independently of
  // the fixture's short clock for daytime, reviews and running events.
  return state.season==='winter'
    ? {dressGround:dressWinterGround, groundReviewTint:'#c5d3dc', settledSeason:true}
    : {settledSeason:true};
}
