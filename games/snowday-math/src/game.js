// Pure game rules: no page, real clock, storage, or network dependencies.
export function questionPool(max = 12) {
  if (![12, 20, 30].includes(max)) throw new RangeError('Choose a range of 12, 20, or 30.');
  return Array.from({ length: max + 1 }, (_, base) => [
    { id: `square-${base}`, kind: 'square', base, value: base, answer: base * base,
      prompt: `${base}²`, explanation: `${base} × ${base} = ${base * base}.` },
    { id: `root-${base}`, kind: 'root', base, value: base * base, answer: base,
      prompt: `√${base * base}`, explanation: `${base} × ${base} = ${base * base}, so √${base * base} = ${base}.` },
  ]).flat();
}

function shuffle(items, random) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function makeRound(max = 12, random = Math.random) {
  const pool = questionPool(max);
  // Five of each kind guarantees a mix, even with unusual random sequences.
  return shuffle(['square', 'root'].flatMap(kind =>
    shuffle(pool.filter(q => q.kind === kind), random).slice(0, 5)), random);
}

export function parseAnswer(input) {
  const text = String(input).trim();
  if (!/^\d+$/.test(text)) return null;
  const answer = Number(text);
  return Number.isSafeInteger(answer) ? answer : null;
}

export function createSession(questions, { now = 0, durationMs = null } = {}) {
  if (!questions.length) throw new RangeError('A round needs at least one question.');
  return {
    questions: questions.map(q => ({ ...q })), records: [], index: 0,
    status: 'question', questionStartedAt: now,
    deadline: durationMs === null ? null : now + durationMs, expired: false,
  };
}

export function expireSession(session, now) {
  if (session.status === 'done' || session.deadline === null || now < session.deadline) return false;
  session.status = 'done';
  session.expired = true;
  return true;
}

export function submitAnswer(session, input, now) {
  if (expireSession(session, now)) return { accepted: false, reason: 'expired' };
  if (session.status !== 'question') return { accepted: false, reason: 'locked' };
  const answer = parseAnswer(input);
  if (answer === null) return { accepted: false, reason: 'invalid' };
  const question = session.questions[session.index];
  const record = { question, answer, correct: answer === question.answer,
    elapsedMs: Math.max(0, now - session.questionStartedAt) };
  session.records.push(record);
  session.status = 'feedback';
  return { accepted: true, ...record };
}

export function nextQuestion(session, now) {
  if (expireSession(session, now) || session.status !== 'feedback') return false;
  if (session.index + 1 === session.questions.length) {
    session.status = 'done';
  } else {
    session.index++;
    session.status = 'question';
    session.questionStartedAt = now;
  }
  return true;
}

export function summary(session) {
  const answered = session.records.length;
  const correct = session.records.filter(r => r.correct).length;
  return { answered, correct, unanswered: session.questions.length - answered,
    accuracy: answered ? Math.round(correct / answered * 100) : null,
    meanMs: answered ? session.records.reduce((sum, r) => sum + r.elapsedMs, 0) / answered : null };
}

export function retryQuestions(session) {
  return session.records.filter(r => !r.correct).map(r => ({ ...r.question }));
}
