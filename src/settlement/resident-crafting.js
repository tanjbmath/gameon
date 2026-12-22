import {forageBag} from './resident-forage.js';
import {personalLand} from './resident-home.js';

export const materials={logs:'Logs',stone:'Stone',planks:'Planks',bricks:'Bricks'};
const recipe=(name,ingredients,output,asset,description,motion='mallet')=>
  Object.freeze({name,ingredients:Object.freeze(ingredients),output:Object.freeze(output),asset,description,motion});
export const craftRecipes=Object.freeze({
  planks:recipe('Wooden planks',{logs:2},{material:'planks',count:1},'woodPlankStack','Use planks to make furniture.','handSaw'),
  bricks:recipe('Stone bricks',{stone:2},{material:'bricks',count:2},'bricks','Use bricks for garden decorations.'),
  gardenBench:recipe('Handmade garden bench',{planks:12,bricks:4},{item:'built-garden-bench'},'bench','Place it in your garden with Decorate.'),
  cottageStool:recipe('Handmade sitting bench',{planks:8},{item:'built-cottage-stool'},'bench','Place it inside your cottage with Decorate.'),
  gardenMarker:recipe('Carved garden marker',{bricks:8},{item:'built-garden-marker'},'waystone','Place it in your garden with Decorate.'),
});
const count=n=>Number.isSafeInteger(n)&&n>=0?n:0;
export function craftingBag(state){
  const p=state.realm?.craftMaterials;
  return {...forageBag(state),planks:count(p?.planks),bricks:count(p?.bricks)};
}
export function craftStatus(state,id){
  const recipe=Object.hasOwn(craftRecipes,id)&&craftRecipes[id],home=personalLand(state);
  if(!recipe||!home)return null;
  const bag=craftingBag(state),owned=recipe.output.item&&Array.isArray(home.owned)&&home.owned.includes(recipe.output.item);
  const missing=Object.entries(recipe.ingredients).flatMap(([key,qty])=>bag[key]<qty?[[key,qty-bag[key]]]:[]);
  const full=recipe.output.material&&bag[recipe.output.material]>Number.MAX_SAFE_INTEGER-recipe.output.count;
  return {recipe,bag,owned:Boolean(owned),missing,canCraft:!owned&&!missing.length&&!full};
}
// Called only after the owner confirms at their bench. One synchronous
// mutation means a save sees finished ownership and spent ingredients together.
export function craftAtHome(state,id){
  const result=craftStatus(state,id);
  if(!result?.canCraft)return null;
  const {bag,recipe}=result,realm=state.realm,home=realm.residentHome;
  for(const [key,qty] of Object.entries(recipe.ingredients))bag[key]-=qty;
  const {material,count,item}=recipe.output;
  if(material)bag[material]+=count;
  const raw=realm.forage;
  realm.forage={...(raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{}),bag:{logs:bag.logs,stone:bag.stone}};
  realm.craftMaterials={planks:bag.planks,bricks:bag.bricks};
  if(item)home.owned=[...(Array.isArray(home.owned)?home.owned:[]),item];
  return recipe;
}
