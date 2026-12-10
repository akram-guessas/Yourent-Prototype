/* Validation system (V5 revision 2: one V-xx point per change). Reads window.VAL (validation.js) and plugs into the
   prototype through window.PROTO (A = actions incl. A.point, render, openDialog, closeDialog, toast, img, S,
   screenPoints, refreshBars). Reviewer texts in French. Answers are saved in localStorage (VAL.storeKey). */
(function () {
'use strict';
const V = window.VAL;
V.points.forEach(p => { if (!p.group) p.group = V.groups[0][0]; });
const KEY = V.storeKey || ('yr-validation:' + V.project + ':' + V.version);
const P = () => window.PROTO;
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const GROUP = {}; V.groups.forEach(g => { GROUP[g[0]] = { label: g[1], intro: g[2] }; });
const byId = id => V.points.find(p => p.id === id);
const decidable = () => true;
const REVIEW = ['guide', 'decisions', 'senddec', 'synth'];
const frDate = d => d.toLocaleString('fr-BE', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });

/* ---------- storage ---------- */
let canStore = true;
try { localStorage.setItem(KEY + ':t', '1'); localStorage.removeItem(KEY + ':t'); } catch (e) { canStore = false; }
const blank = () => ({ name: '', role: '', dec: {}, general: '', panel: false, updated: null }); /* panel closed by default */
let R = blank();
if (canStore) { try { const x = JSON.parse(localStorage.getItem(KEY) || 'null'); if (x && x.dec) R = Object.assign(blank(), x); } catch (e) { /* corrupted: start blank */ } }
function save() { R.updated = new Date().toISOString(); if (!canStore) return; try { localStorage.setItem(KEY, JSON.stringify(R)); } catch (e) { canStore = false; } }
const D = id => { if (!R.dec[id]) R.dec[id] = { d: '', c: '', subs: {} }; if (!R.dec[id].subs) R.dec[id].subs = {}; return R.dec[id]; };
const peek = id => R.dec[id] || { d: '', c: '', subs: {} };

/* ---------- state of a point ---------- */
function state(p) {
  const d = peek(p.id);
  if (!decidable(p)) return 'info';
  if (p.subs) {
    const v = p.subs.map(s => (d.subs || {})[s[0]] || '');
    if (v.some(x => !x)) return 'todo';
    return v.every(x => x === 'oui') ? 'oui' : v.every(x => x === 'non') ? 'non' : 'part';
  }
  return d.d || 'todo';
}
function stateLabel(p) {
  const st = state(p), d = peek(p.id);
  if (st === 'info') return (d.c || '').trim() ? 'Commenté' : 'Pour information';
  if (st === 'todo' && p.subs) { const n = p.subs.filter(s => (d.subs || {})[s[0]]).length; return n ? 'À décider · ' + n + '/' + p.subs.length : 'À décider'; }
  return { todo: 'À décider', oui: 'Oui', non: 'Non', part: 'Oui en partie' }[st];
}
const chip = p => `<span class="vchip st-${state(p)}" data-chip="${p.id}">${esc(stateLabel(p))}${(peek(p.id).c || '').trim() && decidable(p) ? ' · &#128172;' : ''}</span>`;
const decPoints = () => V.points.filter(decidable);
const progress = () => ({ done: decPoints().filter(p => state(p) !== 'todo').length, total: decPoints().length });
const progHtml = () => { const g = progress(), pc = Math.round(g.done / g.total * 100); return `<div class="vprog" data-prog="1"><div class="vprog_bar"><span style="width:${pc}%"></span></div><span class="vprog_t">${g.done} / ${g.total} décidés</span></div>`; };
const TAGCLS = { 'Bug': 'bug', 'Amélioration': 'ux', 'En attente d\'un tiers': 'tiers' };
const typesOf = p => (p.types || []).concat(p.tiers ? ['En attente d\'un tiers'] : []);
const tags = p => typesOf(p).map(x => `<span class="vtag ${TAGCLS[x] || ''}">${esc(x)}</span>`).join('');

/* ---------- one card ---------- */
function yn(id, val, sub) {
  const cur = sub ? (peek(id).subs || {})[sub] : peek(id).d;
  return ['oui', 'non'].map(x => `<button type="button" class="vyn ${x} ${cur === x ? 'on' : ''}" data-a="vdec" data-v="${id}|${x}${sub ? '|' + sub : ''}" aria-pressed="${cur === x}">${x === 'oui' ? 'Oui' : 'Non'}</button>`).join('');
}
function card(p, ctx) {
  const d = peek(p.id);
  const sec = (t, h) => `<div class="vsec"><div class="vsec_t">${t}</div>${h}</div>`;
  let h = `<article class="vcard" id="vc-${ctx}-${p.id}"><header><span class="vid">${p.id}</span>${tags(p)}${chip(p)}</header><h4>${esc(p.title)}</h4>`;
  h += sec('Aujourd\'hui (19.1)', `<div class="vtoday">${p.todayImg ? `<img class="vthumb" src="${P().img(p.todayImg)}" alt="Capture de l'écran actuel" data-a="zoom" data-v="${p.todayImg}" title="Cliquer pour agrandir">` : ''}<p>${esc(p.today)}</p></div>`);
  h += sec('Proposé', `<p>${esc(p.proposal)}</p>`);
  if (p.items) h += sec('Défauts et corrections', `<table class="vitems">${p.items.map(it => `<tr><td>${esc(it[0])}</td><td>&#8594; ${esc(it[1])}</td></tr>`).join('')}</table>`);
  if (p.tiers) h += sec('À confirmer par ' + esc(p.tiers.who), `<p>${esc(p.tiers.what)}. Vous décidez du comportement proposé si c'est confirmé.</p>`);
  h += `<div class="vsec">${p.screens ? p.screens.map((s, i) => `<button type="button" class="vgo" data-a="vgo" data-v="${p.id}|${i}">Voir : ${esc(s.label)} &#8594;</button>`).join(' ') : '<span class="vnone">Pas d\'écran : changement dans le code seulement.</span>'}</div>`;
  h += sec('Votre décision', `<div class="vyns">${yn(p.id)}</div>`);
  h += `<div class="vsec"><div class="vsec_t">Commentaire (facultatif)</div><textarea class="vcom" data-vc="${p.id}" rows="2" placeholder="Votre commentaire">${esc(d.c)}</textarea></div>`;
  h += `<details class="vrefs"><summary>Références techniques</summary><span>${esc(p.refs || '—')}</span></details></article>`;
  return h;
}

/* ---------- side panel + badges ---------- */
const UI = { open: null, filter: 'all', exp: {}, synth: [], onlyDis: false };
function renderPanel() {
  let el = $('#vpanel');
  if (!el) { el = document.createElement('aside'); el.id = 'vpanel'; document.body.appendChild(el); }
  const scene = P().S().scene, rv = REVIEW.includes(scene) || scene === 'nopoint';
  document.body.classList.toggle('vp-on', !rv && R.panel);
  if (rv) { el.innerHTML = ''; el.className = ''; return; }
  const ids = P().screenPoints(), pts = ids.map(byId).filter(Boolean);
  if (!R.panel) {
    el.className = 'vp_closed';
    el.innerHTML = `<button type="button" class="vtab" data-a="vpanel" data-v="open" title="Ouvrir le panneau des points de cet écran">&#8249; Points de cet écran (${pts.length})</button>`;
    return;
  }
  el.className = 'vp_open';
  const cur = P().S().pid, has = id => pts.some(p => p.id === id);
  const open = has(UI.open) ? UI.open : has(cur) ? cur : (pts[0] && pts[0].id);
  const row = p => open === p.id ? card(p, 'p') : `<button type="button" class="vrow" data-a="vexp" data-v="${p.id}"><span class="vid">${p.id}</span><span class="vrow_t">${esc(p.title)}</span>${chip(p)}</button>`;
  const extra = null;
  el.innerHTML = `<div class="vp_h"><div><b>Points de cet écran</b><div class="vp_sub">Le repère V-xx sur l'écran ouvre son point.</div></div><button type="button" class="vp_x" data-a="vpanel" data-v="close" title="Réduire le panneau">Réduire &#8250;</button></div>
    ${progHtml()}
    <div class="vp_body">${extra ? card(extra, 'p') : ''}${pts.map(row).join('')}</div>
    <div class="vp_f"><span class="lnk" data-a="go" data-v="decisions">Toutes les décisions</span> · <span class="lnk" data-a="go" data-v="senddec">Envoyer mes décisions</span></div>`;
}
function renderRevNav() {
  const n = $('#rev_nav'); if (!n) return;
  const sc = P().S().scene, g = progress();
  const b = (id, t) => `<button type="button" data-a="go" data-v="${id}" class="${sc === id ? 'on' : ''}">${t}</button>`;
  n.innerHTML = b('guide', '&#9776; Guide de validation') + b('decisions', 'Toutes les décisions') + b('senddec', 'Envoyer mes décisions')
    + `<span class="rv_prog" data-prog="2">${g.done} / ${g.total} décidés</span>${R.name ? `<span class="rv_name">${esc(R.name)}</span>` : '<span class="rv_name none" data-a="go" data-v="guide">Votre nom ?</span>'}`;
}
function after() {
  const pb = $('.pbar'); if (pb) document.documentElement.style.setProperty('--pbh', pb.offsetHeight + 'px');
  renderRevNav(); if (P().refreshBars) P().refreshBars(); renderPanel();
  const pb2 = $('.pbar'); if (pb2) document.documentElement.style.setProperty('--pbh', pb2.offsetHeight + 'px');
}
function refreshChips(id) {
  const p = byId(id); if (!p) return;
  document.querySelectorAll(`[data-chip="${id}"]`).forEach(e => { e.outerHTML = chip(p); });
  const g = progress(), pc = Math.round(g.done / g.total * 100);
  document.querySelectorAll('[data-prog="1"]').forEach(e => { e.querySelector('span').style.width = pc + '%'; e.querySelector('.vprog_t').textContent = g.done + ' / ' + g.total + ' décidés'; });
  document.querySelectorAll('[data-prog="2"]').forEach(e => { e.textContent = g.done + ' / ' + g.total + ' décidés'; });
}
function pulse(el) { el.classList.remove('vpulse'); void el.offsetWidth; el.classList.add('vpulse'); setTimeout(() => el.classList.remove('vpulse'), 3200); }
function scrollCard(id) {
  const c = document.getElementById('vc-p-' + id) || document.getElementById('vc-d-' + id);
  if (c) { c.scrollIntoView({ block: 'nearest' }); pulse(c); }
}

/* ---------- jump to the prototype: the point's screen, with its marker ---------- */
function vgo(id, quiet, si) {
  const p = byId(id); if (!p) return { id, ok: false, why: 'point inconnu' };
  P().closeDialog(); $('#popc').innerHTML = '';
  UI.open = id;
  P().A.point(id + '|' + (si || 0));
  if (!p.screens) return { id, ok: !!document.getElementById('vc-g-' + id), scene: P().S().scene, page: true };
  const m = P().markers().filter(x => x.id === id && !x.off);
  if (!m.length && !quiet) P().toast('Le repère de ce point n\'est pas visible ici : faites défiler l\'écran.', 'warn');
  return { id, ok: m.length > 0, scene: P().S().scene, markers: m.length };
}

/* ---------- reviewer scenes ---------- */
function guide() {
  const g = progress();
  return `<div class="rv_page"><h1>Guide de validation</h1>
  <p class="rv_lead">${esc(V.title)} — prototype ${esc(V.version)} (tâche ${esc(V.task)}).</p>
  ${canStore ? '' : '<div class="rv_warn">Ce navigateur ne garde pas vos réponses : téléchargez le fichier de vos décisions avant de fermer la page.</div>'}
  <div class="rv_grid">
    <section class="rv_box"><h2>En bref</h2><p>Le prototype montre seulement ce qui change par rapport à YouRent 19.1 : des bugs à corriger et des améliorations. Chaque changement est un point <span class="vbadge_ex">V-01</span>, <span class="vbadge_ex">V-02</span>… ; sur l'écran, le repère porte le numéro de son point.</p>
      <ol class="rv_steps"><li>Indiquez votre nom.</li><li>Choisissez un point dans la barre « Points » : son écran s'ouvre. « Aujourd'hui (19.1) » / « Proposé » montre le changement.</li><li>Répondez <b>Oui</b> ou <b>Non</b> dans la barre, et commentez si vous voulez (clic sur le repère).</li><li>Envoyez vos décisions (fichier ou résumé).</li></ol>
      <p class="small muted">Écrans en anglais, données de démonstration ; rien n'est envoyé. ${canStore ? 'Vos réponses restent dans ce navigateur.' : ''}</p></section>
    <section class="rv_box"><div class="rv_form"><label>Votre nom <input class="rv_in" data-vn="name" value="${esc(R.name)}" placeholder="Prénom Nom"></label><label>Votre rôle (facultatif) <input class="rv_in" data-vn="role" value="${esc(R.role)}" placeholder="par exemple : PM"></label></div>
      ${progHtml()}
      <div class="rv_actions"><button type="button" class="btn btn-primary" data-a="vstart">Commencer par V-01 &#8594;</button><button type="button" class="btn btn-secondary" data-a="go" data-v="decisions">Voir toutes les décisions</button></div></section>
  </div>
  <h2 class="rv_h2">Les ${V.points.length} points</h2>
  <div class="rv_steps_list"><div class="rv_stepblk">${V.points.map(p => `<button type="button" class="vrow" data-a="vjump" data-v="${p.id}"><span class="vid">${p.id}</span><span class="vrow_t">${esc(p.title)}</span>${tags(p)}${chip(p)}</button>`).join('')}</div></div>
  <p class="rv_foot"><span class="lnk" data-a="go" data-v="synth">Synthèse des relecteurs (auteur)</span></p></div>`;
}
function pointPage(id) {
  const p = byId(id); if (!p) return '';
  return `<div class="rv_page"><p class="rv_lead">Point sans écran : le changement est dans le code seulement.</p>${card(p, 'g')}</div>`;
}
function matchFilter(p) {
  const st = state(p), c = (peek(p.id).c || '').trim();
  switch (UI.filter) {
    case 'todo': return st === 'todo';
    case 'oui': return st === 'oui' || st === 'part';
    case 'non': return st === 'non' || st === 'part';
    case 'com': return !!c;
    default: return true;
  }
}
function decisions() {
  const f = (id, t) => `<button type="button" class="rv_f ${UI.filter === id ? 'on' : ''}" data-a="vfilter" data-v="${id}">${t}</button>`;
  const cnt = fn => V.points.filter(fn).length;
  const filters = f('all', 'Tous (' + V.points.length + ')') + f('todo', 'À décider (' + cnt(p => state(p) === 'todo') + ')') + f('oui', 'Oui (' + cnt(p => ['oui', 'part'].includes(state(p))) + ')') + f('non', 'Non (' + cnt(p => ['non', 'part'].includes(state(p))) + ')') + f('com', 'Avec commentaire (' + cnt(p => (peek(p.id).c || '').trim()) + ')');
  const row = p => UI.exp[p.id] ? `<div class="rv_exp"><button type="button" class="rv_fold" data-a="vexp2" data-v="${p.id}">Replier &#9650;</button>${card(p, 'd')}</div>`
    : `<div class="rv_row"><button type="button" class="vrow" data-a="vexp2" data-v="${p.id}"><span class="vid">${p.id}</span><span class="vrow_t">${esc(p.title)}</span>${tags(p)}${chip(p)}</button><span class="vyns">${yn(p.id)}</span></div>`;
  const groups = V.groups.map(g => { const ps = V.points.filter(p => p.group === g[0] && matchFilter(p)); return `<section class="rv_grp"><h2>${esc(g[1])} <span class="rv_n">${(n => n + ' point' + (n > 1 ? 's' : ''))(V.points.filter(p => p.group === g[0]).length)}</span></h2><p class="rv_intro">${esc(g[2])}</p>${ps.length ? ps.map(row).join('') : '<p class="muted small">Aucun point avec ce filtre.</p>'}</section>`; }).join('');
  const tech = `<details class="rv_tech"><summary>Références techniques (pour les développeurs)</summary><table class="lst"><tr><th>Point</th><th>Références</th></tr>${V.points.map(p => `<tr><td>${p.id}</td><td class="small">${esc(p.refs || '')}</td></tr>`).join('')}</table></details>`;
  return `<div class="rv_page"><h1>Toutes les décisions</h1>${progHtml()}
    <div class="rv_filters">${filters}<span class="sp"></span><button type="button" class="rv_f" data-a="vexpall" data-v="1">Tout déplier</button><button type="button" class="rv_f" data-a="vexpall" data-v="0">Tout replier</button></div>
    ${groups}
    <section class="rv_grp"><h2>Commentaire général</h2><textarea class="vcom big" data-vg="1" rows="3" placeholder="Une remarque sur l'ensemble ?">${esc(R.general)}</textarea></section>
    ${tech}
    <div class="rv_actions"><button type="button" class="btn btn-primary" data-a="go" data-v="senddec">Envoyer mes décisions &#8594;</button></div></div>`;
}

/* ---------- export ---------- */
const DLAB = { oui: 'OUI', non: 'NON', '': 'À DÉCIDER' };
function exportObj() {
  return {
    format: 'yr-validation/1', project: V.project, version: V.version, task: V.task, title: V.title,
    reviewer: { name: R.name, role: R.role }, date: new Date().toISOString(), progress: progress(),
    points: V.points.map(p => { const d = peek(p.id); return { id: p.id, group: p.group, type: typesOf(p).join(' · '), title: p.title, decision: decidable(p) && !p.subs ? (d.d || null) : null, comment: (d.c || '').trim(), subs: p.subs ? p.subs.map(s => ({ id: s[0], label: s[1], decision: (d.subs || {})[s[0]] || null })) : undefined }; }),
    general: (R.general || '').trim()
  };
}
function exportText(o) {
  o = o || exportObj();
  const g = o.progress, L = [];
  L.push('VALIDATION — ' + V.title, 'Prototype ' + o.version + ' · tâche ' + V.task, 'Relecteur : ' + (o.reviewer.name || '(nom non indiqué)') + (o.reviewer.role ? ' (' + o.reviewer.role + ')' : ''), 'Date : ' + frDate(new Date(o.date)), 'Avancement : ' + g.done + ' / ' + g.total + ' points décidés', '');
  V.groups.forEach(gr => {
    L.push('== ' + gr[1].toUpperCase() + ' ==');
    const ps = o.points.filter(p => p.group === gr[0]);
    if (gr[0] === 'correction') {
      const wc = ps.filter(p => p.comment);
      if (!wc.length) L.push('Aucun commentaire.');
      wc.forEach(p => L.push(p.id + ' · ' + p.title, '    Commentaire : ' + p.comment));
    } else ps.forEach(p => {
      if (p.subs) { L.push(p.id + ' · ' + p.title + ' :'); p.subs.forEach(s => L.push('    ' + s.id + ') ' + s.label + ' : ' + DLAB[s.decision || ''])); }
      else L.push(p.id + ' · ' + p.type + ' · ' + p.title + ' : ' + DLAB[p.decision || '']);
      if (p.comment) L.push('    Commentaire : ' + p.comment);
    });
    L.push('');
  });
  const und = o.points.filter(p => p.group !== 'correction' && (p.subs ? p.subs.some(s => !s.decision) : !p.decision)).map(p => p.id);
  L.push('Points non décidés : ' + (und.length ? und.join(', ') : 'aucun'));
  L.push('Commentaire général : ' + (o.general || '—'));
  return L.join('\n');
}
const slug = s => String(s || 'relecteur').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'relecteur';
function download(name, text, mime) {
  const b = new Blob([text], { type: mime }), a = document.createElement('a');
  a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800);
}
function copyText(text, ta) {
  const fallback = () => { const t = ta || document.createElement('textarea'); if (!ta) { t.value = text; document.body.appendChild(t); } t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; } if (!ta) t.remove(); P().toast(ok ? 'Résumé copié.' : 'Copie impossible : sélectionnez le texte et copiez-le (Ctrl+C).', ok ? '' : 'warn'); };
  if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(() => P().toast('Résumé copié dans le presse-papiers.'), fallback); else fallback();
}
function senddec() {
  const g = progress(), und = decPoints().filter(p => state(p) === 'todo');
  return `<div class="rv_page"><h1>Envoyer mes décisions</h1>
  ${canStore ? '' : '<div class="rv_warn">Vos réponses ne sont gardées qu\'en mémoire : téléchargez le fichier avant de fermer la page.</div>'}
  <div class="rv_grid">
    <section class="rv_box"><h2>Relecteur</h2><div class="rv_form"><label>Votre nom <input class="rv_in ${R.name ? '' : 'need'}" data-vn="name" value="${esc(R.name)}" placeholder="Prénom Nom"></label><label>Votre rôle (facultatif) <input class="rv_in" data-vn="role" value="${esc(R.role)}"></label></div>
      ${progHtml()}
      ${und.length ? `<p><b>${und.length} point${und.length > 1 ? 's' : ''} pas encore décidé${und.length > 1 ? 's' : ''}</b> (vous pouvez quand même envoyer) :</p><div class="rv_und">${und.map(p => `<button type="button" class="vrow" data-a="vjump" data-v="${p.id}"><span class="vid">${p.id}</span><span class="vrow_t">${esc(p.title)}</span>${chip(p)}</button>`).join('')}</div>` : '<p class="rv_ok">Tous les points sont décidés. Merci !</p>'}
      <h2>Commentaire général</h2><textarea class="vcom big" data-vg="1" rows="3" placeholder="Une remarque sur l'ensemble ?">${esc(R.general)}</textarea></section>
    <section class="rv_box"><h2>Votre résumé</h2><textarea id="vs_text" class="rv_txt" readonly rows="16">${esc(exportText())}</textarea>
      <div class="rv_actions"><button type="button" class="btn btn-primary" data-a="vcopy">Copier le résumé</button><button type="button" class="btn btn-secondary" data-a="vdl">Télécharger le fichier (.json)</button></div>
      <p class="rv_send">Envoyez le résumé ou le fichier à l'auteur du prototype, par e-mail ou en commentaire sur la tâche ${esc(V.task)} dans l'ERP.</p>
      <p class="small muted">Le fichier contient : la version du prototype, votre nom et votre rôle, la date, et pour chaque point son numéro, son titre, votre décision et votre commentaire.</p>
      <div class="rv_danger"><button type="button" class="btn btn-link" data-a="vclear">Effacer mes réponses…</button></div></section>
  </div></div>`;
}

