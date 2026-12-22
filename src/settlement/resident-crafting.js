import {woolCount,woolUnlocked} from './resident-wool.js';
import {avatarGoods,restoreAvatar} from './avatar-profile.js';
import {residentWork} from './resident-jobs.js';
import {forageBag} from './resident-forage.js';
import {personalLand} from './resident-home.js';

export const materials={logs:'Logs',stone:'Stone',planks:'Planks',bricks:'Bricks',cloth:'Cloth',wool:'Wool'};
const recipe=(name,ingredients,output,asset,description,motion='mallet')=>
  Object.freeze({name,ingredients:Object.freeze(ingredients),output:Object.freeze(output),asset,description,motion});
export const craftRecipes=Object.freeze({
  planks:recipe('Wooden planks',{logs:2},{material:'planks',count:1},'woodPlankStack','Use planks to make furniture.','handSaw'),
  bricks:recipe('Stone bricks',{stone:2},{material:'bricks',count:2},'bricks','Use bricks for garden decorations.'),
  wovenCloth:recipe('Woven cloth',{wool:1},{material:'cloth',count:2},'cloth','Use cloth to sew clothes.','stitch'),
  gardenBench:recipe('Handmade garden bench',{planks:12,bricks:4},{item:'built-garden-bench'},'bench','Place it in your garden with Decorate.'),
  cottageStool:recipe('Handmade sitting bench',{planks:8},{item:'built-cottage-stool'},'bench','Place it inside your cottage with Decorate.'),
  cedarTable:recipe('Cedar cottage table',{planks:16,bricks:6},{item:'built-cedar-table'},'craftTable','Place it inside your cottage. The table can hold small decorations.'),
  bookcase:recipe('Cottage bookcase',{planks:14,bricks:5},{item:'built-bookcase'},'craftShelf','Place it inside your cottage. Its top can hold a small decoration.'),
  stonePlanter:recipe('Stone flower planter',{planks:8,bricks:12},{item:'built-stone-planter'},'craftPlanter','Place it outside with Decorate.'),
  keepsakeChest:recipe('Keepsake chest',{planks:16,bricks:8},{item:'built-keepsake-chest'},'craftChest','A decorative chest for your cottage. It does not store items.'),
  alderCap:recipe('Stitched alder cap',{cloth:4},{gear:'stitched-alder-cap'},'cloth','Equip it in Player → Hat.','stitch'),
  workJacket:recipe('Fern work jacket',{cloth:8},{gear:'fern-work-jacket'},'cloth','Equip it in Player → Top.','stitch'),
  trailTrousers:recipe('Copper trail trousers',{cloth:6},{gear:'copper-trail-trousers'},'cloth','Equip it in Player → Trousers.','stitch'),
  riverPack:recipe('River quilt pack',{cloth:7,planks:1},{gear:'river-quilt-pack'},'cloth','Equip it in Player → Cape or pack.','stitch'),
  gardenMarker:recipe('Carved garden marker',{bricks:8},{item:'built-garden-marker'},'waystone','Place it in your garden with Decorate.'),
});
const count=n=>Number.isSafeInteger(n)&&n>=0?n:0;
export function craftingBag(state){
  const p=state.realm?.craftMaterials;
  return {...forageBag(state),planks:count(p?.planks),bricks:count(p?.bricks),cloth:count(p?.cloth),wool:woolCount(state)};
}
export function craftStatus(state,id){
  const recipe=Object.hasOwn(craftRecipes,id)&&craftRecipes[id],home=personalLand(state);
  if(!recipe||!home)return null;
  const bag=craftingBag(state),owned=recipe.output.gear
    ?restoreAvatar(state.avatar).owned.includes(recipe.output.gear)
    :recipe.output.item&&Array.isArray(home.owned)&&home.owned.includes(recipe.output.item);
  const missing=Object.entries(recipe.ingredients).flatMap(([key,qty])=>bag[key]<qty?[[key,qty-bag[key]]]:[]);
  const locked=Boolean((recipe.output.gear||id==='wovenCloth')&&!woolUnlocked(state));
  const full=recipe.output.material&&bag[recipe.output.material]>Number.MAX_SAFE_INTEGER-recipe.output.count;
  return {recipe,bag,owned:Boolean(owned),missing,locked,canCraft:!locked&&!owned&&!missing.length&&!full};
}
// Called only after the owner confirms at their bench. One synchronous
// mutation means a save sees finished ownership and spent ingredients together.
export function craftAtHome(state,id){
  const result=craftStatus(state,id);
  if(!result?.canCraft)return null;
  const {bag,recipe}=result,realm=state.realm,home=realm.residentHome;
  for(const [key,qty] of Object.entries(recipe.ingredients))bag[key]-=qty;
  const {material,count,item,gear}=recipe.output;
  if(material)bag[material]+=count;
  const raw=realm.forage;
  realm.forage={...(raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{}),bag:{logs:bag.logs,stone:bag.stone}};
  realm.craftMaterials={planks:bag.planks,bricks:bag.bricks,cloth:bag.cloth,wool:bag.wool};
  if(item)home.owned=[...(Array.isArray(home.owned)?home.owned:[]),item];
  if(gear&&Object.hasOwn(avatarGoods,gear)){
    const avatar=restoreAvatar(state.avatar);avatar.owned.push(gear);state.avatar=avatar;
  }
  return recipe;
}
export const clothPrice=2;
export function buyCloth(state,quantity){
  if(!state.realm?.residentCreated||!woolUnlocked(state)||![1,5].includes(quantity))return null;
  const purse=residentWork(state),bag=craftingBag(state),cost=clothPrice*quantity;
  if(purse.gold<cost||bag.cloth>Number.MAX_SAFE_INTEGER-quantity)return null;
  purse.gold-=cost;state.realm.craftMaterials={planks:bag.planks,bricks:bag.bricks,cloth:bag.cloth+quantity,wool:bag.wool};
  return {quantity,cost};
}
