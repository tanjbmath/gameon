import {advanceClassRound,answerClassRound,classPassMark,classRoundLength,newClassRound} from './resident-class.js';
import {nextHardArithmetic} from './resident-hard-arithmetic.js';

export function makeClassPanel({ended,completed}){
  const dialog=document.createElement('dialog');
  dialog.id='resident-class';dialog.setAttribute('aria-labelledby','resident-class-title');
  dialog.innerHTML=`<div class="home-heading"><h2 id="resident-class-title">Owlcrest · Hard arithmetic</h2><button type="button" data-close aria-label="Leave class">×</button></div>
    <form><div class="class-count"></div><p id="resident-equation"></p><label>Answer <input inputmode="numeric" pattern="[0-9]+" maxlength="4" autocomplete="off" required></label>
    <button type="submit">Check answer</button><button type="button" data-next hidden>Next question</button><p role="status"></p></form>`;
  document.body.append(dialog);
  const form=dialog.querySelector('form'),input=form.querySelector('input'),next=form.querySelector('[data-next]');
  const submit=form.querySelector('[type=submit]'),count=form.querySelector('.class-count'),equation=form.querySelector('#resident-equation'),status=form.querySelector('[role=status]');
  const recent=new Set();
  let round;
  const paintCount=()=>{count.textContent='Question '+(round.index+1)+'/'+classRoundLength+' · '+round.score+' points';};
  function draw(){
    paintCount();equation.textContent=round.questions[round.index].text;
    input.value='';input.disabled=false;submit.hidden=false;next.hidden=true;
    status.textContent='MiniSTEP · Hard · '+classPassMark+'/100 to pass';
  }
  form.onsubmit=e=>{
    e.preventDefault();
    const result=answerClassRound(round,input.value);if(!result)return;
    if(result.retry){status.textContent='Not quite. Try once more.';input.select();return;}
    status.textContent=result.correct?'Correct! +'+result.points+' points':'The answer is '+result.answer+'.';
    paintCount();
    submit.hidden=true;input.disabled=true;
    next.textContent=round.index+1===classRoundLength?'See results':'Next question';
    next.hidden=false;next.focus();
  };
  next.onclick=async()=>{
    const result=advanceClassRound(round);
    if(result?.type==='next'){draw();input.focus();return;}
    if(result?.type!=='complete')return;
    next.disabled=true;
    const payout=await completed(result);
    next.disabled=false;
    if(!dialog.open||!round?.done)return;
    count.textContent='Class finished';equation.textContent=result.score+'/100';
    status.textContent=payout?.error??(payout?.ready?'You passed! Take your class sheet to the district lead.':payout?'You earned '+payout.wage+' gold.'+(payout.levelUp?' Knowledge reached level '+payout.levelUp.level+'.':''):'No wages this round. Score '+classPassMark+' or higher to get paid.');
    next.textContent='Stand up';next.onclick=()=>dialog.close();next.focus();
  };
  const advance=next.onclick;
  dialog.querySelector('[data-close]').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{round=null;ended();});
  return {dialog,open(){
    if(dialog.open)return false;
    round=newClassRound(Array.from({length:classRoundLength},()=>nextHardArithmetic(recent)));
    next.disabled=false;next.onclick=advance;draw();dialog.showModal();return true;
  }};
}
