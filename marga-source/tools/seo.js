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
<ol class="sheet-list">${ls.map((l) => `<li><a href="${esc(l.id.split('/')[1])}/"><strong>${esc(l.title)}</strong><span>${esc(clip(l.summary, 170))} (${l.minutes || 10} min)</span></a></li>`).join('\n')}</ol>
${sheet}<p class="actions"><a class="btn btn-primary" href="../../#/module/${esc(m.id)}">Start this skill</a> <a class="btn btn-quiet" href="../">All skills</a></p>`, course);
  }

  // one crawlable page per lesson: the lesson text itself, then a link into the app for quiz, flashcards and practice
  const strip = (h) => String(h || '').replace(/<script[\s\S]*?<\/script>/gi, '').replace(/\sdata-[a-z-]+="[^"]*"/gi, '').replace(/href="#\//g, 'href="../../../#/');
  for (const m of mods) {
    const ls = (byMod[m.id] || []);
    ls.forEach((l, i) => {
      const slug = l.id.split('/')[1]; if (!slug) return;
      const prev = ls[i - 1], next = ls[i + 1];
      const nav = (x, w) => x ? `<a href="../${esc(x.id.split('/')[1])}/">${w}: ${esc(x.title)}</a>` : '';
      const ldl = { '@context': 'https://schema.org', '@type': 'LearningResource', name: l.title, description: clip(l.summary, 300), learningResourceType: 'lesson', educationalLevel: m.level, isAccessibleForFree: true, inLanguage: 'en', timeRequired: 'PT' + (l.minutes || 10) + 'M', isPartOf: { '@type': 'Course', name: m.title, url: SITE + '/skills/' + m.id + '/' }, provider: { '@type': 'Organization', name: 'EknathaLabs', url: 'https://eknathalabs.com' } };
      page(`/skills/${m.id}/${slug}/`, `${l.title} | ${m.title}`, `${l.summary} Free lesson with a quiz.`,
        `<header class="page-head"><p class="small"><a href="../../">All skills</a> / <a href="../">${esc(m.title)}</a></p><h1>${esc(l.title)}</h1><p class="lede">${esc(l.summary)}</p><p class="small">${l.minutes || 10} minute lesson. Level: ${esc(m.level)}.</p></header>
<article class="prose" id="prose">${strip(l.html)}</article>
<p class="actions"><a class="btn btn-primary" href="../../../#/lesson/${esc(l.id)}">Take the quiz and flashcards</a> <a class="btn btn-quiet" href="../../../#/module/${esc(m.id)}">Start from lesson 1</a></p>
<p class="small">Lessons in the app unlock in order, so the quiz opens once the earlier lessons are done.</p>
<p class="small">${nav(prev, 'Previous')} ${nav(next, 'Next')}</p>`, ldl);
    });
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

  // error-message pages (FAQ structured data)
  const errs = JSON.parse(fs.readFileSync(path.join(SRC, 'errors.json'), 'utf8'));
  const lid = (x) => x.replace(/\/\d+-/, '/');
  const lessonById = data.lessons;
  const li = (a) => '<ul>' + a.map((x) => `<li>${esc(x)}</li>`).join('') + '</ul>';
  page('/errors/', `${errs.length} common DevOps errors explained: causes and fixes`, `Plain explanations of ${errs.map((x) => x.name.split(' ')[0]).slice(0, 4).join(', ')} and more, with the commands to run and the fix. Free, no sign-up.`,
    `<header class="page-head"><h1>Common errors, explained</h1><p class="lede">What the message means, what usually causes it, the commands that find the cause, and the fix. Each page links to the lesson that teaches the whole topic.</p></header>
