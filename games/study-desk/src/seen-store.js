// Remembers which problems have been seen on this device, so Study Desk can avoid repeats.
// Only problem IDs (like "HM042") are stored, in this browser. Nothing about the student is saved.
export const SEEN_KEY = 'studyDesk.seenProblems.v1';
const ID = /^HM\d{3}$/;

export function loadSeen(storage) {
  try {
    const value = JSON.parse(storage?.getItem(SEEN_KEY) ?? '[]');
    return new Set(Array.isArray(value) ? value.filter(id => typeof id === 'string' && ID.test(id)) : []);
  } catch {
    return new Set(); // storage blocked or unreadable: start fresh
  }
}

export function saveSeen(storage, seen) {
  try { storage?.setItem(SEEN_KEY, JSON.stringify([...seen])); } catch { /* storage blocked: keep going without it */ }
}
