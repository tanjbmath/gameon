import {finishers,recovery,windupTime} from './dungeon.js';

// Follow the weapon tip on the KayKit rig. These are the normalized frames
// where each clip reaches forward, measured before any procedural lunge.
export const contactFrames={
  '1H_Melee_Attack_Slice_Diagonal':.40,
  '1H_Melee_Attack_Chop':.56,
  '2H_Melee_Attack_Chop':.50,
  Spellcast_Shoot:.42,
};

export function attackPose(unit) {
  const finisher=unit.charge>0 && finishers[unit.style];
  const move=finisher?finisher[0]:unit.move;
  const left=finisher?unit.charge:unit.windup?.left;
  if(left>0){
    const duration=windupTime(move);
    if(left>duration)return null;
    return {move,prepare:1-left/duration,follow:0};
  }
  if(unit.attack>0)return {move,prepare:1,follow:1-Math.min(1,unit.attack/recovery)};
  return null;
}

export function clipPhase(pose,name) {
  const contact=contactFrames[name]??.5;
  return pose.prepare*contact+pose.follow*(1-contact);
}
