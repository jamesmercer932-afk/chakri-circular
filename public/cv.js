// Turns a CV file into plain text inside the visitor's browser. The file is never sent anywhere.
// Throws Error('cv_scan' | 'cv_locked' | 'cv_type' | 'cv_bad').
const latin = b => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return s; };
const MAX_OUT = 60e6; // stops a small file from unpacking into something huge
async function inflate(bytes, format) {
  const ds = new DecompressionStream(format), w = ds.writable.getWriter(), r = ds.readable.getReader(), out = [];
  w.write(bytes).catch(() => {}); w.close().catch(() => {});
  let size = 0;
  // Stray bytes after the data make the stream fail at the end. What was already unpacked is still good.
  try { for (;;) { const { done, value } = await r.read(); if (done) break; out.push(value); if ((size += value.length) > MAX_OUT) break; } } catch {}
  const all = new Uint8Array(size); let at = 0;
  for (const c of out) { all.set(c, at); at += c.length; }
  return all;
}

export async function readCV(file) {
  const b = new Uint8Array(await file.arrayBuffer()), head = latin(b.subarray(0, 1024));
  let s;
  if (head.includes('%PDF-')) s = await pdfText(b);
  else if (head.startsWith('PK\x03\x04')) s = await docxText(b);
  else if (head.startsWith('\x89PNG') || head.startsWith('\xff\xd8\xff') || head.startsWith('RIFF')) throw new Error('cv_scan');
  else if (/\.txt$/i.test(file.name ?? '')) s = new TextDecoder().decode(b);
  else throw new Error('cv_type');
  s = s.normalize('NFKC').replace(/[ \t ]+/g, ' ').replace(/ *\n\s*/g, '\n').trim();
  if ((s.match(/\p{L}/gu) ?? []).length < 40) throw new Error('cv_scan');
  return s;
}

/* Word (.docx) */
export async function docxText(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.length);
  let e = b.length - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('cv_bad');
  let at = v.getUint32(e + 16, true);
  for (let n = v.getUint16(e + 10, true); n-- && v.getUint32(at, true) === 0x02014b50;) {
    const len = v.getUint16(at + 28, true);
    if (latin(b.subarray(at + 46, at + 46 + len)) === 'word/document.xml') {
      const local = v.getUint32(at + 42, true), from = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true);
      const raw = b.subarray(from, from + v.getUint32(at + 20, true));
      const xml = new TextDecoder().decode(v.getUint16(at + 10, true) === 8 ? await inflate(raw, 'deflate-raw') : raw);
      return xml.replace(/<w:(tab|br|cr)\b[^>]*>/g, m => (m.includes('tab') ? ' ' : '\n')).replace(/<\/w:p>/g, '\n').replace(/<\/w:tc>/g, ' ').replace(/<[^>]+>/g, '')
        .replace(/&(lt|gt|quot|apos|amp|#\d+|#x[\da-f]+);/gi, (_, c) => ({ lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' })[c] ?? String.fromCodePoint(parseInt(c.replace(/^#x?/i, ''), /^#x/i.test(c) ? 16 : 10)));
    }
    at += 46 + len + v.getUint16(at + 30, true) + v.getUint16(at + 32, true);
  }
  throw new Error('cv_type');
}

