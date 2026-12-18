export const birthdayId = "birthday-2027";
export const sections = ["Your experience", "Design for 2027", "Content", "Last words"];
export const questions: [string, string[]][] = [
  ["Have you received a birthday post from us?", ["Yes", "No", "Not sure"]],
  ["How did it make you feel?", ["Loved it", "Nice", "Neutral", "Didn't care"]],
  ["Rate the overall design", ["1", "2", "3", "4", "5"]],
  ["Which template did you like most?", ["Evening Glow", "Lake Calm", "Where We Learn", "Frontier Nature", "No preference"]],
  ["Which post size do you prefer?", ["4:5 portrait (current)", "1:1 square", "9:16 story size", "Don't mind"]],
  ["Where do you usually see or share these posts?", ["WhatsApp status", "Batch group"]],
  ["What do you think of the backgrounds?", ["Love the dark campus look", "Prefer brighter and lighter", "Want a mix", "Prefer a plain gradient"]],
  ["Is the text easy to read on your phone?", ["Yes", "Message is too small", "Name is too small", "Colors are hard to read"]],
  ["Which style should we use for 2027?", ["Same dark and gold", "Dark with a lighter option", "Bright and colorful", "Minimal and clean"]],
  ["How should we show your photo?", ["Big circle, like now", "Full-width photo", "Photo as the background"]],
  ["Was the message right for you?", ["Perfect", "Too long", "Too generic", "Would like a personal touch"]],
  ["Were your name, photo and batch info shown correctly?", ["Yes", "Something was off"]],
  ["What other posts would you like?", ["Semester start", "Exam wishes", "Results congratulations", "Festivals (Avurudu, Vesak, Christmas)", "Graduation"]],
  ["One thing we should change or add?", []],
  ["Your name", []],
];

export function birthdayAnswers(data: FormData) {
  const answers: Record<string,string|string[]> = {};
  for (const [index, [,options]] of questions.entries()) {
    const number=index+1;
    const key="q"+number;
    const values=data.getAll(key);
    if (!values.length && (number===1 || number===3)) return null;
    if (number!==13 && values.length>1) return null;
    const valid:string[]=[];
    for(const value of values){
      if(typeof value!=="string" || (options.length ? !options.includes(value) : value.length>(number===15?100:500)))return null;
      if(value.trim())valid.push(value.trim());
    }
    if(valid.length)answers[key]=number===13?[...new Set(valid)]:valid[0];
  }
  const correction=data.get("correction");
  if(answers.q12==="Something was off" && correction){
    if(typeof correction!=="string"||correction.length>500)return null;
    answers.correction=correction.trim();
  }
  return answers;
}

