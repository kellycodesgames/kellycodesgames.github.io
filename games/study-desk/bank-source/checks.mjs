// Checks one built problem's shortcut. Returns a list of problems found (empty = fine).
const num = v => (v && typeof v === 'object' && 'value' in v ? v.value : Number(v));
export function checkShortcut(p, answer, options) {
  const s = p.shortcut, out = [];
  if (!s) return out;
  if (!s.note || s.note.length < 15) out.push('shortcut has no explanation');
  if (s.kind === 'math') {
    if (typeof s.check !== 'function') out.push('math shortcut has no check');
    else if (Math.abs(num(s.check()) - num(answer)) > 1e-9) out.push(`shortcut gives ${s.check()}, but the answer is ${answer}`);
  } else if (s.kind === 'estimate') {
    const near = options.filter(o => Math.abs(num(o.value) - s.estimate) <= Math.abs(s.estimate) * (s.within ?? 0.25));
    if (near.length !== 1 || !near[0].correct) out.push(`estimate ${s.estimate} does not single out the answer (near: ${near.map(o => o.text).join(', ') || 'none'})`);
  } else if (s.kind === 'quick-test' || s.kind === 'test-choices') {
    const pass = options.filter(o => s.test(o.value));
    if (pass.length !== 1 || !pass[0].correct) out.push(`${s.kind} passes ${pass.length} choices (${pass.map(o => o.text).join(', ')}), not just the answer`);
  } else out.push(`unknown shortcut kind ${s.kind}`);
  return out;
}
