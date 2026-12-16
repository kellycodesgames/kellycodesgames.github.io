// Checks for the close-up drawing. Run with: node --test games/choreo/src/*.check.js
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { drawCloseupAt } from './art.js';

const ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];
const COSTUMES = ['dress', 'trousers'];
const torsoWidth = svg => {
  const xs = [...svg.match(/class="bodice" d="([^"]+)"/)[1].matchAll(/-?\d+(\.\d+)?/g)].map(m => +m[0]).filter((_, i) => i % 2 === 0);
  return Math.max(...xs) - Math.min(...xs);
};

describe('close-up drawing', () => {
  it('legs are always drawn under the skirt and shirt', () => {
    for (const c of COSTUMES) for (const a of ANGLES) {
      const svg = drawCloseupAt(c, a);
      const lastLeg = svg.lastIndexOf('class="leg');
      assert.ok(lastLeg < svg.indexOf('class="bodice"'), `${c} at ${a}°: leg over shirt`);
      if (c === 'dress') assert.ok(lastLeg < svg.indexOf('class="skirt"'), `${c} at ${a}°: leg over skirt`);
    }
  });
  it('arms are drawn behind the head, so they never cover the face', () => {
    for (const c of COSTUMES) for (const a of ANGLES) {
      const svg = drawCloseupAt(c, a);
      assert.ok(svg.indexOf('class="arms"') < svg.indexOf('class="hair'), `${c} at ${a}°`);
    }
  });
  it('the body keeps some thickness from the side (at least half its front width)', () => {
    for (const c of COSTUMES) {
      assert.ok(torsoWidth(drawCloseupAt(c, 90)) >= torsoWidth(drawCloseupAt(c, 180)) / 2, c);
    }
  });
  it('the face shows from the front and side, not from the back', () => {
    for (const c of COSTUMES) {
      assert.match(drawCloseupAt(c, 180), /class="eye"/);
      assert.match(drawCloseupAt(c, 90), /class="eye"/);
      assert.doesNotMatch(drawCloseupAt(c, 0), /class="face"/);
    }
  });
  it('the lower body turns with the skater (skirt pleats for the dress, legs for trousers)', () => {
    const lower = (c, a) => {
      const svg = drawCloseupAt(c, a);
      return c === 'dress' ? (svg.match(/class="pleat"[^>]*>/g) || []).join('') : (svg.match(/class="leg[^"]*" d="[^"]+"/g) || []).join('');
    };
    for (const c of COSTUMES) {
      for (const [a, b] of [[180, 200], [90, 110], [0, 20]]) {
        assert.ok(lower(c, a).length > 0, `${c} at ${a}°: nothing drawn`);
        assert.notEqual(lower(c, a), lower(c, b), `${c}: no change from ${a}° to ${b}°`);
      }
    }
  });
  it('jump poses: arms out when ready and landing, pulled in when in the air; no blade on the ice mid-air', () => {
    for (const c of COSTUMES) {
      for (const pose of ['ready', 'crouch', 'air', 'land']) {
        const svg = drawCloseupAt(c, 180, { pose });
        assert.match(svg, new RegExp(`data-pose="${pose}"`), `${c} ${pose}`);
        assert.equal((svg.match(/class="arms limb"/g) || []).length, 2, `${c} ${pose}: two arms`);
        assert.equal(/class="blade"/.test(svg), pose !== 'air', `${c} ${pose}: blade on ice`);
      }
      assert.match(drawCloseupAt(c, 180), /data-pose="spin"/, 'spin is the default');
    }
  });
  it('dress has a bun; trousers have short hair that is longer at the back', () => {
    assert.match(drawCloseupAt('dress', 0), /class="bun"/);
    assert.doesNotMatch(drawCloseupAt('trousers', 0), /class="bun"/);
    assert.equal((drawCloseupAt('trousers', 90).match(/class="hair short"/g) || []).length, 2, 'head hair plus hair down the back');
  });
});
