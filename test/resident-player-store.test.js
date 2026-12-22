import {heroGround} from '../src/settlement/hero-pov.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {decodeRealm,newRealm,townLife} from '../src/settlement/realm.js';
import {avatarGoods} from '../src/settlement/avatar-profile.js';
import {createResident,residentLookDefaults} from '../src/settlement/resident-profile.js';
import {homeCatalog,homeDecor,placeHomeDecoration,purchaseHomeDecoration,setUpHome} from '../src/settlement/resident-home.js';
import {buyResidentGear,equipResidentGear,residentGearCatalog} from '../src/settlement/resident-personal-store.js';
import {finishResidentClass,finishResidentStep,residentJobTarget,residentLead,residentShopRank,residentSkills,residentWork,startResidentJob} from '../src/settlement/resident-jobs.js';
import {advanceClassRound,answerClassRound,classRoundLength,newClassRound} from '../src/settlement/resident-class.js';
import {nextHardArithmetic} from '../src/settlement/resident-hard-arithmetic.js';
import {claimVisitWork,recordVisitJob} from '../src/settlement/resident-visit-work.js';

test('a full Hard round uses 10/5/0 scoring; incomplete and under 70 rounds do not pay',()=>{
  const s=newRealm(()=>.4);townLife(s,()=>.4);assert.ok(startResidentJob(s,'classwork',residentLead(s,'education')));
  const history=new Set(),round=newClassRound(Array.from({length:classRoundLength},()=>nextHardArithmetic(history)));
  assert.equal(new Set(round.questions.map(q=>q.key)).size,10);
  assert.equal(finishResidentClass(s,{type:'complete',tier:'hard',answered:9,score:90}),null);
  assert.equal(finishResidentClass(s,{type:'complete',tier:'hard',answered:10,score:65}),null);
  let result;
  for(let i=0;i<classRoundLength;i++){
    const q=round.questions[i],wrong=String(q.answer+1);
    assert.equal(advanceClassRound(round),null);
    if(i>=7)assert.equal(answerClassRound(round,wrong).retry,true);
    answerClassRound(round,String(i===9?q.answer+1:q.answer));
    result=advanceClassRound(round);
  }
  assert.deepEqual(result,{type:'complete',tier:'hard',answered:10,score:80});
  assert.equal(finishResidentClass(s,result)?.wage,0);
  assert.equal(finishResidentClass(s,result),null);
  assert.equal(residentWork(s).gold,0);
  assert.equal(residentWork(s).skills.education,undefined);
  const workNav=heroGround(s),recipient={...workNav.project({x:12,z:-33.5}),name:'Clover',id:residentLead(s,'education')};
  const handoff=residentJobTarget(s,workNav,recipient);
  assert.ok(handoff.handoff);
  assert.equal(finishResidentStep(s,handoff,handoff.stand,workNav,recipient)?.wage,12);
  assert.equal(finishResidentStep(s,handoff,handoff.stand,workNav,recipient),null);

  assert.equal(residentWork(s).skills.education,1);
});

test('the store buys with personal gold; equip and place never buy an item implicitly',()=>{
  const s=newRealm(()=>.4);setUpHome(s);
  assert.ok(createResident(s,'Robin',residentLookDefaults));
  const old=s.gold;residentWork(s).gold=78;
  assert.equal(equipResidentGear(s,'glacier-cap'),false);
  assert.equal(placeHomeDecoration(s,'garden-bench'),false);
  assert.deepEqual(buyResidentGear(s,'glacier-cap'),{paid:40});
  assert.equal(s.avatar.equipped.headwear,'canvas-cap');
  assert.equal(equipResidentGear(s,'glacier-cap'),true);
  assert.equal(s.avatar.equipped.headwear,'glacier-cap');
  assert.ok(avatarGoods[s.avatar.equipped.headwear]);
  assert.deepEqual(purchaseHomeDecoration(s,'garden-bench'),{paid:30});
  assert.deepEqual(homeDecor(s,'garden'),[]);
  assert.ok(placeHomeDecoration(s,'garden-bench'));
  assert.deepEqual(buyResidentGear(s,'glacier-cap'),{paid:0});
  const restored=decodeRealm(JSON.stringify(s));
  assert.equal(residentWork(restored).gold,8);assert.equal(restored.gold,old);
  assert.equal(homeDecor(restored,'garden')[0].id,'garden-bench');
  assert.equal(restored.avatar.equipped.headwear,'glacier-cap');
});

test('guest wages reconcile into the guest save exactly once, never the host save',async()=>{
  const values=new Map(),storage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)};
  const guest=newRealm(()=>.4),host=newRealm(()=>.7);
  const hostBefore=JSON.stringify(host);
  assert.equal((await recordVisitJob('chop',storage,null)).wage,8);
  assert.equal((await recordVisitJob('classwork',storage,null)).wage,12);
  assert.equal(claimVisitWork(guest,storage),20);
  assert.equal(claimVisitWork(guest,storage),0);
  const resumed=decodeRealm(JSON.stringify(guest));
  assert.equal(claimVisitWork(resumed,storage),0);
  assert.equal(residentWork(resumed).gold,20);
  assert.equal(residentWork(resumed).skills.industry,1);
  assert.equal(residentWork(resumed).skills.education,1);
  assert.equal(JSON.stringify(host),hostBefore);
});


