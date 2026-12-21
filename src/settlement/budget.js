// One contribution per payout, limited independently by what actually arrived.
export const resources=['lumber','gold','stone'];
const contribution={lumber:6,gold:3,stone:4};
const matureGoldShare=.60;

// Protect the first half hour at normal speed. Newer towns ramp gradually,
// and away time and speed boosts cannot bring the higher budget forward.
export const fundingMaturity=s=>Math.max(0,Math.min(1,((s.realm.clock?.active??0)-1800)/3600));

export function payoutFunding(s,source,gross,payouts=1){
  if(!Object.values(s.realm.budgets).some(b=>b.weight>0))return goods();
  const base=contribution.gold*payouts;
  // Apply the same scale to one payday and to its equivalent batch of away
  // paydays. Expedition loot keeps its original contribution.
  const extra=source==='dungeon'?0:Math.max(0,gross.gold*matureGoldShare-base)*fundingMaturity(s);
  return goods(Math.min(contribution.lumber*payouts,gross.lumber),
    Math.min(base+extra,gross.gold),Math.min(contribution.stone*payouts,gross.stone));
}
export const goods=(lumber=0,gold=0,stone=0)=>({lumber,gold,stone});

export function share(s,id) {
  const budgets=s.realm.budgets;
  const total=Object.values(budgets).reduce((sum,b)=>sum+b.weight,0);
  return total ? budgets[id].weight/total : 0;
}

export function receive(s,source,gross,payouts=1) {
  const {budgets}=s.realm;
  const active=Object.entries(budgets).filter(([,b])=>b.weight>0);
  const spent=payoutFunding(s,source,gross,payouts),kept=goods();
  for(const k of resources) {
    kept[k]=gross[k]-spent[k];
    s[k]+=kept[k];
  }
  // Retain fractional shares, including tiny allocations. The last district
  // gets the remainder so rounding never creates another unit of resources.
  const remaining={...spent};
  for(const [i,[id,b]] of active.entries()) {
    const fraction=share(s,id);
    for(const k of resources) {
      const portion=i===active.length-1?remaining[k]:Math.min(remaining[k],spent[k]*fraction);
      b.stock[k]+=portion;
      remaining[k]-=portion;
    }
  }
  const receipt={source,gross,spent,kept};
  if(source!=='idle')s.realm[source==='work'?'payday':'windfall']=receipt;
  return receipt;
}
