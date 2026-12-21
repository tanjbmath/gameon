const query=new URLSearchParams(location.search);
const classic=['classic','slot','profile'].some(k=>query.has(k));
(query.get('coop')==='visit'?import('./realm-coop-guest.js'):classic?import('./main.js'):import('./realm-main.js')).catch(error=>{
  console.error(error);
  document.getElementById('loading-text').textContent='Alderbrook could not load. Please try again.';
  const retry=document.getElementById('load-retry');
  retry.hidden=false;
  retry.onclick=()=>location.reload();
});
