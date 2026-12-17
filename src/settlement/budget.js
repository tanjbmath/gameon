// One contribution per payout, limited independently by what actually arrived.
export const resources=['lumber','gold','stone'];
export const contribution={lumber:6,gold:3,stone:4};
export const goods=(lumber=0,gold=0,stone=0)=>({lumber,gold,stone});

export function share(s,id) {
  const budgets=s.realm.budgets;
  const total=Object.values(budgets).reduce((sum,b)=>sum+b.weight,0);
  return total ? budgets[id].weight/total : 0;
}

export function receive(s,source,gross,payouts=1) {
  const {budgets}=s.realm;
  const active=Object.entries(budgets).filter(([,b])=>b.weight>0);
  const spent=goods(),kept=goods();
  for(const k of resources) {
    spent[k]=active.length?Math.min(contribution[k]*payouts,gross[k]):0;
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
