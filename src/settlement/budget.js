// One contribution per payout, limited independently by what actually arrived.
export const resources=['lumber','gold','stone'];
export const contribution={lumber:6,gold:3,stone:4};
export const goods=(lumber=0,gold=0,stone=0)=>({lumber,gold,stone});

export function share(s,id) {
  const budgets=s.realm.budgets;
  const total=Object.values(budgets).reduce((sum,b)=>sum+b.weight,0);
  return total ? budgets[id].weight/total : 0;
}

// Use tenths of a percent at the UI boundary. Allocate remainder units to
// the biggest rounding gaps so the tracks and labels always add up to 100%.
const budgetUnits=1000;
function splitUnits(weights,total) {
  const rows=Object.entries(weights);
  const sum=rows.reduce((n,[,weight])=>n+weight,0);
  if(!sum || !total)return Object.fromEntries(rows.map(([id])=>[id,0]));
  const allocations=rows.map(([id,weight])=>{
    const exact=weight*total/sum,units=Math.floor(exact);
    return {id,units,remainder:exact-units};
  });
  const leftover=total-allocations.reduce((n,a)=>n+a.units,0);
  for(const a of [...allocations].sort((a,b)=>b.remainder-a.remainder).slice(0,leftover))a.units++;
  return Object.fromEntries(allocations.map(({id,units})=>[id,units/10]));
}

export function budgetPercents(budgets) {
  return splitUnits(Object.fromEntries(Object.entries(budgets).map(([id,b])=>[id,b.weight])),budgetUnits);
}

export function otherBudgetWeights(budgets,id) {
  return Object.fromEntries(Object.entries(budgets).filter(([key])=>key!==id).map(([key,b])=>[key,b.weight]));
}

export function setBudgetPercent(budgets,id,percent,baseline=otherBudgetWeights(budgets,id)) {
  if(!Object.hasOwn(budgets,id) || !Number.isFinite(percent))return false;
  const wanted=Math.round(Math.max(0,Math.min(100,percent))*10);
  const others=Object.keys(budgets).filter(key=>key!==id);
  if(!others.length)return false;
  let weights=Object.fromEntries(others.map(key=>[key,baseline[key]??0]));
  if(!Object.values(weights).some(Boolean)){
    // From a paused or all-in setup, there is no prior ratio to preserve.
    // Give the remainder to the other districts equally.
    weights=Object.fromEntries(others.map(key=>[key,1]));
  }
  const allocations=splitUnits(weights,budgetUnits-wanted);
  for(const key of others)budgets[key].weight=allocations[key];
  budgets[id].weight=wanted/10;
  return true;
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
