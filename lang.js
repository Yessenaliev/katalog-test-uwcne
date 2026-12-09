export const LANG = 'ru';
export const PAIRS = [];
export const missing = new Set();
export function T(text, vars) { return vars ? text.replace(/\{(\w+)\}/g, (m, k) => k in vars ? vars[k] : m) : text; }
export function trSize(text) { return text; }
export function translateDom() {}
export function langButtons() {}
