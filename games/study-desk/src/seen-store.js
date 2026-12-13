// Remembers which problems have been seen on this device, so Study Desk can avoid repeats.
// Only problem IDs (like "HM042") are stored, in this browser. Nothing about the student is saved.
export const SEEN_KEY = 'studyDesk.seenProblems.v1';
const ID = /^HM\d{3}$/;

// Each version of Study Desk keeps its own list: pass { key, pattern } (the Hunter version uses the defaults).
export function loadSeen(storage, { key = SEEN_KEY, pattern = ID } = {}) {
  try {
    const value = JSON.parse(storage?.getItem(key) ?? '[]');
    return new Set(Array.isArray(value) ? value.filter(id => typeof id === 'string' && pattern.test(id)) : []);
  } catch {
    return new Set(); // storage blocked or unreadable: start fresh
  }
}

export function saveSeen(storage, seen, { key = SEEN_KEY } = {}) {
  try { storage?.setItem(key, JSON.stringify([...seen])); } catch { /* storage blocked: keep going without it */ }
}
