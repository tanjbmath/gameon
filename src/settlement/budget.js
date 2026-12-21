// One contribution per payout, limited independently by what actually arrived.
export const resources=['lumber','gold','stone'];
const contribution={lumber:6,gold:3,stone:4};
const matureGoldShare=.60;

// Protect the first half hour at normal speed. Newer towns ramp gradually,
// and away time and speed boosts cannot bring the higher budget forward.
export const fundingMaturity=s=>Math.max(0,Math.min(1,((s.realm.clock?.active??0)-1800)/3600));

// The old slider selections stay in saves for backwards compatibility.
const townManagedFunding=new WeakSet();
export const useTownFunding=s=>townManagedFunding.add(s);
export const isResidentTown=s=>townManagedFunding.has(s);
export const districtWeight=(s,id)=>townManagedFunding.has(s)?(id==='industry'?30:id==='watch'?20:10):s.realm.budgets[id].weight;

export function payoutFunding(s,source,gross,payouts=1){
  if(!Object.keys(s.realm.budgets).some(id=>districtWeight(s,id)>0))return goods();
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
  const total=Object.keys(budgets).reduce((sum,k)=>sum+districtWeight(s,k),0);
  return total ? districtWeight(s,id)/total : 0;
}

export function receive(s,source,gross,payouts=1) {
  if(isResidentTown(s))return {source,gross:goods(),spent:goods(),kept:goods()};
  const {budgets}=s.realm;
  const active=Object.entries(budgets).filter(([id])=>districtWeight(s,id)>0);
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
