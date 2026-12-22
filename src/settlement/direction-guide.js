// A guide must start below the actual control row, including browser
// fullscreen changes, safe-area changes, and text that wraps when zoomed.
export function fitDirectionGuide(root){
  const head=root.querySelector('.pov-head');
  if(!head)return;
  const measure=()=>{
    const size=head.getBoundingClientRect();
    if(size.height)root.style.setProperty('--pov-header-end',Math.ceil(size.bottom)+'px');
  };
  const resize=new ResizeObserver(measure);
  resize.observe(head);
  window.addEventListener('resize',measure,{passive:true});
  measure();
}
