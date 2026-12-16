import * as THREE from 'three';

const matte = color => new THREE.MeshStandardMaterial({color,roughness:.85});
function add(group,geometry,material,x=0,y=0,z=0) {
  const mesh = new THREE.Mesh(geometry,material);
  mesh.position.set(x,y,z);
  group.add(mesh);
  return mesh;
}

// A woven basket with a distinct silhouette and a forward-facing entrance,
// rather than an ordinary inventory bucket. The keeper has a smaller copy.
export function makeSkep() {
  const group=new THREE.Group();
  const straw=matte('#dc9a41'), edge=matte('#b57733'), dark=matte('#483323');
  const silhouette=[[0,.06],[.48,.06],[.52,.16],[.53,.34],[.50,.51],[.43,.67],
    [.32,.81],[.19,.9],[0,.94]].map(([x,y])=>new THREE.Vector2(x,y));
  add(group,new THREE.LatheGeometry(silhouette,16),straw);
  const geometry=new THREE.TorusGeometry(1,.035,4,16);
  for(const [r,y] of [[.49,.14],[.53,.27],[.51,.41],[.47,.54],[.405,.665],[.31,.78],[.20,.875]]) {
    const band=add(group,geometry,edge,0,y);
    band.rotation.x=Math.PI/2;
    band.scale.set(r,r,.46);
  }
  const entry=add(group,new THREE.CircleGeometry(.15,12),dark,0,.25,.53);
  entry.scale.y=.74;
  return group;
}

export function makeCareStation() {
  const group=new THREE.Group();
  const wood=matte('#ad805b'), green=matte('#277d72'), light=matte('#fff0ce');
  const board=new THREE.BoxGeometry(1.26,.10,.58);
  const leg=new THREE.BoxGeometry(.12,.58,.13);
  for(const x of [-.52,.52]) for (const z of [-.22,.22]) add(group,leg,wood,x,.29,z);
  add(group,board,wood,0,.61);
  add(group,new THREE.BoxGeometry(.51,.28,.40),light,-.35,.78,0);
  add(group,new THREE.BoxGeometry(.39,.34,.38),green,.29,.82,.025);
  // A simple mint-and-cream care kit, no warning colors or sick characters.
  add(group,new THREE.BoxGeometry(.22,.065,.035),light,.29,.84,.22);
  add(group,new THREE.BoxGeometry(.067,.22,.035),light,.29,.84,.22);
  for(const x of [-.48,.48]) add(group,new THREE.BoxGeometry(.072,.83,.072),wood,x,1.07,-.255);
  const top=add(group,new THREE.BoxGeometry(1.39,.084,.75),green,0,1.48,-.058);
  top.rotation.x=.10;
  // The small front of the kit sits below the camera's reading line; repeat
  // its mark on the canopy so players can spot the station from above.
  for(const [width,depth] of [[.53,.126],[.126,.38]]){
    const mark=add(group,new THREE.BoxGeometry(width,.026,depth),light,0,1.536,-.058);
    mark.rotation.x=.10;
  }
  add(group,new THREE.BoxGeometry(1.35,.15,.045),light,0,1.42,.322);
  return group;
}