/* ---------- synthesis (author) ---------- */
function normalize(o, fname) {
  if (!o || !Array.isArray(o.points)) throw new Error('format inconnu');
  const map = {};
  o.points.forEach(p => { map[p.id] = { d: p.decision || null, c: p.comment || '', subs: {} }; (p.subs || []).forEach(s => { map[p.id].subs[s.id] = s.decision || null; }); });
  return { name: (o.reviewer && o.reviewer.name) || fname || 'Sans nom', role: (o.reviewer && o.reviewer.role) || '', date: o.date || '', version: o.version || '?', project: o.project || '?', general: o.general || '', map, file: fname || '' };
}
function importTexts(list) {
  const res = [];
  list.forEach(([fname, text]) => {
    try { const n = normalize(JSON.parse(text), fname); UI.synth = UI.synth.filter(x => !(x.name === n.name && x.date === n.date)); UI.synth.push(n); res.push({ file: fname, ok: true, warn: n.project !== V.project || n.version !== V.version ? 'autre version (' + n.project + ' ' + n.version + ')' : '' }); }
    catch (e) { res.push({ file: fname, ok: false, why: 'fichier illisible : ce n\'est pas un fichier de décisions exporté par ce prototype' }); }
  });
  UI.lastImport = res;
  if (P().S().scene === 'synth') P().render();
  return res;
}
function rowsFor() {
  const rows = [];
  V.points.forEach(p => {
    if (p.subs) p.subs.forEach(s => rows.push({ id: p.id + ' ' + s[0], pid: p.id, sub: s[0], title: p.title + ' — ' + s[1], group: p.group }));
    else rows.push({ id: p.id, pid: p.id, title: p.title, group: p.group });
  });
  return rows;
}
const cellDec = (rv, r) => { const m = rv.map[r.pid]; if (!m) return null; return r.sub ? (m.subs[r.sub] || null) : m.d; };
const cellCom = (rv, r) => { const m = rv.map[r.pid]; return m && !r.sub ? m.c : ''; };
function synthStats() {
  return rowsFor().map(r => {
    const ds = UI.synth.map(rv => cellDec(rv, r));
    const oui = ds.filter(x => x === 'oui').length, non = ds.filter(x => x === 'non').length;
    const pt = byId(r.pid);
    return Object.assign({}, r, { ds, oui, non, dis: oui > 0 && non > 0, coms: UI.synth.map(rv => cellCom(rv, r)), decidable: decidable(pt) });
  });
}
function synth() {
  const st = synthStats(), dis = st.filter(r => r.dis);
  const imp = UI.lastImport ? `<div class="rv_imp">${UI.lastImport.map(x => x.ok ? `<span class="ok">&#10003; ${esc(x.file)}${x.warn ? ' — ' + esc(x.warn) : ''}</span>` : `<span class="bad">&#10007; ${esc(x.file)} : ${esc(x.why)}</span>`).join('')}</div>` : '';
  const rvh = UI.synth.map((rv, i) => `<th>${esc(rv.name)}${rv.role ? '<div class="small muted">' + esc(rv.role) + '</div>' : ''}<button type="button" class="rv_rm" data-a="vsrm" data-v="${i}" title="Retirer ce relecteur">×</button></th>`).join('');
  const cell = (d, c) => `<td class="sy ${d || ''}">${d === 'oui' ? 'Oui' : d === 'non' ? 'Non' : '<span class="muted">—</span>'}${c ? `<div class="sy_c">${esc(c)}</div>` : ''}</td>`;
  const shown = UI.onlyDis ? dis : st;
  const table = UI.synth.length ? `<table class="lst sy_t"><tr><th>Point</th>${rvh}<th>Oui</th><th>Non</th><th></th></tr>${shown.map(r => `<tr class="${r.dis ? 'dis' : ''} g-${r.group}"><td><b>${esc(r.id)}</b> ${esc(r.title)}</td>${r.ds.map((d, i) => cell(r.decidable ? d : null, r.coms[i])).join('')}<td>${r.decidable ? r.oui : ''}</td><td>${r.decidable ? r.non : ''}</td><td>${r.dis ? '<span class="vchip st-non">Désaccord</span>' : ''}</td></tr>`).join('')}</table>` : '<p class="muted">Aucun fichier importé.</p>';
  const gen = UI.synth.filter(rv => rv.general).map(rv => `<p><b>${esc(rv.name)} :</b> ${esc(rv.general)}</p>`).join('');
  return `<div class="rv_page"><h1>Synthèse des relecteurs</h1><p class="rv_lead">Pour l'auteur du prototype : importez les fichiers .json reçus. Rien n'est envoyé ; tout reste dans cette page.</p>
    <div class="rv_box"><div class="rv_actions" style="margin:0"><label class="btn btn-primary">Importer des fichiers .json<input type="file" id="vsfile" accept=".json,application/json" multiple hidden></label><button type="button" class="btn btn-secondary" data-a="vsself">Ajouter mes réponses de ce navigateur</button>${UI.synth.length ? '<button type="button" class="btn btn-link" data-a="vsclear">Vider la synthèse</button>' : ''}</div>${imp}</div>
    ${UI.synth.length ? `<div class="sy_kpis"><div><b>${UI.synth.length}</b><span>relecteur${UI.synth.length > 1 ? 's' : ''}</span></div><div><b>${st.filter(r => r.decidable && r.oui + r.non === UI.synth.length).length} / ${st.filter(r => r.decidable).length}</b><span>lignes décidées par tous</span></div><div class="${dis.length ? 'bad' : ''}"><b>${dis.length}</b><span>désaccord${dis.length > 1 ? 's' : ''}</span></div><div><b>${st.reduce((n, r) => n + r.coms.filter(Boolean).length, 0)}</b><span>commentaires</span></div></div>
      ${dis.length ? `<section class="rv_grp"><h2>Points où les relecteurs ne sont pas d'accord</h2>${dis.map(r => `<div class="sy_dis"><b>${esc(r.id)} · ${esc(r.title)}</b>${UI.synth.map((rv, i) => `<div>${esc(rv.name)} : <b>${r.ds[i] === 'oui' ? 'Oui' : r.ds[i] === 'non' ? 'Non' : '—'}</b>${r.coms[i] ? ' — « ' + esc(r.coms[i]) + ' »' : ''}</div>`).join('')}</div>`).join('')}</section>` : '<p class="rv_ok">Aucun désaccord.</p>'}
      <div class="rv_filters"><label><input type="checkbox" data-vsdis="1" ${UI.onlyDis ? 'checked' : ''}> Seulement les désaccords</label><span class="sp"></span><button type="button" class="btn btn-secondary btn-sm" data-a="vscsv">Exporter en CSV</button><button type="button" class="btn btn-secondary btn-sm" data-a="vstxt">Exporter en texte</button></div>` : ''}
    ${table}${gen ? `<section class="rv_grp"><h2>Commentaires généraux</h2>${gen}</section>` : ''}
    <p class="rv_foot"><span class="lnk" data-a="go" data-v="guide">Retour au guide</span></p></div>`;
}
const csvq = s => '"' + String(s == null ? '' : s).replace(/"/g, '""') + '"';
function synthCSV() {
  const st = synthStats(), lab = d => d === 'oui' ? 'Oui' : d === 'non' ? 'Non' : '';
  const head = ['Point', 'Groupe', 'Titre'].concat(...UI.synth.map(rv => [rv.name + ' — décision', rv.name + ' — commentaire']), ['Oui', 'Non', 'Désaccord']);
  const lines = [head.map(csvq).join(',')].concat(st.map(r => [r.id, GROUP[r.group].label, r.title].concat(...UI.synth.map((rv, i) => [r.decidable ? lab(r.ds[i]) : '', r.coms[i]]), [r.decidable ? r.oui : '', r.decidable ? r.non : '', r.dis ? 'oui' : '']).map(csvq).join(',')));
  return '\uFEFF' + lines.join('\r\n');
}
function synthText() {
  const st = synthStats(), L = ['SYNTHÈSE — ' + V.title + ' (prototype ' + V.version + ')', 'Relecteurs : ' + UI.synth.map(rv => rv.name + (rv.role ? ' (' + rv.role + ')' : '')).join(', '), 'Date : ' + frDate(new Date()), ''];
  const dis = st.filter(r => r.dis);
  L.push('Désaccords : ' + (dis.length ? dis.map(r => r.id).join(', ') : 'aucun'), '');
  V.groups.forEach(g => {
    L.push('== ' + g[1].toUpperCase() + ' ==');
    st.filter(r => r.group === g[0]).forEach(r => {
      const parts = UI.synth.map((rv, i) => rv.name + ' : ' + (r.decidable ? (r.ds[i] === 'oui' ? 'Oui' : r.ds[i] === 'non' ? 'Non' : '—') : 'info') + (r.coms[i] ? ' (« ' + r.coms[i] + ' »)' : ''));
      if (!r.decidable && !r.coms.some(Boolean)) return;
      L.push(r.id + ' · ' + r.title + (r.dis ? '  [DÉSACCORD]' : ''), '    ' + parts.join(' | '));
    });
    L.push('');
  });
  UI.synth.filter(rv => rv.general).forEach(rv => L.push('Commentaire général de ' + rv.name + ' : ' + rv.general));
  return L.join('\n');
}

/* ---------- actions ---------- */
const ACTIONS = {
  vpanel(v) { R.panel = v === 'open'; save(); after(); },
  vcard(v) { UI.open = v; R.panel = true; save(); renderPanel(); document.body.classList.add('vp-on'); scrollCard(v); if (P().refreshBars) P().refreshBars(); },
  vexp(v) { UI.open = UI.open === v ? null : v; renderPanel(); if (UI.open) scrollCard(v); },
  vexp2(v) { UI.exp[v] = !UI.exp[v]; P().render(); const c = document.getElementById('vc-d-' + v); if (c) c.scrollIntoView({ block: 'nearest' }); },
  vexpall(v) { V.points.forEach(p => { UI.exp[p.id] = v === '1'; }); P().render(); },
  vfilter(v) { UI.filter = v; P().render(); },
  vdec(v) {
    const [id, val, sub] = v.split('|'), d = D(id);
    if (sub) d.subs[sub] = val; else d.d = val;
    save();
    const y = window.scrollY, pv = $('#vpanel .vp_body'), py = pv ? pv.scrollTop : 0;
    if (REVIEW.includes(P().S().scene) || P().S().scene === 'nopoint') P().render(); else after();
    window.scrollTo(0, y); const pv2 = $('#vpanel .vp_body'); if (pv2) pv2.scrollTop = py;
  },
  vgo(v) { const [id, si] = String(v).split('|'); vgo(id, false, Number(si || 0)); },
  vjump(v) { vgo(v); },
  vstart() {
    if (!R.name.trim()) { P().toast('Indiquez d\'abord votre nom.', 'warn'); const i = document.querySelector('[data-vn="name"]'); if (i) { i.focus(); i.classList.add('need'); } return; }
    save(); vgo(V.points[0].id);
  },
  vcopy() { copyText(exportText(), $('#vs_text')); },
  vdl() { if (!R.name.trim()) P().toast('Le fichier ne porte pas de nom : indiquez votre nom à gauche.', 'warn'); download('validation_' + V.project + '_' + V.version + '_' + slug(R.name) + '_' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify(exportObj(), null, 2), 'application/json'); },
  vclear() { P().openDialog({ title: 'Effacer mes réponses ?', body: '<p>Toutes vos décisions, vos commentaires, votre nom et votre commentaire général seront effacés de ce navigateur.</p><p><b>Cela ne peut pas être annulé.</b> Téléchargez d\'abord le fichier si vous voulez le garder.</p>', ok: true, okLabel: 'Effacer', cancelLabel: 'Annuler', danger: true, onOk: 'vclearok' }); },
  vsself() { importTexts([['ce navigateur', JSON.stringify(exportObj())]]); P().render(); },
  vsclear() { UI.synth = []; UI.lastImport = null; P().render(); },
  vsrm(v) { UI.synth.splice(Number(v), 1); P().render(); },
  vscsv() { download('synthese_' + V.project + '_' + V.version + '.csv', synthCSV(), 'text/csv;charset=utf-8'); },
  /* capture helpers (screenshots): #run=vname:Nom|Rôle ; #run=vsimport:<JSON of an exported file> */
  vname(v) { const [n, r] = (v || '').split('|'); R.name = n || ''; R.role = r || ''; save(); P().render(); },
  vsimport(v) { const t = v.trim().charAt(0) === '{' ? v : decodeURIComponent(v); let n = 'relecteur.json'; try { n = 'validation_' + slug(JSON.parse(t).reviewer.name) + '.json'; } catch (e) { /* keep default */ } importTexts([[n, t]]); },
  vcom(v) { const i = v.indexOf('|'); D(v.slice(0, i)).c = v.slice(i + 1); save(); P().render(); },
  vstxt() { download('synthese_' + V.project + '_' + V.version + '.txt', synthText(), 'text/plain;charset=utf-8'); }
};
const OKS = { vclearok() { R = blank(); save(); UI.open = null; P().closeDialog(); P().toast('Vos réponses ont été effacées.'); P().render(); } };

function init() {
  Object.assign(P().A, ACTIONS);
  document.addEventListener('input', ev => {
    const t = ev.target;
    if (t.dataset.vc) { D(t.dataset.vc).c = t.value; save(); return; }
    if (t.dataset.vg) { R.general = t.value; save(); document.querySelectorAll('[data-vg]').forEach(e => { if (e !== t) e.value = t.value; }); const x = $('#vs_text'); if (x) x.value = exportText(); return; }
    if (t.dataset.vn) { R[t.dataset.vn] = t.value; save(); t.classList.toggle('need', t.dataset.vn === 'name' && !t.value.trim()); renderRevNav(); const x = $('#vs_text'); if (x) x.value = exportText(); }
  });
  document.addEventListener('change', ev => {
    const t = ev.target;
    if (t.dataset.vc) { refreshChips(t.dataset.vc); const x = $('#vs_text'); if (x) x.value = exportText(); return; }
    if (t.id === 'vsfile' && t.files && t.files.length) {
      const fs = Array.from(t.files); Promise.all(fs.map(f => f.text().then(tx => [f.name, tx]))).then(importTexts); return;
    }
    if (t.dataset.vsdis) { UI.onlyDis = t.checked; P().render(); }
  });
  window.addEventListener('resize', () => { const pb = $('.pbar'); if (pb) document.documentElement.style.setProperty('--pbh', pb.offsetHeight + 'px'); });
}

window.VUI = { init, after, guide, decisions, senddec, synth, pointPage, yn, tags, state: id => state(byId(id)), oks: OKS };
/* Debug/verification API (used by the automated checks, not by the reviewer) */
window.VALAPI = {
  key: KEY, canStore: () => canStore, answers: () => JSON.parse(JSON.stringify(R)), exportObj, exportText, importTexts, synthCSV, synthText, synthStats,
  checkLinks() { return V.points.map(p => vgo(p.id, true)); },
  checkBadges() { return V.points.filter(p => p.screens).map(p => { vgo(p.id, true); const b = P().markers().find(x => x.id === p.id && !x.off); if (!b) return { id: p.id, marker: false }; b.el.click(); const c = document.getElementById('vc-p-' + p.id); return { id: p.id, marker: true, card: !!c }; }); }
};
})();