<ul class="sheet-list">${errs.map((x) => `<li><a href="${esc(x.id)}/"><strong>${esc(x.name)}</strong><span>${esc(clip(x.meaning, 170))}</span></a></li>`).join('\n')}</ul>`);
  for (const x of errs) {
    const ls = x.lessons.map((r) => { const l = lessonById[lid(r)]; if (!l) throw new Error('errors.json: unknown lesson ' + r); return l; });
    const faq = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: x.faq.map((f) => ({ '@type': 'Question', name: f[0], acceptedAnswer: { '@type': 'Answer', text: f[1] } })) };
    page(`/errors/${x.id}/`, `${x.name}: causes and how to fix it`, x.meaning, `<header class="page-head"><h1>${esc(x.name)}</h1><p class="lede">${esc(x.meaning)}</p><p class="small">Area: ${esc(x.tool)}</p></header>
<h2>Common causes</h2>${li(x.causes)}
<h2>Commands to run</h2><pre><code>${x.cmds.map(esc).join('\n')}</code></pre>
<h2>How to fix it</h2><ol>${x.fix.map((f) => `<li>${esc(f)}</li>`).join('')}</ol>
<h2>Questions people ask</h2>${x.faq.map((f) => `<h3>${esc(f[0])}</h3><p>${esc(f[1])}</p>`).join('')}
<h2>Learn the whole topic</h2><ul class="sheet-list">${ls.map((l) => `<li><a href="../../skills/${esc(l.id)}/"><strong>${esc(l.title)}</strong><span>${esc(clip(l.summary, 170))}</span></a></li>`).join('')}</ul>
<p class="actions"><a class="btn btn-quiet" href="../">All errors</a> <a class="btn btn-primary" href="../../#/search">Search every lesson</a></p>`, faq);
  }

  // runbooks, tool comparisons and learning tracks
  const R63 = (n) => JSON.parse(fs.readFileSync(path.join(SRC, 'r63', n + '.json'), 'utf8'));
  const rbs = R63('runbooks'), vss = R63('versus'), trs = R63('ltracks');
  page('/runbooks/', `${rbs.length} incident runbooks: what to check and how to fix it`, `Step-by-step runbooks for Linux, Kubernetes, network, cloud, delivery and database incidents: symptoms, commands to run, the fix and how to prevent a repeat. Free, no sign-up.`,
    `<header class="page-head"><h1>${rbs.length} incident runbooks</h1><p class="lede">What you see, what to check first, how to fix it and how to stop it coming back.</p></header>
<ul class="sheet-list">${rbs.map((r) => `<li><a href="${esc(r.id)}/"><strong>${esc(r.title)}</strong><span>${esc(r.area)}: ${esc(clip(r.symptom, 150))}</span></a></li>`).join('\n')}</ul>`);
  for (const r of rbs) {
    const howto = { '@context': 'https://schema.org', '@type': 'HowTo', name: r.title, description: r.symptom, step: r.fix.map((f, i) => ({ '@type': 'HowToStep', position: i + 1, text: f })) };
    page(`/runbooks/${r.id}/`, `${r.title}: runbook`, `${r.symptom} What to check, how to fix it and how to prevent it.`, `<header class="page-head"><h1>${esc(r.title)}</h1><p class="lede">${esc(r.symptom)}</p><p class="small">Area: ${esc(r.area)}</p></header>
