// Touch buttons cannot rely on a click from the second simultaneous finger.
// Keep the native keyboard/mouse click path; suppress only pointer-generated
// clicks already handled by the touch press.
export function bindPOVTouchAction(button,act){
  let handled=false;
  button.addEventListener('pointerdown',event=>{
    handled=event.pointerType==='touch'||event.pointerType==='pen';
    if(!handled||button.disabled||button.hidden||event.button!==0)return;
    event.preventDefault();
    event.stopPropagation();
    act();
  });
  button.addEventListener('click',event=>{
    if(handled&&(event.detail>0||event.pointerType==='touch'||event.pointerType==='pen')){
      handled=false;
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  });
  button.addEventListener('pointercancel',()=>{handled=false;});
}
