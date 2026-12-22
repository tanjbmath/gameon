export const classroomDesk=room=>room?.fixtures?.deskD?room.fixtures.deskC:room?.fixtures?.deskA;
export function classroomJobTarget(job,site,room,nav){
  const desk=classroomDesk(room);
  if(job?.id!=='classwork'||job.index!==0||site?.kind!=='school'||!desk||!nav)return null;
  const stand={x:desk.x+.19,z:desk.z+desk.d*.5+.53};
  if(!nav.clear(stand))return null;
  return {id:job.id,index:0,total:2,classSeat:true,indoor:true,stand,focus:{x:desk.x,z:desk.z},label:'Sit for arithmetic',spot:'School desk'};
}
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

export const classRoundLength=10,classPassMark=70;
export function newClassRound(questions){
  return {questions,index:0,attempts:0,score:0,resolved:false,done:false};
}
export function answerClassRound(round,value){
  if(!round||round.done||round.resolved||!/^\d{1,4}$/.test(value.trim()))return null;
  const q=round.questions[round.index];
  if(!q)return null;
  const correct=correctClassAnswer(q,value);
  round.attempts++;
  if(!correct&&round.attempts===1)return {retry:true};
  round.resolved=true;
  const points=correct?(round.attempts===1?10:5):0;
  round.score+=points;
  return {correct,points,answer:q.answer};
}
export function advanceClassRound(round){
  if(!round?.resolved||round.done)return null;
  round.index++;
  if(round.index>=classRoundLength){
    round.done=true;
    return {type:'complete',tier:'hard',answered:round.index,score:round.score};
  }
  round.attempts=0;round.resolved=false;
  return {type:'next'};
}
