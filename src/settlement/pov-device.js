// iPadOS can report a desktop Mac UA. Only infer iPad in that case if the
// device has a genuine multitouch screen; a Mac trackpad is not one.
export function usesTouchPOV({pointer='',coarse=false,touchPoints=0,mobile=false,agent='',platform=''}={}){
  return pointer==='touch'||pointer==='pen'||coarse||mobile||
    /Android|iPhone|iPad|iPod/i.test(agent)||(/Mac/i.test(platform)&&touchPoints>1);
}
export const showRotatePrompt=({touch,portrait,continued})=>touch&&portrait&&!continued;
