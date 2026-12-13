// Tiny exact-fraction helper so answers like 5/33 are computed exactly, not as rounded decimals.
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
export class Frac {
  constructor(n, d = 1) {
    if (!Number.isInteger(n) || !Number.isInteger(d) || d === 0) throw new Error(`bad fraction ${n}/${d}`);
    const g = gcd(n, d) * Math.sign(d);
    this.n = n / g; this.d = d / g;
  }
  static of(x) { if (x instanceof Frac) return x; if (Number.isInteger(x)) return new Frac(x); const [n, d] = String(x).split('/').map(Number); return new Frac(n, d); }
  add(o) { o = Frac.of(o); return new Frac(this.n * o.d + o.n * this.d, this.d * o.d); }
  sub(o) { o = Frac.of(o); return new Frac(this.n * o.d - o.n * this.d, this.d * o.d); }
  mul(o) { o = Frac.of(o); return new Frac(this.n * o.n, this.d * o.d); }
  div(o) { o = Frac.of(o); return new Frac(this.n * o.d, this.d * o.n); }
  eq(o) { o = Frac.of(o); return this.n === o.n && this.d === o.d; }
  cmp(o) { o = Frac.of(o); return this.n * o.d - o.n * this.d; }
  toString() { return this.d === 1 ? String(this.n) : `${this.n}/${this.d}`; }
  get value() { return this.n / this.d; }
}
export const F = (n, d = 1) => new Frac(n, d);