// The same shallow ground gets a dusty crust, then small connected wet
// patches. The 3D parcels and crop growth stay untouched.
export function makeFieldCareGround() {
  const dry=new THREE.Group(), wet=new THREE.Group();
  const patch = (parent, color, x, z, rx, rz, angle, lift=0) => {
    const mesh=add(parent,new THREE.CircleGeometry(1,7),
      new THREE.MeshStandardMaterial({color,transparent:true,opacity:.79,depthWrite:false}),
      x,.095+lift,z);
    mesh.rotation.x=-Math.PI/2;
    mesh.rotation.z=angle;
    mesh.scale.set(rx,rz,1);
  };
  for(const [x,z,rx,rz,angle] of [[-.82,-.16,1.21,.64,.2],[.52,.3,.92,.49,-.3],[-1.95,.15,.59,.52,.44]]) {
    patch(dry,'#bc8f51',x,z,rx,rz,angle);
    patch(wet,'#746348',x,z,rx,rz,angle);
  }
  for(const [x,z,rx,rz,angle] of [[-.66,-.03,.87,.30,.2],[.67,.38,.58,.23,-.25]]) {
    patch(wet,'#65bbc3',x,z,rx,rz,angle,.014);
  }
  const crackColor = new THREE.MeshBasicMaterial({color:'#987348',side:THREE.DoubleSide});
  const traces=[];
  for(const path of [[[-1.97,.2],[-1.53,-.01],[-1.22,.14],[-.73,-.2],[-.39,-.04],[-.12,.27]],
    [[-1.22,.14],[-1.16,.36],[-.87,.39]], [[.23,.12],[.48,.37],[.81,.29],[1.13,.43]]]){
    for(let i=1;i<path.length;i++){
      const [x,z]=path[i-1], [nx,nz]=path[i], l=Math.hypot(nx-x,nz-z);
      const dx=(nz-z)/l*.023, dz=(x-nx)/l*.023, y=.105;
      traces.push(x-dx,y,z-dz,x+dx,y,z+dz,nx+dx,y,nz+dz,
        x-dx,y,z-dz,nx+dx,y,nz+dz,nx-dx,y,nz-dz);
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(traces,3));
  add(dry,geometry,crackColor);
  dry.position.set(-.8,.035,1.0);
  wet.position.copy(dry.position);
  return {dry,wet};
}

// A patched workshop frontage: the tool boards first go back on the rack;
// when the rack is whole, the lamp and a stack of freshly cut boards take over.
export function makeWorkshopRecovery() {
  const group=new THREE.Group(), repairs=new THREE.Group(), open=new THREE.Group();
  const wood=matte('#8c593d'), newWood=matte('#d9a16b'), teal=matte('#43736e');
  const metal=matte('#495a5b'), brass=matte('#c5934a');
  const glow=new THREE.MeshStandardMaterial({color:'#ffca71',emissive:'#f1a64c',emissiveIntensity:.58,roughness:.67});
  const box=(parent,material,w,h,d,x,y,z)=>add(parent,new THREE.BoxGeometry(w,h,d),material,x,y,z);
  group.add(repairs,open);
  for(const x of [-.67,.67]){
    for(const z of [-.26,.24])box(group,wood,.14,.58,.14,x,.29,z);
    box(group,teal,.10,.66,.11,x,.87,-.31);
  }
  box(group,wood,1.58,.10,.65,0,.61,.01);
  box(group,teal,1.68,.14,.13,0,1.23,-.32);
  box(group,brass,1.45,.049,.08,0,1.14,-.29);
  const boards=[];
  for(const [i,x] of [-.45,-.21,.03,.27,.51].entries()){
    const node=box(group,i%2?newWood:wood,.207,.50,.075,x,.88,-.287);
    boards.push(node);
    box(group,brass,.034,.036,.025,x,1.04,-.239);
  }
  for(const [i,x] of [-.51,-.19,.15].entries()){
    const board=box(repairs,i%2?wood:newWood,.29,.059,.57,x,.695+i*.022,.09);
    board.rotation.y=(i-1)*.29;
  }
  for(let i=0;i<4;i++){
    const plank=box(open,i%2?wood:newWood,.61,.057,.105,-.37,.68+Math.floor(i/2)*.064,.073+(i%2)*.15);
    plank.rotation.y=(i%2)*.05;
  }
  box(open,teal,.30,.26,.21,.44,.77,.133);
  box(open,glow,.21,.16,.155,.44,.798,.169);
  for(const h of [.68,.89])box(open,metal,.34,.052,.25,.44,h,.133);
  const warm=new THREE.PointLight('#ffc46c',0,2.8,2);
  warm.position.set(.43,1.07,.47);
  open.add(warm);
  return {group,repairs,open,boards,warm};
}
