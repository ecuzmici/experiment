// the smallest helper that will do
export function h(tag, props, ...kids) {
  const [name, ...cls] = tag.split('.'), el = document.createElement(name || 'div');
  if (cls.length) el.className = cls.join(' ');
  if (props) for (const k in props) {
    const v = props[k]; if (v === undefined || v === null || v === false) continue;
    if (k === 'on') for (const e in v) el.addEventListener(e, v[e]);
    else if (k === 'style') el.style.cssText = v;
    else if (k === 'class') el.className = (el.className + ' ' + v).trim();
    else el.setAttribute(k, v === true ? '' : v);
  }
  if (name === 'button' && !(props && props.type)) el.type = 'button';
  add(el, kids); return el;
}
function add(el, kids) { for (const k of kids) { if (k === null || k === undefined || k === false) continue; if (Array.isArray(k)) add(el, k); else el.append(k.nodeType ? k : document.createTextNode(k)); } }
export const $ = (id) => document.getElementById(id);
export const rgb = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;
const NS = 'http://www.w3.org/2000/svg';
export function icon(d) { const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 20 20'); s.setAttribute('aria-hidden', 'true'); const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); s.append(p); return s; }
export const SOUND = 'M3 8h3l4-4v12l-4-4H3zM13 7.2a4 4 0 0 1 0 5.6M15.4 4.6a7.6 7.6 0 0 1 0 10.8';
export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
