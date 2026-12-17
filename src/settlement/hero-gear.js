// The save holds only catalog keys. Effects, colors and stats come from game data.
export const gearItems={
  ember:{name:'Sunshard',slot:'weapon',weaponClass:'sword',color:'#ff993b',attack:'nova',effect:'splash',note:'Burst hits nearby foes'},
  briar:{name:'Thornsong',slot:'weapon',weaponClass:'staff',color:'#70f39c',attack:'vine',effect:'drain',note:'Drain life on hit'},
  surf:{name:'Breaker',slot:'weapon',weaponClass:'polearm',color:'#54dfff',attack:'tide',effect:'pierce',note:'Pierce a line of foes'},
  dusk:{name:'Amethyst mantle',slot:'armor',color:'#ab76ff'},
  glade:{name:'Fern mantle',slot:'armor',color:'#31c697'},
  reef:{name:'Coral mantle',slot:'armor',color:'#ff6964'},
};
export const starterWeapons=Object.freeze({
  vale:{name:'Wayfarer Blade',weaponClass:'sword',color:'#87ead7'},
  orla:{name:'Bellguard Maul',weaponClass:'polearm',color:'#ed6a62'},
  rune:{name:'Starwood Staff',weaponClass:'staff',color:'#ad85f9'},
});
const themes={cave:['ember','dusk'],forest:['briar','glade'],beach:['surf','reef']};
const known=id=>typeof id==='string'&&Object.hasOwn(gearItems,id);

export function validateHeroGear(p) {
  const g=p?.gear;
  if(g===undefined)return true; // Prior save
  return !!g && Array.isArray(g.bag) && g.bag.length<=Object.keys(gearItems).length &&
    g.bag.every(known) && new Set(g.bag).size===g.bag.length &&
    ['weapon','armor'].every(k=>g[k]===null||(known(g[k])&&gearItems[g[k]].slot===k&&g.bag.includes(g[k])));
}
export function ensureHeroGear(p) {
  if(!validateHeroGear(p))throw Error('Invalid hero equipment');
  return p.gear??={bag:[],weapon:null,armor:null};
}
export function awardGear(p,id) {
  if(!known(id))return false;
  const g=ensureHeroGear(p);
  if(g.bag.includes(id))return false;
  g.bag.push(id);
  return true;
}
export function equipGear(p,id) {
  if(!known(id)||!p.gear?.bag.includes(id))return false;
  const slot=gearItems[id].slot;
  p.gear[slot]=p.gear[slot]===id?null:id;
  return true;
}
// Seeded per expedition, never on opening the reward panel. Unsuccessful
// rolls and duplicate finds leave the resource chest to the caller.
export function rollGear(seed,theme) {
  let n=2166136261;
  for(const c of theme+':'+seed)n=Math.imul(n^c.charCodeAt(0),16777619);
  n=Math.imul(n^(n>>>16),0x45d9f3b);
  const roll=((n^(n>>>16))>>>0)%100;
  const pair=Object.hasOwn(themes,theme)?themes[theme]:themes.cave;
  return roll<12?pair[0]:roll<24?pair[1]:null;
}
export function gearStats(p) {
  const {weapon=null,armor=null}=p?.gear??{};
  const w=gearItems[weapon];
  return {power:w?2:0,guard:armor?2:0,weapon,armor,weaponClass:w?.weaponClass??null,color:w?.color??'#ffdf82',
    effect:w?.effect??'',attack:w?.attack??'slash'};
}
