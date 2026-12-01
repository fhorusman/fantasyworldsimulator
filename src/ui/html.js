// Small helpers for building the panels.
import { iconURL } from '../render/icons.js';

export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const num = (v) => Math.round(v || 0).toLocaleString('en-US');
export const short = (v) => (v >= 1e6 ? `${(v / 1e6).toFixed(2)}M` : v >= 1e4 ? `${Math.round(v / 1e3)}k` : num(v));
export const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : '');
export const img = (spec, size = 22) => `<img class="ic" width="${size}" height="${size}" alt="" data-icon="${spec.t === 'settlement' ? `set:${spec.tier}:${spec.kind}` : spec.sym}" src="${iconURL(spec, size)}">`;
export const link = (kind, id, label) => `<button type="button" class="lnk" data-go="${kind}:${id}">${esc(label)}</button>`;
export const swatch = (color) => `<i class="sw" style="background:${esc(color)}"></i>`;
export const rows = (list) => `<dl class="facts">${list.filter((r) => r && r[1] !== undefined && r[1] !== null && r[1] !== '').map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
export const table = (title, head, body) => `<section class="tbl">${title ? `<h4>${esc(title)}</h4>` : ''}<div class="scroll"><table><thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${body.map((r) => `<tr>${r.map((c) => `<td>${typeof c === 'object' && c?.html ? c.html : esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>`;
export const meter = (label, v) => `<div class="meter"><span>${esc(label)}</span><b><i style="width:${Math.round(Math.max(0, Math.min(1, v)) * 100)}%"></i></b><em>${Math.round(Math.max(0, Math.min(1, v)) * 100)}</em></div>`;
