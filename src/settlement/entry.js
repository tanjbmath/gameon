const query=new URLSearchParams(location.search);
const classic=['classic','slot','profile'].some(k=>query.has(k));
if(classic){
  const brand=document.querySelector('.map-loader-brand');
  document.title='Lumvee: Epochs · Alderbrook';
  document.getElementById('settlement').setAttribute('aria-label','Lumvee: Epochs civilisation simulator');
  brand.setAttribute('aria-label','Lumvee: Epochs');
  brand.querySelector('h2 span').textContent='Epochs';
  const picture=document.querySelector('.map-loader-scene');
  picture.querySelector('source').srcset=new URL('../assets/settlement/alderbrook-arrival-wide.webp',import.meta.url).href;
  picture.querySelector('img').src=new URL('../assets/settlement/alderbrook-arrival.webp',import.meta.url).href;
}
(query.get('coop')==='visit'?import('./realm-coop-guest.js'):classic?import('./main.js'):import('./realm-main.js')).catch(error=>{
  console.error(error);
  document.getElementById('loading-text').textContent='Alderbrook could not load. Please try again.';
  const retry=document.getElementById('load-retry');
  retry.hidden=false;
  retry.onclick=()=>location.reload();
});