/* PDF: enough of the format to pull out text in reading order */
class Name { constructor(n) { this.n = n; } }
class Ref { constructor(n) { this.n = n; } }
class Op { constructor(n) { this.n = n; } }
const END = new Op(''), WS = /[\s\0]/, STOP = /[\s\0()<>[\]{}/%]/;
class Reader {
  constructor(s, i = 0) { this.s = s; this.i = i; }
  skip() { const { s } = this; for (;;) { if (this.i < s.length && WS.test(s[this.i])) this.i++; else if (s[this.i] === '%') { while (this.i < s.length && !/[\r\n]/.test(s[this.i])) this.i++; } else return; } }
  next(depth = 0) {
    this.skip();
    const { s } = this, c = s[this.i];
    if (c === undefined || depth > 60) return END;
    if (c === '/') { let j = ++this.i; while (j < s.length && !STOP.test(s[j])) j++; const n = s.slice(this.i, j); this.i = j; return new Name(n.replace(/#([\da-f]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))); }
    if (c === '(') return this.string();
    if (c === '<' && s[this.i + 1] === '<') {
      this.i += 2; const d = {};
      for (;;) { const k = this.next(depth + 1); if (!(k instanceof Name)) return d; const v = this.next(depth + 1); if (v instanceof Op) return d; d[k.n] = v; }
    }
    if (c === '<') { const j = s.indexOf('>', this.i), h = s.slice(this.i + 1, j < 0 ? undefined : j).replace(/[^\da-f]/gi, ''); this.i = j < 0 ? s.length : j + 1; return (h.length % 2 ? h + '0' : h).replace(/../g, x => String.fromCharCode(parseInt(x, 16))); }
    if (c === '[') { this.i++; const a = []; for (;;) { const v = this.next(depth + 1); if (v instanceof Op) { if (v === END || v.n === ']') return a; continue; } a.push(v); } }
    if (c === '>' && s[this.i + 1] === '>') { this.i += 2; return new Op('>>'); }
    if (/[\])>{}]/.test(c)) { this.i++; return new Op(c); }
    let j = this.i; while (j < s.length && !STOP.test(s[j])) j++;
    const w = s.slice(this.i, j); this.i = j;
    if (/^[+-]?[\d.]/.test(w)) {
      const m = /^\d+$/.test(w) && /^\s+\d+\s+R(?![\w])/.exec(s.slice(j, j + 24));
      if (m) { this.i += m[0].length; return new Ref(+w); }
      return parseFloat(w) || 0;
    }
    return w === 'true' ? true : w === 'false' ? false : w === 'null' ? null : new Op(w);
  }
  string() {
    const { s } = this; let out = '', depth = 1; this.i++;
    while (this.i < s.length) {
      let c = s[this.i++];
      if (c === '\\') {
        c = s[this.i++];
        const oct = /^[0-7]{1,3}/.exec(s.slice(this.i - 1, this.i + 2));
        if (oct) { out += String.fromCharCode(parseInt(oct[0], 8) & 255); this.i += oct[0].length - 1; }
        else if (c === '\r') { if (s[this.i] === '\n') this.i++; } else if (c !== '\n') out += { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f' }[c] ?? c;
        continue;
      }
      if (c === '(') depth++; else if (c === ')' && !--depth) break;
      out += c;
    }
    return out;
  }
}
const mul = (a, b) => [a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3], a[4] * b[0] + a[5] * b[2] + b[4], a[4] * b[1] + a[5] * b[3] + b[5]];
const GLYPHS = { space: ' ', hyphen: '-', endash: '–', emdash: '—', period: '.', comma: ',', colon: ':', semicolon: ';', slash: '/', parenleft: '(', parenright: ')', at: '@', plus: '+', ampersand: '&', quoteright: '’', quoteleft: '‘', quotesingle: "'", underscore: '_', bar: '|', percent: '%', numbersign: '#', bullet: '•', fi: 'fi', fl: 'fl', ff: 'ff', ffi: 'ffi', ffl: 'ffl', zero: '0', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9' };
const glyph = n => GLYPHS[n] ?? (n.length === 1 ? n : /^uni[\dA-F]{4}$/.test(n) ? String.fromCharCode(parseInt(n.slice(3), 16)) : '');
const uni = s => { let o = ''; for (let i = 0; i + 1 < s.length; i += 2) o += String.fromCharCode(s.charCodeAt(i) << 8 | s.charCodeAt(i + 1)); return o; };
const code = s => [...s].reduce((n, c) => n * 256 + c.charCodeAt(0), 0);

export async function pdfText(bytes) {
  const src = latin(bytes), objs = new Map(), streams = new Map();
  if (/\/Encrypt\s+\d+\s+\d+\s+R/.test(src)) throw new Error('cv_locked');
  const get = v => { for (let n = 0; v instanceof Ref && n < 20; n++) v = objs.get(v.n); return v; };
  const is = (v, n) => v instanceof Name && v.n === n;
  const re = /(?:^|[^\d])(\d+)\s+\d+\s+obj\b/g;
  for (let m; (m = re.exec(src));) {
    const r = new Reader(src, re.lastIndex), v = r.next();
    objs.set(+m[1], v);
    r.skip();
    if (v && typeof v === 'object' && src.startsWith('stream', r.i)) {
      let from = r.i + 6; if (src[from] === '\r') from++; if (src[from] === '\n') from++;
      const len = v.Length, sure = typeof len === 'number' && /^\s*endstream/.test(src.slice(from + len, from + len + 20));
      let to = sure ? from + len : src.indexOf('endstream', from); if (to < 0) to = src.length;
      streams.set(v, bytes.subarray(from, to));
      re.lastIndex = to;
    } else re.lastIndex = Math.max(r.i, re.lastIndex);
  }
  const data = async d => {
    const raw = streams.get(d); if (!raw) return '';
    const f = [get(d.Filter)].flat().map(get).filter(Boolean);
    if (!f.length) return latin(raw);
    return f.length === 1 && is(f[0], 'FlateDecode') ? latin(await inflate(raw, 'deflate')) : '';
  };
  for (const v of [...objs.values()]) if (is(v?.Type, 'ObjStm')) {
    const s = await data(v), head = new Reader(s), first = get(v.First), list = [];
    for (let n = get(v.N); n-- > 0;) list.push([head.next(), head.next()]);
    for (const [n, at] of list) if (typeof n === 'number' && !objs.has(n)) objs.set(n, new Reader(s, first + at).next());
  }

  const fonts = new Map();
  async function font(d) {
    if (fonts.has(d)) return fonts.get(d);
    const f = { wide: is(get(d.Subtype), 'Type0'), map: new Map(), w: new Map(), dw: 500 }; fonts.set(d, f);
    if (f.wide) {
      const c = get(get(d.DescendantFonts)?.[0]) ?? {}, W = get(c.W) ?? []; f.dw = get(c.DW) ?? 1000;
      for (let i = 0; i < W.length;) {
        const a = get(W[i]), b = get(W[i + 1]);
        if (Array.isArray(b)) { b.forEach((x, k) => f.w.set(a + k, get(x))); i += 2; } else { for (let k = a; k <= b && k - a < 70000; k++) f.w.set(k, get(W[i + 2])); i += 3; }
      }
    } else {
      const dec = new TextDecoder(is(get(d.Encoding) ?? get(d.Encoding)?.BaseEncoding, 'MacRomanEncoding') ? 'macintosh' : 'windows-1252');
      for (let i = 32; i < 256; i++) f.map.set(i, dec.decode(new Uint8Array([i])));
      let at = 0;
      for (const x of get(get(d.Encoding)?.Differences) ?? []) { if (typeof x === 'number') at = x; else if (x instanceof Name) f.map.set(at++, glyph(x.n)); }
      const first = get(d.FirstChar) ?? 0; (get(d.Widths) ?? []).forEach((x, k) => f.w.set(first + k, get(x)));
    }
    const cmap = get(d.ToUnicode);
    if (cmap && streams.has(cmap)) {
      const r = new Reader(await data(cmap)); let args = [];
      for (let v; (v = r.next()) !== END;) {
        if (!(v instanceof Op)) { args.push(v); continue; }
        if (v.n === 'endbfchar') for (let i = 0; i + 1 < args.length; i += 2) f.map.set(code(args[i]), uni(args[i + 1]));
        if (v.n === 'endbfrange') for (let i = 0; i + 2 < args.length; i += 3) {
          const a = code(args[i]), b = code(args[i + 1]), to = args[i + 2];
          for (let k = a; k <= b && k - a < 70000; k++) { if (Array.isArray(to)) f.map.set(k, uni(to[k - a] ?? '')); else { const u = uni(to); f.map.set(k, u.slice(0, -1) + String.fromCharCode(u.charCodeAt(u.length - 1) + k - a)); } }
        }
        args = [];
      }
    }
    return f;
  }

  let out = '', lastX = null, lastY = null;
  async function draw(content, res, ctm, depth) {
    const r = new Reader(content), stack = []; let a = [], f = null, size = 1, tc = 0, tw = 0, th = 1, lead = 0, tm = [1, 0, 0, 1, 0, 0], line = tm;
    const move = (x, y) => { line = mul([1, 0, 0, 1, x, y], line); tm = line; };
    const show = s => {
      if (!f || typeof s !== 'string') return;
      const p = mul(tm, ctm), em = Math.abs(size) * (Math.hypot(p[0], p[1]) || 1);
      if (lastY !== null && Math.abs(p[5] - lastY) > em * 0.4) out += '\n';
      else if (lastX !== null && (p[4] - lastX > em * 0.15 || p[4] < lastX - em)) out += ' ';
      const step = f.wide ? 2 : 1;
      for (let i = 0; i + step <= s.length; i += step) {
        const c = code(s.slice(i, i + step));
        out += f.map.get(c) ?? '';
        tm = mul([1, 0, 0, 1, ((f.w.get(c) ?? f.dw) / 1000 * size + tc + (step === 1 && c === 32 ? tw : 0)) * th, 0], tm);
      }
      const q = mul(tm, ctm); lastX = q[4]; lastY = q[5];
    };
    for (let v; (v = r.next()) !== END;) {
      if (!(v instanceof Op)) { a.push(v); continue; }
      switch (v.n) {
        case 'q': stack.push([ctm, f, size, tc, tw, th, lead]); break;
        case 'Q': if (stack.length) [ctm, f, size, tc, tw, th, lead] = stack.pop(); break;
        case 'cm': if (a.length === 6) ctm = mul(a, ctm); break;
        case 'BT': tm = line = [1, 0, 0, 1, 0, 0]; break;
        case 'Tf': { const d = get(get(res?.Font)?.[a[0]?.n]); f = d ? await font(d) : null; size = a[1] ?? 1; break; }
        case 'Tc': tc = a[0] ?? 0; break;
        case 'Tw': tw = a[0] ?? 0; break;
        case 'Tz': th = (a[0] ?? 100) / 100; break;
        case 'TL': lead = a[0] ?? 0; break;
        case 'Td': move(a[0] ?? 0, a[1] ?? 0); break;
        case 'TD': lead = -a[1]; move(a[0] ?? 0, a[1] ?? 0); break;
        case 'Tm': if (a.length === 6) tm = line = a; break;
        case 'T*': move(0, -lead); break;
        case 'Tj': show(a[0]); break;
        case "'": move(0, -lead); show(a[0]); break;
        case '"': tw = a[0]; tc = a[1]; move(0, -lead); show(a[2]); break;
        case 'TJ': for (const x of a[0] ?? []) typeof x === 'number' ? (tm = mul([1, 0, 0, 1, -x / 1000 * size * th, 0], tm)) : show(x); break;
        case 'Do': {
          const x = get(get(res?.XObject)?.[a[0]?.n]);
          if (x && is(get(x.Subtype), 'Form') && depth < 5) await draw(await data(x), get(x.Resources) ?? res, mul(get(x.Matrix) ?? [1, 0, 0, 1, 0, 0], ctm), depth + 1);
          break;
        }
        case 'ID': { const e = /\sEI(?=\s|$)/g; e.lastIndex = r.i; const m = e.exec(content); r.i = m ? m.index + 3 : content.length; break; } // inline picture
      }
      a = [];
    }
  }
  const pages = [], visited = new Set();
  const walk = (node, res) => {
    node = get(node);
    if (!node || visited.has(node) || pages.length >= 15) return;
    visited.add(node); res = get(node.Resources) ?? res;
    const kids = get(node.Kids);
    if (kids) kids.forEach(k => walk(k, res)); else pages.push([node, res]);
  };
  for (const v of objs.values()) if (is(v?.Type, 'Catalog')) walk(v.Pages);
  if (!pages.length) for (const v of objs.values()) if (is(v?.Type, 'Page')) walk(v);
  for (const [p, res] of pages) {
    let content = '';
    for (const c of [get(p.Contents)].flat()) content += await data(get(c)) + '\n';
    await draw(content, res, [1, 0, 0, 1, 0, 0], 0);
    out += '\n'; lastX = lastY = null;
  }
  return out;
}
