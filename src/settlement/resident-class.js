export const classroomDesk=room=>room?.fixtures?.deskD?room.fixtures.deskC:room?.fixtures?.deskA;
export function classroomSeat(site,room,eye,nav){
  const desk=classroomDesk(room);
  if(site?.kind!=='school'||!desk||!eye||!nav)return null;
  const spot={x:desk.x+.19,z:desk.z+desk.d*.5+.53};
  if(Math.hypot(eye.x-spot.x,eye.z-spot.z)>1.25||!nav.clear(spot)||!nav.lineClear(eye,spot))return null;
  return {spot,focus:{x:desk.x,z:desk.z}};
}

export function correctClassAnswer(question,value){
  const input=typeof value==='string'?value.trim():'';
  return question?.tier==='hard'&&/^\d{1,4}$/.test(input)&&Number(input)===question.answer;
}
