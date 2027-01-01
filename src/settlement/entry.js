import './install-app.js';
import {localEntryRoute} from './entry-routing.js';

const route=localEntryRoute(location.search);
if(route.retiredProfile) history.replaceState(history.state,'',`${location.pathname}?${route.search}${location.hash}`);
const classic=route.mode==='classic';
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
(route.mode==='guest'?import('./realm-coop-guest.js'):classic?import('./main.js'):import('./realm-main.js')).catch(error=>{
  console.error(error);
  document.getElementById('loading-text').textContent='Alderbrook could not load. Please try again.';
  const retry=document.getElementById('load-retry');
  retry.hidden=false;
  retry.onclick=()=>location.reload();
});
