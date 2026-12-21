// Arithmetic generator reused from tanjbmath/kids js/app.js (blob 4a25488727b689327fdd115d945bdab5401638d9).
// The classroom imports the canonical generator; only the Hard setting is exposed.
const ARITHMETIC_LEVELS={ hard:{limit:1000,factor:12,minMultiplier:2} };
function generateArithmeticQuestion(operation, difficulty, used){
  const level = ARITHMETIC_LEVELS[difficulty];
  const isBasic = operation === "addition" || operation === "subtraction";
  const width = (isBasic ? level.limit : level.factor) + 1;
  const minMultiplier = level.minMultiplier ?? 0;
  const multiplierWidth = width - minMultiplier;
  const size = isBasic ? width * (width + 1) / 2 : operation === "division" ? level.factor * width : multiplierWidth * multiplierWidth;
  const start = Math.floor(Math.random() * size);
  const numberUse = Array(width).fill(0), answerUse = Array(width).fill(0);
  if(!isBasic){
    for(const key of used){
      const [mode, first, second] = key.split(":");
      if(mode !== operation) continue;
      const a = Number(first), b = Number(second);
      if(operation === "multiplication"){
        numberUse[a]++;
        numberUse[b]++;
      } else {
        numberUse[b]++;
        answerUse[a / b]++;
      }
    }
  }
  let chosen = null, bestUse = Infinity, tied = 0;
  // Scan a finite set of number combinations, without constructing a bank.
  // Addition/subtraction use a random starting pair. Facts use random ties
  // between the best-balanced unused choices, even with repeated random values.
  for(let offset=0; offset<size; offset++){
    const pair = (start + offset) % size;
    let a, b, answer;
    if(isBasic){
      // Decode a uniformly chosen position in the triangle of valid pairs.
      // Scanning a square of pairs would overproduce questions ending in zero.
      const row = Math.floor((Math.sqrt(8 * pair + 1) - 1) / 2);
      const column = pair - row * (row + 1) / 2;
      a = operation === "addition" ? column : row;
      b = operation === "addition" ? row - column : column;
      answer = operation === "addition" ? row : row - column;
    } else if(operation === "multiplication"){
      a = minMultiplier + Math.floor(pair / multiplierWidth);
      b = minMultiplier + pair % multiplierWidth;
      answer = a * b;
    } else {
      answer = pair % width;
      b = Math.floor(pair / width) + 1;
      a = b * answer;
    }
    // Multiplication facts are identical when the factors change order.
    const key = operation === "multiplication"
      ? operation + ":" + Math.min(a, b) + ":" + Math.max(a, b)
      : operation + ":" + a + ":" + b;
    if(used.has(key)) continue;
    const question = {operation, a, b, answer, key};
    if(isBasic){
      used.add(key);
      return question;
    }
    // Prefer the least-practised numbers, choosing randomly between equal
    // candidates. Count both multiplication factors, including equal factors.
    // For division, balance divisors and whole-number answers independently.
    const use = operation === "multiplication"
      ? numberUse[a] + numberUse[b] + (a === b ? 1 : 0)
      : numberUse[b] + answerUse[answer];
    if(use < bestUse){ bestUse = use; tied = 0; }
    if(use === bestUse && Math.random() * ++tied < 1) chosen = question;
  }
  if(chosen){ used.add(chosen.key); return chosen; }
  throw new Error("No unused arithmetic questions remain for this level.");
}

const operations=['addition','subtraction','multiplication','division'];
const symbols={addition:'+',subtraction:'−',multiplication:'×',division:'÷'};
export function nextHardArithmetic(recent){
  if(recent.size>=16)recent.delete(recent.values().next().value);
  const q=generateArithmeticQuestion(operations[Math.floor(Math.random()*operations.length)],'hard',recent);
  return {...q,tier:'hard',text:q.a+' '+symbols[q.operation]+' '+q.b+' = ?'};
}
