const shapes={
  perch:['#5a9d7f','#e99b62','M18 27C27 7 55 8 66 24c-7 14-38 19-48 3Z','M27 15l9-9 16 6M40 35l6 5 7-8','M35 14v17m11-17v16m9-13v10'],
  minnow:['#ce934e','#f0c874','M18 26c11-7 33-9 49-2-10 8-37 11-49 2Z','M35 20l10-7 7 6','M28 26h28'],
  roach:['#eab0b5','#b35869','M18 26c10-13 32-13 48-4-3 12-30 17-48 4Z','M40 16l7-8 8 9m-8 15 8 7 4-9','M28 29q13 5 28-2'],
  trout:['#e6b563','#91a968','M18 26c11-11 37-14 49-4-2 10-32 15-49 4Z','M30 17l9-8 10 6m7 0 4-5 3 8','M29 22h.6m7-3h.6m8 0h.6m7 3h.6m-21 6h.6m10 1h.6m10-2h.6'],
  bream:['#cf8b57','#dbb86d','M18 26C31 5 57 7 65 23c-5 20-36 22-47 3Z','M36 11l8-7 7 8m-19 23 13 7 6-6','M32 18q11 3 5 12m7-13q10 3 4 12m7-10q6 1 3 7'],
  char:['#6b9ec4','#9dddda','M18 26c12-12 39-16 50-4-2 13-38 18-50 4Z','M34 16l9-9 10 8m-8 18 8 8 8-11','M29 23h.6m8-4h.6m7 7h.6m9-6h.6m-17 10h.6m12 1h.6'],
};
export function riverFishPicture(id){
  const [body,fin,outline,fins,mark]=shapes[id]??shapes.perch;
  const img=document.createElement('img');
  img.alt='';img.width=74;img.height=40;
  img.src='data:image/svg+xml;charset=UTF-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 76 44"><path d="M22 25 5 16l3 10-3 8 17-7M'+fins.slice(1)+'" fill="'+fin+'" stroke="#3b5547" stroke-width="1.5" stroke-linejoin="round"/><path d="'+outline+'" fill="'+body+'" stroke="#3b5547" stroke-width="1.5"/><path d="'+mark+'" fill="none" stroke="#fff4cc" stroke-opacity=".72" stroke-width="2" stroke-linecap="round"/><circle cx="58" cy="21" r="3" fill="#fff4dd"/><circle cx="59" cy="21" r="1.55" fill="#23392e"/></svg>');
  return img;
}