test('rare and top items check the lowest skill, block debits, and respect acquired ownership',()=>{
  const s=newRealm(()=>.4);setUpHome(s);createResident(s,'Robin',residentLookDefaults);
  const purse=residentWork(s);purse.gold=400;
  for(const d of Object.keys(residentSkills))purse.skills[d]=80;
  purse.skills.watch=19;
  assert.equal(residentShopRank(s),2,'Watchkeeping is counted among all skills');
  assert.equal(buyResidentGear(s,'moonpoint-hat'),null);
  assert.equal(purchaseHomeDecoration(s,'garden-tree'),null);
  assert.equal(purchaseHomeDecoration(s,'zodiac-pisces'),null);
  assert.equal(purse.gold,400);
  purse.skills.watch=20;
  assert.equal(residentShopRank(s),3);
  assert.deepEqual(buyResidentGear(s,'moonpoint-hat'),{paid:56});
  assert.equal(purchaseHomeDecoration(s,'zodiac-pisces'),null);
  assert.equal(buyResidentGear(s,'parade-waistcoat'),null);
  assert.equal(purchaseHomeDecoration(s,'garden-tree'),null);
  purse.skills.watch=40;
  assert.equal(residentShopRank(s),5);
  assert.equal(buyResidentGear(s,'moonwatch-poncho'),null);
  purse.skills.watch=60;
  assert.equal(residentShopRank(s),7);
  assert.equal(purchaseHomeDecoration(s,'zodiac-pisces'),null);
  purse.skills.watch=80;
  assert.equal(residentShopRank(s),9);
  assert.deepEqual(purchaseHomeDecoration(s,'zodiac-pisces'),{paid:110});
  assert.deepEqual(buyResidentGear(s,'parade-waistcoat'),{paid:110});
  purse.skills.watch=0;
  assert.ok(equipResidentGear(s,'parade-waistcoat'));
  assert.ok(placeHomeDecoration(s,'zodiac-pisces','flowerEast'));
  assert.deepEqual(purchaseHomeDecoration(s,'zodiac-pisces'),{paid:0});
  assert.equal(purse.gold,124);
});


test('shop has 9 starters and at least 12 items at each tier, including six equal-price Zodiac flowers',()=>{
  for(const level of [1,3,5,7,9]){
    const gear=Object.values(residentGearCatalog).filter(item=>item.requires===level);
    const home=Object.values(homeCatalog).filter(item=>!item.storyReward&&(item.requires??1)===level);
    assert.ok(gear.length+home.length,level===1?9:12);
    const flowers=home.filter(item=>item.flower);
    assert.equal(flowers.length,level===1?0:6);
    assert.ok(flowers.every(item=>item.price===110));
    assert.equal(flowers.filter(item=>item.collection==='Chinese Zodiac').length,level===1?0:3);
  }
});
test('visitor mastery, fish and gathered materials are guest-owned and reconciled once',async()=>{
 const {readVisitProfile,recordVisitFish,recordVisitMaterial}=await import('../src/settlement/resident-visit-work.js');
 const {riverFishBook}=await import('../src/settlement/resident-fishing.js');const {forageBag}=await import('../src/settlement/resident-forage.js');
 const values=new Map(),storage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)};
 const guest=newRealm(()=>.4),host=newRealm(()=>.7);residentWork(guest).skills.industry=20;guest.realm.riverRod=1;
 values.set('gameon:alderbrook:1',JSON.stringify(guest));const guestBefore=values.get('gameon:alderbrook:1'),hostBefore=JSON.stringify(host);
 assert.equal(readVisitProfile(storage).work.skills.industry,20);
 assert.equal(await recordVisitJob('joineryOrderLv5',storage,null),null);
 assert.equal((await recordVisitJob('joineryOrder',storage,null)).wage,34);
 assert.equal((await recordVisitJob('weeding',storage,null)).wage,8);
 assert.ok(await recordVisitFish('trout',storage,null));assert.equal(await recordVisitFish('char',storage,null),null);
 assert.ok(await recordVisitFish('perch',storage,null));assert.ok(await recordVisitMaterial('logs',storage,null));assert.ok(await recordVisitMaterial('stone',storage,null));assert.ok(await recordVisitMaterial('wool',storage,null));
 assert.equal(values.get('gameon:alderbrook:1'),guestBefore);assert.equal(JSON.stringify(host),hostBefore);
 assert.equal(claimVisitWork(guest,storage),42);assert.equal(claimVisitWork(guest,storage),0);
 assert.equal(residentWork(guest).skills.industry,21);assert.equal(residentWork(guest).skills.environment,1);
 assert.equal(riverFishBook(guest).find(f=>f.id==='trout').count,1);assert.equal(riverFishBook(guest).find(f=>f.id==='perch').count,1);
 assert.deepEqual(forageBag(guest),{logs:2,stone:1});assert.equal(guest.realm.craftMaterials.wool,1);
 const loaded=decodeRealm(JSON.stringify(guest));assert.equal(claimVisitWork(loaded,storage),0);assert.equal(riverFishBook(loaded).find(f=>f.id==='trout').count,1);assert.deepEqual(forageBag(loaded),{logs:2,stone:1});
});
test('visitor resource cooldown survives reconnect and is separate from claim totals',async()=>{
 const {recordVisitMaterial}=await import('../src/settlement/resident-visit-work.js');
 const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
 assert.ok(await recordVisitMaterial('logs',storage,null,'tree:1:2'));
 assert.equal(await recordVisitMaterial('logs',storage,null,'tree:1:2'),null);
 assert.ok(await recordVisitMaterial('logs',storage,null,'tree:1:3'));
 const guest=newRealm(()=>.4);claimVisitWork(guest,storage);assert.equal(guest.realm.forage.bag.logs,4);
 assert.equal(claimVisitWork(guest,storage),0);
});