<h2>Check these first</h2><ul>${r.checks.map((c) => `<li><code>${esc(c.c)}</code>: ${esc(c.n)}</li>`).join('')}</ul>
<h2>Fix it</h2><ol>${r.fix.map((f) => `<li>${esc(f)}</li>`).join('')}</ol>
<h2>Stop it coming back</h2><ul>${r.prevent.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>
<p class="actions"><a class="btn btn-primary" href="../../#/runbooks/${esc(r.id)}">Open it in MARGA</a> <a class="btn btn-quiet" href="../">All runbooks</a></p>`, howto);
  }
  page('/versus/', `${vss.length} tool comparisons: which one to pick`, `Plain side-by-side comparisons: ${vss.map((v) => v.a + ' or ' + v.b).slice(0, 4).join(', ')} and more, with when to pick each.`,
    `<header class="page-head"><h1>Tool comparisons</h1><p class="lede">Which one to pick, in plain language. Each page says when it was last checked.</p></header>
<ul class="sheet-list">${vss.map((v) => `<li><a href="${esc(v.id)}/"><strong>${esc(v.a)} or ${esc(v.b)}</strong><span>${esc(clip(v.summary, 170))}</span></a></li>`).join('\n')}</ul>`);
  for (const v of vss) {
    const ls = v.lessons.map((id) => { const l = data.lessons[id]; if (!l) throw new Error('versus.json: unknown lesson ' + id); return l; });
    page(`/versus/${v.id}/`, `${v.a} or ${v.b}: which to pick`, v.summary, `<header class="page-head"><h1>${esc(v.a)} or ${esc(v.b)}</h1><p class="lede">${esc(v.summary)}</p><p class="small">Last checked December 2026. Confirm details in each project's documentation.</p></header>
<table><thead><tr><th scope="col">Topic</th><th scope="col">${esc(v.a)}</th><th scope="col">${esc(v.b)}</th></tr></thead><tbody>${v.rows.map((r) => `<tr><th scope="row">${esc(r[0])}</th><td>${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join('')}</tbody></table>
<h2>Pick ${esc(v.a)} if</h2><ul>${v.pickA.map((x) => `<li>${esc(x)}</li>`).join('')}</ul><h2>Pick ${esc(v.b)} if</h2><ul>${v.pickB.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>${v.note ? `<p><strong>Note.</strong> ${esc(v.note)}</p>` : ''}
<h2>Learn it properly</h2><ul class="sheet-list">${ls.map((l) => `<li><a href="../../skills/${esc(l.id)}/"><strong>${esc(l.title)}</strong><span>${esc(clip(l.summary, 170))}</span></a></li>`).join('')}</ul>
<p class="actions"><a class="btn btn-quiet" href="../">All comparisons</a></p>`);
  }
  const gl = R63('bterms'), rl = R63('rlist'), pj = R63('bprojects');
  page('/beginner-glossary/', `Beginner DevOps, cloud and SRE glossary: ${gl.length} terms with examples`, `Plain-word definitions and a real example for ${gl.length} DevOps, cloud and SRE terms.`,
    `<header class="page-head"><h1>Beginner glossary</h1><p class="lede">${gl.length} terms in plain words, each with an example.</p></header><dl>${gl.map((g) => `<dt id="${esc(g.t.toLowerCase().replace(/[^a-z0-9]+/g, '-'))}"><strong>${esc(g.t)}</strong></dt><dd>${esc(g.d)} For example: ${esc(g.x)}</dd>`).join('')}</dl><p class="actions"><a class="btn btn-primary" href="../#/beginner-glossary">Search the beginner glossary in the app</a></p>`);
  page('/reading-list/', 'DevOps and SRE reading list with summaries', `${rl.length} books, papers and talks with short summaries and what to take from each.`,
    `<header class="page-head"><h1>Reading list</h1><p class="lede">Books, papers and talks worth your time, with a short summary of each.</p></header>${rl.map((r) => `<h2>${esc(r.title)}</h2><p>${esc(r.by)}, ${r.year}. ${esc(r.kind)}. Level: ${esc(r.level)}.</p><p>${esc(r.why)}</p><p>${esc(r.sum)}</p><ul>${r.take.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>${r.link ? `<p><a href="${esc(r.link)}" rel="noopener">Read it free</a></p>` : ''}`).join('')}`);
  page('/build-along/', 'Build-along projects for DevOps and SRE', `${pj.length} hands-on projects with checkpoints: ${pj.map((p) => p.title).join('; ')}.`,
    `<header class="page-head"><h1>Build-alongs</h1><p class="lede">Small projects you build on your own laptop, with a checkpoint at every step.</p></header>${pj.map((p) => `<h2>${esc(p.title)}</h2><p>${esc(p.outcome)} ${esc(p.time)}. You need: ${esc(p.needs)}.</p><ol>${p.steps.map((s) => `<li><strong>${esc(s.t)}.</strong> ${esc(s.do)}</li>`).join('')}</ol><p class="actions"><a class="btn btn-primary" href="../#/build-along/${esc(p.id)}">Build it with checkpoints</a></p>`).join('')}`);
  page('/learning-tracks/', 'Platform engineering, AI model serving and security learning tracks', `Three guided tracks with a week-by-week plan, a build task at every stage and a capstone: ${trs.map((t) => t.title).join(' and ')}.`,
    `<header class="page-head"><h1>Learning tracks</h1><p class="lede">Guided routes through the skills, with something to build at every stage.</p></header>
${trs.map((t) => `<h2>${esc(t.title)}</h2><p>${esc(t.blurb)} ${esc(t.who)}</p><ol>${t.stages.map((st) => { const m = data.modules.find((x) => x.id === st.m); return `<li><strong>${esc(st.w)}: ${esc(m ? m.title : st.m)}.</strong> ${esc(st.focus)} Build: ${esc(st.prove)}</li>`; }).join('')}</ol><p>Capstone: ${esc(t.capstone.t)}</p><p class="actions"><a class="btn btn-primary" href="../#/learning-tracks/${esc(t.id)}">Open this track</a></p>`).join('')}`);

  // comparison page
  const rows = [
    ['Price', 'Free, with no sign-up and no ads.', 'Most paid platforms charge a subscription or a per course fee. Some have free tiers.'],
    ['Where it runs', 'In your browser, and offline after the first visit.', 'Usually online only, with an account.'],
    ['Account and tracking', 'None. Progress stays in your browser, and you can export it.', 'An account is normally required, and progress lives on their servers.'],
    ['Format', 'Short text lessons with diagrams, quizzes, flashcards, drills and cheat sheets.', 'Often video courses, which suit people who prefer to watch.'],
    ['Hands-on practice', 'In-browser terminals, a real Linux machine in the browser, and break-and-fix scenarios. These are simulated or emulated, not live cloud accounts.', 'Some paid platforms give real cloud sandboxes and real Kubernetes clusters. MARGA does not.'],
    ['Certificates', 'None. MARGA is for learning, not for issuing credentials.', 'Many platforms issue completion certificates. Employers value official certifications more.'],
    ['Instructor and community', 'No live instructor or forum.', 'Some offer mentors, forums or live sessions.'],
    ['Exam preparation', 'Lessons and drills for the CKA and CKS topics, with no real exam environment.', 'Exam simulators with a real environment exist and are worth buying close to the exam date.'],
    ['Keeping content current', 'Reviewed on a published date, with a public list of corrections.', 'Varies. Check the course update date.']];
  page('/compare/', 'MARGA compared with paid DevOps learning platforms', 'An honest comparison of a free offline DevOps learning site with paid platforms: what is better, what is worse, and when to use both.',
    `<header class="page-head"><h1>MARGA compared with paid platforms</h1><p class="lede">MARGA is free and runs offline. That has trade-offs. Here they are, without marketing.</p></header>
<div class="table-wrap"><table><thead><tr><th scope="col">Topic</th><th scope="col">MARGA</th><th scope="col">Typical paid platform</th></tr></thead><tbody>${rows.map((r) => `<tr><th scope="row">${esc(r[0])}</th><td>${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join('')}</tbody></table></div>
<h2>When MARGA is a good fit</h2><ul><li>You want to learn the concepts and the commands without paying or signing up.</li><li>You study on a train, on a plane or on a slow connection.</li><li>You like reading and doing short exercises more than watching long videos.</li></ul>
<h2>When to add something else</h2><ul><li>You need real cloud accounts or real clusters to practise on. Use the free tiers of a cloud, or a local cluster.</li><li>You need a certificate or an official exam. Book the official exam and use a simulator close to the date.</li><li>You learn best with a mentor. Join a community or find a study partner.</li></ul>
<p class="small">Platform features change. Check each provider's own page for current details.</p>
<p class="actions"><a class="btn btn-primary" href="../#/paths">Open the learning paths</a> <a class="btn btn-quiet" href="../skills/">Browse all skills</a></p>`);

  return urls;
};
