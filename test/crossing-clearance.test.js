import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {buildings} from '../src/settlement/definitions.js';
import {crossingFor,crossingClearance} from '../src/settlement/town-moments.js';
import {shipLength,shipLift} from '../src/settlement/crossing-visual.js';
import {elevation} from '../src/settlement/landscape.js';
import {fullReserveTown} from '../preview/reserves/full-town.js';

// Both numbers this test needs are measured from the shipped files rather than
// written down: the hull's height comes out of the ship's own GLB, and every
// building's height comes out of the building's GLB and the size the table fits
// it to. The paths come out of crossingFor. Nothing here is a remembered
// constant, so re-exporting a model or re-tuning a footprint moves the answer.
//
// KNOWN GAP, do not trust this test further than it goes. It measures the
// building's own geometry. It does not measure the district machinery installed
// on top of a building at render time, and that machinery is what sets the real
// number: the Flint Forge's GLB tops out near four, but with its Space-era
// station installed the rendered roof is at 10.75, which is the height that
// made a clearance of ten fly the hull through it. So this test catches a
// clearance set below the buildings, and it catches the sinking regression, but
// it would not on its own have caught that forge clip. Closing the gap needs a
// headless build of the real scene here rather than a GLB read.

const dirs=['settlement','upgrades','industrial','forest','medieval','fernbank','family'];
function glbPath(model){
  for(const dir of dirs){
    const file=new URL(`../src/assets/${dir}/${model}.glb`,import.meta.url);
    if(existsSync(file)) return file;
  }
  return null;
}
// The union of every POSITION accessor's own min/max. Kit models are authored in
// one space, so this is their box; it is also an upper bound if a node ever
// scales a part up, which is the safe direction for a clearance test.
function modelBox(file){
  const bytes=readFileSync(file);
  assert.equal(bytes.readUInt32LE(0),0x46546c67,'not a GLB: '+file.pathname);
  const json=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString('utf8'));
  const box={min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]};
  let accessors=0;
  for(const mesh of json.meshes??[]) for(const primitive of mesh.primitives??[]){
    const accessor=json.accessors[primitive.attributes?.POSITION];
    if(!accessor?.min||!accessor?.max) continue;
    accessors++;
    for(let i=0;i<3;i++){
      box.min[i]=Math.min(box.min[i],accessor.min[i]);
      box.max[i]=Math.max(box.max[i],accessor.max[i]);
    }
  }
  assert.ok(accessors,'no positioned geometry in '+file.pathname);
  const size=[box.max[0]-box.min[0],box.max[1]-box.min[1],box.max[2]-box.min[2]];
  return {size,max:Math.max(...size)};
}

// assetObject fits a model so its longest side is the table's size, and stands
// it on its own base, so a building's world height is size over longest side
// times its own height.
const heights=new Map();
function buildingHeight(kind){
  if(heights.has(kind)) return heights.get(kind);
  const spec=buildings[kind];
  let height=0;
  const file=spec?.model&&glbPath(spec.model);
  if(file) height=modelBox(file).size[1]*(spec.size/modelBox(file).max);
  heights.set(kind,height);
  return height;
}

function shipHull(){
  const box=modelBox(glbPath('spaceship'));
  const scale=shipLength/box.max;
  return {halfHeight:box.size[1]*scale/2,halfWidth:Math.min(box.size[0],box.size[2])*scale/2};
}

test('the hull clears every building on every path the crossing can take',()=>{
  const hull=shipHull();
  assert.ok(hull.halfHeight>0.5&&hull.halfHeight<4,'hull half height: '+hull.halfHeight);
  const state=fullReserveTown(true);
  let checked=0;
  for(let startedAt=20;startedAt<40;startedAt+=0.5){
    for(let ordinal=0;ordinal<8;ordinal++){
      const crossing=crossingFor({kind:'ship',ordinal,startedAt},state);
      if(!crossing) continue;
      for(let i=0;i<=200;i++){
        const t=i/200;
        const x=crossing.from.x+(crossing.to.x-crossing.from.x)*t;
        const z=crossing.from.z+(crossing.to.z-crossing.from.z)*t;
        const hullBottom=elevation(x,z)+crossing.clearance-hull.halfHeight;
        for(const pose of state.buildings){
          const height=buildingHeight(pose.kind);
          if(!height) continue;
          const half=Math.max(buildings[pose.kind].width,buildings[pose.kind].depth)/2;
          if(Math.abs(pose.x-x)>half+hull.halfWidth||Math.abs(pose.z-z)>half+hull.halfWidth) continue;
          checked++;
          const top=elevation(pose.x,pose.z)+height;
          assert.ok(hullBottom>top,
            `${pose.kind} at ${pose.x},${pose.z} tops out at ${top.toFixed(2)} but the hull's underside is at ${hullBottom.toFixed(2)} on the ${Math.round(crossing.angle*180/Math.PI)} degree path`);
        }
      }
    }
  }
  assert.ok(checked>50,'the walk never met a building; the corridor or the paths are wrong: '+checked);
});

test('the ship rides about its own middle, not the crossing root height',()=>{
  // The fault this guards: a world-space box already carries the root's height,
  // so using its centre as a local offset cancels the clearance and draws the
  // hull at ground level. The lift has to be measured with the root taken out.
  const rootY=crossingClearance, localCentre=1.85;
  assert.ok(Math.abs(rootY+shipLift(rootY+localCentre,rootY)+localCentre-rootY)<1e-9,
    'the model centre must land on the crossing root');
  assert.ok(rootY+(-(rootY+localCentre))+localCentre<1,
    'the old formula put the hull at ground level, so this test can fail');
});
