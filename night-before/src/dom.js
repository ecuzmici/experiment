export function h(tag, props, ...kids) {
  const [name, ...cls] = tag.split('.'), el = document.createElement(name || 'div');
  if (cls.length) el.className = cls.join(' ');
  if (props) for (const k in props) {
    const v = props[k]; if (v === undefined || v === null || v === false) continue;
    if (k === 'on') for (const e in v) el.addEventListener(e, v[e]);
    else if (k === 'html') el.innerHTML = v; else if (k === 'style') el.style.cssText = v;
    else if (k === 'class') el.className = (el.className + ' ' + v).trim();
    else el.setAttribute(k, v === true ? '' : v);
  }
  if (name === 'button' && !(props && props.type)) el.type = 'button';
  add(el, kids); return el;
}
function add(el, kids) { for (const k of kids) { if (k === null || k === undefined || k === false || k === '') continue; if (Array.isArray(k)) add(el, k); else el.append(k.nodeType ? k : document.createTextNode(k)); } }
export const $ = (id) => document.getElementById(id);
