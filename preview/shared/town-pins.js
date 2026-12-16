// The orthographic shot stays the same between eras. Give edge labels a small
// inset without changing the world position or zoom of the scene underneath.
export function townPinLayer(layer, world, view) {
  const pins = [];
  function layout() {
    const width = world.clientWidth;
    for (const {tag, x, z, lift} of pins) {
      const point = view.project(x,z,lift);
      const inset = Math.min(width/2, tag.offsetWidth/2 + 8);
      tag.style.left = Math.max(inset, Math.min(width-inset, point.x)) + 'px';
      tag.style.top = point.y + 'px';
    }
  }
  // ResizeObserver in the view sizes the canvas first and invalidates its camera.
  new ResizeObserver(() => requestAnimationFrame(layout)).observe(world);
  return {
    clear() { pins.length = 0; layer.replaceChildren(); },
    add(x, z, title, lift) {
      const tag = document.createElement('span');
      tag.className = 'pin';
      tag.textContent = title;
      layer.append(tag);
      pins.push({tag,x,z,lift});
    },
    layout,
  };
}
