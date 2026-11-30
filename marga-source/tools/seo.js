'use strict';
/* Static, crawlable pages (no JavaScript needed): skills, Real Linux labs, plans. Called from build.js. */
const fs = require('fs');
const path = require('path');
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const clip = (s, n) => { s = String(s).replace(/\s+/g, ' ').trim(); return s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, '') + '.'; };

module.exports = function seo(ctx) {
  const { data, SITE, ver, SRC, write, read } = ctx;
  const tpl = read('app/static-page.html');
  const urls = [];
  const lessons = Object.values(data.lessons);
  const byMod = {}; lessons.forEach((l) => (byMod[l.module] = byMod[l.module] || []).push(l));
  const sheetIds = new Set(Object.keys(data.sheets));
  const vm = JSON.parse(fs.readFileSync(path.join(SRC, 'vm/scenarios.json'), 'utf8'));
  const vmList = Array.isArray(vm) ? vm : vm.scenarios;
  const ld = (o) => '<script type="application/ld+json">' + JSON.stringify(o).replace(/</g, '\\u003c') + '</script>';

  function page(p, title, desc, body, extraLd) {
    const depth = p.split('/').filter(Boolean).length;
    const root = depth ? '../'.repeat(depth) : './';
    const crumbs = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'MARGA', item: SITE + '/' }].concat(depth ? [{ '@type': 'ListItem', position: 2, name: title, item: SITE + p }] : []) };
    const html = tpl.replace(/{{VER}}/g, ver).replace(/{{SITE}}/g, SITE).replace(/{{ROOT}}/g, root).replace(/{{PATH}}/g, p)
      .replace(/{{TITLE}}/g, esc(title)).replace(/{{DESC}}/g, esc(clip(desc, 200)))
      .replace('{{LD}}', ld(crumbs) + (extraLd ? ld(extraLd) : '')).replace('{{BODY}}', body);
    write(p.replace(/^\//, '') + 'index.html', html);
    urls.push(p);
  }

  // skills
  const mods = data.modules;
  page('/skills/', `${mods.length} DevOps, cloud and SRE skills`, `Every skill in MARGA: ${mods.length} modules and ${lessons.length} lessons for Linux, networking, Kubernetes, cloud, Terraform, SRE, security and AI. Free, offline, no sign-up.`,
    `<header class="page-head"><h1>${mods.length} skills, ${lessons.length} lessons</h1><p class="lede">Each skill has short lessons with a quiz, flashcards, a cheat sheet and practice. Everything is free, runs offline and needs no account.</p></header>
<ul class="sheet-list">${mods.map((m) => `<li><a href="${esc(m.id)}/"><strong>${esc(m.title)}</strong><span>${esc(clip(m.summary, 170))}</span></a></li>`).join('\n')}</ul>
<p class="actions"><a class="btn btn-primary" href="../#/paths">Open the learning paths</a></p>`);
  for (const m of mods) {
    const ls = (byMod[m.id] || []);
    const sheet = sheetIds.has(m.id) ? `<p><a href="../../cheatsheets/${esc(m.id)}.html">Open the ${esc(m.title)} cheat sheet</a> (works without JavaScript).</p>` : '';
    const course = { '@context': 'https://schema.org', '@type': 'Course', name: m.title, description: clip(m.summary, 300), provider: { '@type': 'Organization', name: 'EknathaLabs', url: 'https://eknathalabs.com' }, isAccessibleForFree: true, inLanguage: 'en', educationalLevel: m.level, hasCourseInstance: { '@type': 'CourseInstance', courseMode: 'online', courseWorkload: 'PT' + Math.max(1, Math.round(ls.reduce((n, l) => n + (l.minutes || 10), 0) / 5) * 5) + 'M' } };
    page(`/skills/${m.id}/`, `${m.title}: ${ls.length} free lessons`, `${m.summary} ${ls.length} short lessons with quizzes, flashcards and practice. Free and offline.`,
      `<header class="page-head"><h1>${esc(m.title)}</h1><p class="lede">${esc(m.summary)}</p><p class="small">Level: ${esc(m.level)}. ${ls.length} lessons. ${esc(m.why || '')}</p></header>
<ol class="sheet-list">${ls.map((l) => `<li><a href="../../#/lesson/${esc(l.id)}"><strong>${esc(l.title)}</strong><span>${esc(clip(l.summary, 170))} (${l.minutes || 10} min)</span></a></li>`).join('\n')}</ol>
${sheet}<p class="actions"><a class="btn btn-primary" href="../../#/module/${esc(m.id)}">Start this skill</a> <a class="btn btn-quiet" href="../">All skills</a></p>`, course);
  }

  // real Linux labs
  const lv = { Beginner: [], Intermediate: [], Advanced: [] }; vmList.forEach((x) => (lv[x.level] = lv[x.level] || []).push(x));
  page('/linux-labs/', `${vmList.length} real Linux labs in your browser`, `Fix a broken Linux machine in your browser: ${vmList.length} break-and-fix labs on a real Linux kernel, with files, processes, networking, cron, TLS and more. Free, offline, no sign-up.`,
    `<header class="page-head"><h1>${vmList.length} real Linux labs, in your browser</h1><p class="lede">A real Linux kernel runs inside the page (emulated, nothing is sent to a server). Each lab breaks something, you fix it in the terminal, and a check reads the real state of the machine. Free, offline after the first load, no account.</p></header>
${Object.keys(lv).filter((k) => lv[k].length).map((k) => `<h2>${esc(k)} (${lv[k].length})</h2><ul class="sheet-list">${lv[k].map((x) => `<li><a href="../#/linux/${esc(x.id)}"><strong>${esc(x.title)}</strong><span>${esc(clip(x.story, 170))} (${x.minutes} min)</span></a></li>`).join('\n')}</ul>`).join('\n')}
<p class="small">It is a small 32-bit machine with BusyBox tools and about 96 MB of memory. There is no internet and no real systemd or package manager; those labs use teaching imitations and say so.</p>
<p class="actions"><a class="btn btn-primary" href="../#/linux">Open the lab</a></p>`);

  // plans
  const plans = data.plans;
  page('/plans/', '30, 60 and 100 day DevOps and SRE plans', `Day-by-day plans for DevOps, SRE, Kubernetes, Linux and cloud: ${plans.map((p) => p.title).slice(0, 4).join(', ')} and more. Free, offline, with a daily streak.`,
    `<header class="page-head"><h1>30, 60 and 100 day plans</h1><p class="lede">One short step a day, in an order that never blocks you, with practice and review days built in. Progress stays in your browser.</p></header>
<ul class="sheet-list">${plans.map((p) => `<li><a href="../#/plan/${esc(p.id)}"><strong>${esc(p.title)}</strong><span>${esc(clip(p.summary, 190))}</span></a></li>`).join('\n')}</ul>`);

  return urls;
};
