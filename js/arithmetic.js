function decodeDeclet(declet) {
  const p = (declet >> 9) & 1;
  const q = (declet >> 8) & 1;
  const r = (declet >> 7) & 1;
  const s = (declet >> 6) & 1;
  const t = (declet >> 5) & 1;
  const u = (declet >> 4) & 1;
  const v = (declet >> 3) & 1;
  const w = (declet >> 2) & 1;
  const x = (declet >> 1) & 1;
  const y = declet & 1;
 
  function small(a, b, c) {
    return a * 4 + b * 2 + c;
  }
  function big(a) {
    return 8 + a;
  }
 
  if (v === 0) {
    return [small(p, q, r), small(s, t, u), small(w, x, y)];
  }
  if (w === 0 && x === 0) {
    return [small(p, q, r), small(s, t, u), big(y)];
  }
  if (w === 0 && x === 1) {
    return [small(p, q, r), big(u), small(s, t, y)];
  }
  if (w === 1 && x === 0) {
    return [big(r), small(s, t, u), small(p, q, y)];
  }
  // from here v, w, x are all 1
  if (s === 0 && t === 0) {
    return [big(r), big(u), small(p, q, y)];
  }
  if (s === 0 && t === 1) {
    return [big(r), small(p, q, u), big(y)];
  }
  if (s === 1 && t === 0) {
    return [small(p, q, r), big(u), big(y)];
  }
  return [big(r), big(u), big(y)];
}