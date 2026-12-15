/** Small fallbacks so the app also runs on older phones (iOS 13 to 15, older Android browsers). */
/* eslint-disable @typescript-eslint/no-explicit-any */
const A = Array.prototype as any;
if (!A.at) A.at = function (this: unknown[], i: number) { const n = Math.trunc(i) || 0; return this[n < 0 ? this.length + n : n]; };
const S = String.prototype as any;
if (!S.replaceAll) S.replaceAll = function (this: string, a: string, b: string) { return this.split(a).join(b); };
const g = globalThis as any;
if (!g.structuredClone) g.structuredClone = (x: unknown) => JSON.parse(JSON.stringify(x));
export {};
