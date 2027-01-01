#!/usr/bin/env node
// Проверка структуры уроков: node tools/check-lessons.js
// Ошибки: нет вводной фразы, примера, задачи с ответом, примера с числами рядом с формулой,
// определение стоит после примера, незакрытый тег, сокращение не объяснено в справочнике.
const fs = require('fs'), vm = require('vm'), path = require('path');
const root = path.join(__dirname, '..');
const ctx = {console: {log() {}}}; ctx.window = ctx;
vm.createContext(ctx);
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const files = [...html.matchAll(/<script src="(js\/[^"?]+)/g)].map(m => m[1])
  .filter(f => /\/(m\d+|ref|deep\d|extras|cases\d*|tldr|diagrams)\.js$/.test(f));
for (const f of files) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, {filename: f});
const D = ctx.D, errs = [];

// Не термины: бренды, языки, форматы, страны, слова из кода и общеизвестное
const SKIP = new Set(('PM AI ML IT HR CEO CFO CTO CRM FAQ PDF SMS USD API SQL JSON HTML HTTP HTTPS URL IDE GPU ID QR TV GPT IBM CSV SDK ISO ' +
  'GET POST PUT PATCH DELETE SELECT FROM WHERE GROUP HAVING ORDER LIMIT COUNT DISTINCT SUM AVG MIN MAX CASE WHEN THEN ELSE END AND NULL NOT LIKE BETWEEN ' +
  'JOIN LEFT INNER FULL WITH OVER PARTITION ROW NUMBER RANK LAG LEAD DESC ROUND DATE XLOOKUP VLOOKUP INDEX MATCH SUMIFS COUNTIFS SKILL AGENTS PASS FAIL ' +
  'YYYY MM DD VS EU GDPR NPM OK iOS RU KZ FA GA XL DISPATCHED').split(' '));
const ref = [...(D.terms || []), ...(D.extraTerms || []), ...(D.metrics || []), ...(D.frameworks || [])]
  .map(x => Array.isArray(x) ? x.join(' ') : JSON.stringify(x)).join(' ');
const text = s => s.replace(/<pre[\s\S]*?<\/pre>|<code[\s\S]*?<\/code>/g, ' ').replace(/<[^>]+>/g, ' ');
const unknown = {};
let n = 0;

for (const m of D.modules) for (const l of m.lessons) {
  n++;
  const b = l.body.trim(), e = t => errs.push(`${l.id} «${l.title}»: ${t}`);
  if (!/^<p(?! class="formula")/.test(b)) e('начинается не с вводной фразы');
  if (!/<div class="ex">/.test(b)) e('нет примера');
  const tr = [...b.matchAll(/<details class="try">([\s\S]*?)<\/details>/g)];
  if (!tr.length) e('нет задачи «Попробуйте»');
  if (tr.some(x => !/<\/summary>\s*<p>[^<]{20,}/.test(x[1]))) e('у задачи нет ответа');
  if (/<p class="formula">[^<]*[=≈]/.test(b) && ![...b.matchAll(/<div class="ex">([\s\S]*?)<\/div>/g)].some(x => (x[1].match(/\d/g) || []).length > 5))
    e('есть формула, но нет примера с числами');
  for (const s of b.split('<h4>')) {
    const what = s.indexOf('class="cxl">Что это<'), ex = s.indexOf('<div class="ex">');
    if (what > 0 && ex > 0 && ex < what) e('определение стоит после примера: ' + text(s).trim().slice(0, 40));
  }
  for (const t of ['p', 'div', 'ul', 'ol', 'table', 'details', 'b', 'span', 'tr', 'td', 'h4']) {
    const o = (b.match(new RegExp(`<${t}[ >]`, 'g')) || []).length, c = (b.match(new RegExp(`</${t}>`, 'g')) || []).length;
    if (o !== c) e(`теги <${t}>: открыто ${o}, закрыто ${c}`);
  }
  for (const [a] of text(b).matchAll(/(?<![A-Za-z_])[A-Za-z]?[A-Z]{2,}(?![A-Za-z_])/g))
    if (!SKIP.has(a) && !new RegExp(`(?<![A-Za-z])${a}(?![A-Za-z])`).test(ref)) (unknown[a] = unknown[a] || new Set()).add(l.id);
}
for (const a in unknown) errs.push(`сокращение ${a} не объяснено в справочнике (${[...unknown[a]].join(', ')})`);

console.log(errs.length ? errs.join('\n') : 'Ошибок нет');
console.log(`Проверено уроков: ${n}, ошибок: ${errs.length}`);
process.exit(errs.length ? 1 : 0);
