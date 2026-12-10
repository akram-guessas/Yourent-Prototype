/* Prototype V5 shell, revision 2 (French) — navigation by validation point (V-xx), the point's screen with its
   V markers, Today / Proposed switch, and the bridge to the validation system (window.PROTO for vsys.js). The Odoo screens themselves are drawn by odoo_frame.js (window.OF). */
(function () {
'use strict';
const C = window.C, OF = window.OF;
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const SCREEN_KEYS = ['lease', 'myrent', 'irisbox'];
const REVIEW = ['guide', 'decisions', 'senddec', 'synth'];
const POINTS = () => window.VAL.points;
const pt = id => POINTS().find(p => p.id === id);

/* ---------- state ---------- */
const fresh = keep => ({ scene: keep ? keep.scene : 'guide', pid: keep ? keep.pid : null, mode: 'prop', cs: { lease: 'nonres', myrent: 'blocked', irisbox: 'blocked' }, tab: {}, addr: null });
let S = fresh();
/* the point, screen, tab and mode survive a reload; the answers are kept by vsys.js */
const SKEY = 'yr_proto_myrent-irisbox_v5r2_screen';
function saveScreen() { try { localStorage.setItem(SKEY, JSON.stringify({ scene: S.scene, pid: S.pid, mode: S.mode, cs: S.cs, tab: S.tab })); } catch (e) { /* no storage */ } }
function loadScreen() { try { const x = JSON.parse(localStorage.getItem(SKEY) || 'null'); if (x && x.scene) S = Object.assign(fresh(), x, { addr: null }); } catch (e) { /* ignore */ } }
const scr = () => C.SCREENS[S.scene];
const cse = () => scr().cases.find(c => c.k === S.cs[S.scene]) || scr().cases[0];
const tabOf = c => S.tab[S.scene + ':' + c.k] || c.tab;

/* ---------- derivations (each one edits the captured DOM in the frame; names used in content.js) ---------- */
const btnTpl = () => { const t = document.createElement('div'); t.innerHTML = window.DOM.snaps.lease2_onboarding; return t.querySelector('[name=lease_registration_actions] [name=action_new_myrent]').outerHTML; };
function leaseSection() { return OF.q('[name=lease_registration]'); }
function hint(text) {
  const s = leaseSection(); let p = s.querySelector(':scope > p.o_yr_hint');
  if (!p) { p = OF.doc().createElement('p'); p.className = 'o_yr_hint'; s.appendChild(p); }
  p.textContent = text;
}
const DERIV = {
  leaseNotRegistered() { const s = leaseSection(); const f = s.querySelector('[name=myrent_id]'); if (f) f.remove(); hint('Not registered yet.'); },
  leaseBtnMyRent() { const a = OF.q('[name=lease_registration_actions]'); if (!a.querySelector('[name=action_new_myrent]')) a.insertAdjacentHTML('beforeend', btnTpl()); },
  leaseBtnIris() {
    const a = OF.q('[name=lease_registration_actions]'); if (a.querySelector('[name=action_new_irisbox]')) return;
    const b = OF.frag(btnTpl()); b.setAttribute('name', 'action_new_irisbox'); b.setAttribute('invisible', 'not show_register_irisbox');
    b.querySelector('span').textContent = 'Register in IrisBox'; a.appendChild(b);
  },
  leaseNoButton() { OF.q('[name=lease_registration_actions]').innerHTML = ''; },
  leaseHintNonRes() { hint('YouRent does not register non-residential leases.'); },
  /* lease 19 shown as a non-residential lease: the property type pill of the record row as Odoo draws a
     non-residential type (grey "other" colour), with the demo base's non-residential type "Business" */
  leaseNonResType() { OF.qa('.o_yr_rrow_pill.o_yr_pill_residential').forEach(p => { p.classList.replace('o_yr_pill_residential', 'o_yr_pill_other'); p.textContent = 'Business'; }); },
  manualNoSend() { OF.setHeader(''); },
  signedSoon() { OF.setDateText('date_signed', C.DEADLINE.soon.sig); },
  status(v) { OF.setStatus(v); },
  noHeader() { OF.setHeader(''); },
  noSignature() { OF.setDateText('date_signed', ''); },
  noMeter() { ['electric_counter', 'electricMeterNumber', 'electricMeterEanCode'].forEach(f => OF.setInput(f, '')); },
  docsReadonly() {
    OF.docsReadonly();
    const sect = OF.q('[name=documents_to_send]');
    if (sect) { const t = sect.querySelector('.o_yr_sect_title'); if (t) t.textContent = 'Documents sent'; }
    /* a document that was not sent has no line any more (no empty "Inventory contract") */
    ['lease_contract', 'inventory_contract'].forEach(k => {
      const box = OF.q(`.o_yr_myrent_file[name="${k}"]`); if (!box || box.querySelector('a.o_form_uri')) return;
      const cell = box.closest('.o_cell'); if (!cell) return; const lab = cell.previousElementSibling; cell.remove(); if (lab) lab.remove();
    });
  },
  deadline(k) {
    if (!OF.q('[name=date_signed]')) return;
    OF.addDatePairAfter('date_signed', 'registration_deadline', 'Registration deadline', C.DEADLINE[k].dl);
  },
  badges(list) { OF.setBadges(list.split(',').filter(Boolean).map(k => C.A[k])); },
  chatter(list) { OF.addChatter(list.split(',').filter(Boolean).map(k => C.M[k])); },
  meterCreatable() { /* no visible change at rest: "Create and edit..." shows in the field's dropdown */ },
  cardRefusedMR() { OF.docCards((c, i) => { if (i === 0) { OF.cardStatus(c, 'REJ'); OF.cardLine(c, 'fa-exclamation-triangle', 'Rejection Reason:', `<span>${esc(C.MR_SHOWN)}</span>`, 'o_yr_myrent_doc_rejected'); } }); },
  cardRefusedIB() { OF.docCards((c, i) => { if (i === 0) { OF.cardStatus(c, 'REJ'); OF.cardLine(c, 'fa-exclamation-triangle', 'Rejection Reason:', `<span>${esc(C.IB_REASON)}</span>`, 'o_yr_myrent_doc_rejected'); } }); },
  cardRegisteredMR() { OF.docCards(c => { OF.cardStatus(c, 'REG'); OF.cardLine(c, 'fa-file-pdf-o', 'Certificate:', '<span>certificate_2026120800004045086.pdf</span>'); OF.cardNoTrash(c); }); },
  cardRegisteredIB() { OF.docCards((c, i) => { OF.cardStatus(c, 'REG'); if (i === 0) OF.cardLine(c, 'fa-file-pdf-o', 'Certificate:', '<span>certificate_LR-261208-230053.pdf</span>'); OF.cardNoTrash(c); }); }
};
/* ordered so that fields exist before the chatter / badges measure the page */
function applyDerivs(list) {
  list.forEach(d => { const i = d.indexOf(':'); const n = i < 0 ? d : d.slice(0, i), v = i < 0 ? undefined : d.slice(i + 1); if (DERIV[n]) DERIV[n](v); else console.warn('no derivation', n); });
}
/* the property address opened (yr_address "parts"), transplanted from the captured open state of the same widget on a
   record with the same property; parts named in addr.bad are shown as invalid (how Odoo marks a field to fix) */
function addrSource() {
  const c = cse();
  if (S.scene === 'myrent' && c.k === 'blocked') return 'reg7_address_open';
  if (S.scene === 'irisbox' && (c.k === 'blocked' || c.k === 'soon')) return 'reg3_address_open';
  return 'reg4_address_open'; /* lease 21 records (#4, #5 and the new records opened from lease 21) */
}
function openAddress(addr) {
  const field = OF.q('.o_field_yr_address[name=PropertyAddressStreetMap]'); if (!field) return;
  const t = OF.doc().createElement('template'); t.innerHTML = window.DOM.snaps[addr.from || addrSource()];
  const open = t.content.querySelector('.o_field_yr_address[name=PropertyAddressStreetMap]'); if (!open) return;
  field.replaceWith(open);
  open.querySelectorAll('input').forEach(i => i.setAttribute('readonly', ''));
  (addr.bad || []).forEach(n => {
    const w = open.querySelector(`.o_yr_addrx_cell [name=${n}]`); if (!w) return;
    w.classList.add('o_field_invalid'); const l = w.closest('.o_yr_addrx_cell').querySelector('label'); if (l) l.classList.add('o_field_invalid');
  });
}

/* ---------- render ---------- */
function render() {
  document.body.classList.toggle('frame', SCREEN_KEYS.includes(S.scene));
  if (SCREEN_KEYS.includes(S.scene)) syncPoint();
  refreshBars();
  if (SCREEN_KEYS.includes(S.scene)) renderFrame();
  else renderPage();
  window.VUI.after();
  saveScreen();
}
/* the current point must own the screen shown (e.g. after Save in Lease dates, which leads to "Délai proche") */
function owns(p, scene, k) { return p && (p.screens || []).some(s => s.scene === scene && s.k === k); }
function syncPoint() {
  const k = S.cs[S.scene];
  if (owns(pt(S.pid), S.scene, k)) return;
  const q = POINTS().find(p => owns(p, S.scene, k)); if (q) S.pid = q.id;
}
/* order matters: derivations, then the 19.1 layout for this width (chatter aside or under the form), then the lists
   and the alert line are measured on the final layout, again after the next paint, and on every resize */
function renderFrame(keepScroll) {
  const c = cse(), tab = tabOf(c);
  const y = keepScroll ? OF.getScroll() : 0;
  OF.setPage(c.tabs[tab]);
  applyDerivs(S.mode === 'prop' ? c.dProp : c.dToday);
  if (S.addr && S.addr.tab === tab) openAddress(S.addr);
  refit();
  OF.setScroll(y);
  if (!keepScroll && c.focus) OF.reveal(c.focus);
  drawMarks();
  requestAnimationFrame(() => { OF.fitBadges(); placeMarks(); });
}
function refit() {
  OF.layout();
  if (S.mode === 'prop' || OF.doc().documentElement.clientWidth < 1400) OF.fitLists();
  OF.fitBadges();
}
function renderPage() {
  const sc = $('#scene');
  if (S.scene === 'guide') sc.innerHTML = window.VUI.guide();
  else if (S.scene === 'decisions') sc.innerHTML = window.VUI.decisions();
  else if (S.scene === 'senddec') sc.innerHTML = window.VUI.senddec();
  else if (S.scene === 'synth') sc.innerHTML = window.VUI.synth();
  else if (S.scene === 'nopoint') sc.innerHTML = window.VUI.pointPage(S.pid);
  clearMarks();
}

/* ---------- bars: list of points, then the current point (screens, Oui / Non, Today / Proposed) ---------- */
function refreshBars() {
  const cur = (SCREEN_KEYS.includes(S.scene) || S.scene === 'nopoint') ? S.pid : null;
  $('#screen_row').innerHTML = `<span class="pbar_lbl">Points :</span><nav class="pbar_pts">${POINTS().map(p => `<button type="button" data-a="point" data-v="${p.id}" class="vpt st-${window.VUI.state(p.id)} ${cur === p.id ? 'on' : ''}" title="${esc(p.title)}">${p.id}</button>`).join('')}</nav>`;
  const el = $('#chg');
  const p = cur && pt(cur);
  if (!p) { el.innerHTML = ''; setPbh(); return; }
  const scrs = (p.screens || []).map((s, i) => `<button type="button" data-a="point" data-v="${p.id}|${i}" class="${SCREEN_KEYS.includes(S.scene) && s.scene === S.scene && s.k === S.cs[S.scene] ? 'on' : ''}">${esc(s.label)}</button>`).join('');
  let h = `<div class="pt_head"><span class="vid">${p.id}</span>${window.VUI.tags(p)}<b class="pt_title">${esc(p.title)}</b><span class="vyns">${window.VUI.yn(p.id)}</span>${S.scene === 'nopoint' ? '' : `<span class="lnk small" data-a="vcard" data-v="${p.id}">commenter</span>`}</div>`;
  if (SCREEN_KEYS.includes(S.scene)) {
    const c = cse();
    h += `<div class="pt_row">${p.screens.length > 1 ? `<span class="pbar_lbl">Écrans :</span><div class="pbar_seg">${scrs}</div>` : ''}<div class="pbar_seg mode" style="margin-left:auto"><button type="button" data-a="mode" data-v="today" class="${S.mode === 'today' ? 'on' : ''}">Aujourd'hui (19.1)</button><button type="button" data-a="mode" data-v="prop" class="prop ${S.mode === 'prop' ? 'on' : ''}">Proposé</button></div></div>`;
    const lbl = S.mode === 'today' ? 'Aujourd\'hui' : 'Proposé', txt = S.mode === 'today' ? p.today : p.proposal;
    const base = S.mode === 'today' ? (c.todayLabel || (c.derived ? 'Écran dérivé' : 'Capture réelle')) : (c.derived ? 'Écran dérivé' : 'Base : capture réelle');
    h += `<div class="pt_txt"><b>${lbl} :</b> ${esc(txt)}</div><div class="prov"><b>${esc(base)}</b> · ${esc(c.prov)}</div>`;
  }
  el.innerHTML = h;
  setPbh();
}

/* ---------- V markers: the id of the point, beside its target (never over it); click = the point's card ---------- */
let marks = [];
function clearMarks() { $('#pins').innerHTML = ''; marks = []; }
function markList() { const c = cse(); return (S.mode === 'prop' ? c.marks : c.today) || []; }
function drawMarks() {
  clearMarks();
  markList().forEach(([id, sel, side]) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'vbadge vmark st-' + window.VUI.state(id) + (id === S.pid ? ' cur' : '');
    b.dataset.a = 'vcard'; b.dataset.v = id; b.title = id + ' : ' + ((pt(id) || {}).title || '');
    b.textContent = id;
    $('#pins').appendChild(b); marks.push({ el: b, id, sel, side: side || 'r' });
  });
  placeMarks();
}
/* box of what the element shows: union of its visible text and of its boxed parts (inputs, buttons, badges, toggles),
   not the full width of a block, so that 'r' sits right after the content */
const BOXED = 'button,input,textarea,select,img,svg,.badge,.o_yr_alpill,.btn,.o_boolean_toggle,.form-check,.o_statusbar_status';
function boxOf(el) {
  const d = el.ownerDocument, rs = [];
  if (el.matches(BOXED)) rs.push(el.getBoundingClientRect());
  else {
    el.querySelectorAll(BOXED).forEach(e => { if (!e.parentElement.closest(BOXED) || e.parentElement.closest(BOXED) === el) rs.push(e.getBoundingClientRect()); });
    const tw = d.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n;
    while ((n = tw.nextNode())) { if (!n.textContent.trim() || n.parentElement.closest(BOXED)) continue; const rg = d.createRange(); rg.selectNodeContents(n); Array.from(rg.getClientRects()).forEach(r => rs.push(r)); }
  }
  const ok = rs.filter(r => r.width > 0 && r.height > 0);
  if (!ok.length) return el.getBoundingClientRect();
  const u = { left: Math.min(...ok.map(r => r.left)), top: Math.min(...ok.map(r => r.top)), right: Math.max(...ok.map(r => r.right)), bottom: Math.max(...ok.map(r => r.bottom)) };
  u.width = u.right - u.left; u.height = u.bottom - u.top; return u;
}
/* a spot is free when no text and no boxed part (button, input, badge…) of the frame is under it */
function isContentAt(el, x, y) {
  if (!el || el.tagName === 'HTML' || el.tagName === 'BODY') return false;
  if (el.closest(BOXED)) return true;
  const d = el.ownerDocument;
  return Array.from(el.childNodes).some(n => { if (n.nodeType !== 3 || !n.textContent.trim()) return false; const rg = d.createRange(); rg.selectNodeContents(n); return Array.from(rg.getClientRects()).some(r => x >= r.left - 2 && x <= r.right + 2 && y >= r.top - 1 && y <= r.bottom + 1); });
}
function freeSpot(x, y, w, h) {
  const d = OF.doc();
  return [[x + 2, y + 2], [x + w - 2, y + 2], [x + 2, y + h - 2], [x + w - 2, y + h - 2], [x + w / 2, y + h / 2]].every(([a, b]) => !isContentAt(d.elementFromPoint(a, b), a, b));
}
function placeMarks() {
  const W = $('#pins').clientWidth, H = $('#pins').clientHeight, done = [];
  marks.forEach(m => {
    const el = m.el, tgt = OF.q(m.sel);
    const modal = OF.q('.o-overlay-container .o_dialog');
    const inModal = modal && tgt && modal.contains(tgt);
    const area = OF.rectOf('.o_action_manager .o_content'), top = inModal ? 0 : (area ? area.top : 0);
    const r = tgt && boxOf(tgt);
    if (!r || !r.width || (modal && !inModal) || r.bottom < top + 4 || r.top < top - 2 || r.top > H - 10) { el.classList.add('off'); return; }
    el.classList.remove('off');
    const w = el.offsetWidth || 36, h = el.offsetHeight || 18, mid = r.top + Math.min(r.height, 24) / 2 - h / 2;
    const at = { r: [r.right + 6, mid], l: [r.left - w - 6, mid], t: [r.left, r.top - h - 3], b: [r.left, r.bottom + 3] };
    const order = { r: 'rtlb', l: 'ltrb', t: 'trbl' }[m.side] || 'rtlb';
    const hitsMark = (x, y) => done.some(o => x < o.x + o.w + 3 && o.x < x + w + 3 && y < o.y + o.h && o.y < y + h);
    let best = null;
    for (const s of order) {
      let [x, y] = at[s];
      for (let k = 0; k < 8 && hitsMark(x, y); k++) x += w + 4;
      if (x < 2 || x > W - w - 2 || y < top || y > H - h) continue;
      if (freeSpot(x, y, w, h)) { best = [x, y]; break; }
    }
    if (!best) { let [x, y] = at[m.side] || at.r; while (hitsMark(x, y)) x += w + 4; best = [Math.min(Math.max(2, x), W - w - 2), Math.max(top + 1, y)]; }
    el.style.left = best[0] + 'px'; el.style.top = best[1] + 'px';
    done.push({ x: best[0], y: best[1], w, h });
  });
}
function setPbh() { const pb = $('.pbar'); if (pb) document.documentElement.style.setProperty('--pbh', pb.offsetHeight + 'px'); }
function revealPoint(sc) {
  const sel = sc && sc.reveal || ((markList().find(m => m[0] === S.pid) || [])[1]);
  /* scroll only when the target is not already well inside the form area */
  const r = sel && OF.rectOf(sel), area = OF.rectOf('.o_action_manager .o_content');
  if (r && area && (r.top < area.top + 30 || r.bottom > area.bottom - 10)) OF.reveal(sel);
  placeMarks();
  const m = marks.find(x => x.id === S.pid && !x.el.classList.contains('off'));
  if (m) { m.el.classList.remove('vpulse'); void m.el.offsetWidth; m.el.classList.add('vpulse'); }
}

/* ---------- Odoo-side interactions ---------- */
const TENANT_DLG = { reg7_registration_data: i => 'tenant_reg7_' + i, reg3_registration_data: () => 'tenant_reg3' };
function tenantDialog(i) {
  const c = cse(), snap = c.tabs[tabOf(c)];
  const f = TENANT_DLG[snap];
  OF.openDialog(f ? f(i) : 'tenant_reg5');
}
/* document dialog: same status and reason as the card (V-07); once sent, "Add contract" is gone in the proposal (V-06) */
function docDialog() {
  const c = cse();
  const name = S.scene === 'irisbox' ? 'document_reg4' : 'document_reg5';
  OF.openDialog(name, d => {
    const deriv = S.mode === 'prop' ? c.dProp : c.dToday;
    const unEmpty = (w, n) => { w.classList.remove('o_field_empty'); const l = d.querySelector(`label[for="${n}_0"]`); if (l) l.classList.remove('o_form_label_empty'); };
    const st = deriv.includes('status:rejected') ? ['REJ', 'REJECTED'] : deriv.includes('status:registered') ? ['REG', 'REGISTERED'] : null;
    if (st) { const sp = d.querySelector('[name=status] span'); if (sp) { sp.setAttribute('raw-value', st[0]); sp.textContent = st[1]; } }
    if (deriv.includes('cardRefusedMR') || deriv.includes('cardRefusedIB')) {
      const w = d.querySelector('[name=rejection_reason]');
      if (w) { unEmpty(w, 'rejection_reason'); w.innerHTML = `<span>${esc(deriv.includes('cardRefusedMR') ? C.MR_SHOWN : C.IB_REASON)}</span>`; }
    }
    if (deriv.includes('cardRegisteredMR') || deriv.includes('cardRegisteredIB')) {
      const w = d.querySelector('[name=certificate]');
      const f = S.scene === 'irisbox' ? 'certificate_LR-261208-230053.pdf' : 'certificate_2026120800004045086.pdf';
      if (w) { unEmpty(w, 'certificate'); w.innerHTML = `<div class="o_many2one"><a class="o_form_uri text-truncate d-inline-block w-100 align-bottom" href="#" data-tooltip="${f}">${f}</a></div>`; }
    }
    if (S.mode === 'prop') d.querySelectorAll('[name=certificate_information_actions] button').forEach(b => { if (/Add contract/.test(b.textContent)) b.remove(); });
  });
}
/* "Lease dates" (existing dialog) + the "Signed on" row the proposal adds: a field added to an existing dialog,
   cloned from the dialog's own empty "Notice by" date row (marker V-08). Values of the IRISbox draft (#3). */
function datesDialog() {
  OF.openDialog('lease_dates', d => {
    const setBtn = (n, v) => { const b = d.querySelector(`[name=${n}] button`); if (b) { b.textContent = v; b.setAttribute('value', v); } };
    setBtn('date_start', 'Sep 8, 2026'); setBtn('date_end', 'Dec 7, 2026');
    const du = d.querySelector('[name=duration] input'); if (du) du.setAttribute('value', '3');
    if (S.mode !== 'prop') return;
    const lc = d.querySelector('[name=notice_date]').closest('.o_cell'), ll = lc.previousElementSibling;
    const l2 = ll.cloneNode(true), c2 = lc.cloneNode(true);
    l2.querySelector('label').textContent = 'Signed on'; l2.querySelector('label').setAttribute('for', 'date_signature_0');
    const w = c2.querySelector('.o_field_widget'); w.setAttribute('name', 'date_signature');
    const i = c2.querySelector('input'); if (i) { i.id = 'date_signature_0'; i.setAttribute('data-field', 'date_signature'); i.setAttribute('value', ''); }
    const endCell = d.querySelector('[name=date_end]').closest('.o_cell');
    endCell.after(l2, c2);
    const grid = endCell.parentElement;
    if (grid && grid.style.gridTemplateColumns) {
      grid.style.gridTemplateColumns = 'max-content minmax(0px, 1fr)';
      const lw = Math.max(...Array.from(grid.children).filter(e => e.classList.contains('o_wrap_label')).map(e => e.getBoundingClientRect().width));
      grid.style.gridTemplateColumns = Math.ceil(lw) + 'px minmax(0px, 1fr)';
    }
    OF.markInvalid(w, true);
  });
}
/* clicks inside Odoo dialogs that the prototype handles (return true when handled) */
function onDialogClick(name, t) {
  if (name === 'lease_dates' && t.closest('[name=date_signature]')) {
    /* simulated date picker: the example date of the "Délai proche" state */
    const i = t.closest('[name=date_signature]').querySelector('input'); i.setAttribute('value', C.DEADLINE.soon.sig); i.value = C.DEADLINE.soon.sig;
    const w = t.closest('[name=date_signature]'); w.classList.remove('o_field_invalid');
    const l = OF.q('label[for="date_signature_0"]'); if (l) l.classList.remove('o_field_invalid');
    return true;
  }
  return false;
}
function runAlert(it) {
  const a = it.action, c = cse();
  if (!a) return;
  const goTab = t => { if (t && tabOf(c) !== t) { S.tab[S.scene + ':' + c.k] = t; renderFrame(); window.VUI.after(); } };
  if (a.type === 'dialog') return OF.openDialog(a.dlg);
  if (a.type === 'dates') return datesDialog();
  if (a.type === 'doc') { goTab('Registration Info'); return docDialog(); }
  if (a.type === 'field') {
    goTab(a.tab);
    if (OF.markInvalid(a.sel)) (a.more || []).forEach(x => OF.markInvalid(x, true));
    placeMarks(); return;
  }
  if (a.type === 'address') {
    S.addr = { tab: a.tab, from: a.from, bad: a.bad }; S.tab[S.scene + ':' + c.k] = a.tab;
    renderFrame(); window.VUI.after();
    OF.reveal('.o_field_yr_address[name=PropertyAddressStreetMap]'); placeMarks();
    return;
  }
  if (a.type === 'meter') { goTab(a.tab); OF.markInvalid('[name=electric_counter]'); placeMarks(); }
}
function onFrameClick(t, ev) {
  const btn = t.closest('button, a.btn, label.o_select_file_button');
  const row = t.closest('tr.o_data_row');
  const c = S.scene === 'lease' ? null : cse();
  /* lease */
  if (btn && /action_new_(myrent|irisbox)/.test(btn.getAttribute('name') || '')) { ev.preventDefault(); return toast('Aujourd\'hui ce bouton ouvre un nouvel enregistrement, même pour ce bail (V-01).', 'warn'); }
  /* registration header */
  const name = btn && btn.getAttribute('name');
  if (name === 'action_register_lease' || name === 'action_register_irixbox_lease') { ev.preventDefault(); if (c.k === 'blocked' && S.mode === 'prop') return toast('Brouillon bloqué : corrigez d\'abord les points signalés.', 'warn'); return toast('Prototype : rien n\'est envoyé.'); }
  if (btn && /Finalize/.test(btn.textContent)) {
    ev.preventDefault();
    if (S.mode === 'today') { toast('Aujourd\'hui : IRISbox refuse « Finalize » avec ce message brut et la fiche reste « Sent » (V-10).', 'warn'); return A.zoom('t_finalize_error.jpg'); }
    if (c.k === 'locate') return OF.messageDialog('Invalid Operation', 'This registration cannot be finalized yet: the building address has no identifier from the Brussels address register, and IRISbox needs it to finalize. YouRent sends it as soon as it has it; the alert "Building address not located in the Brussels address register" stays on this registration until then.');
    return toast('Prototype : rien n\'est envoyé.');
  }
  if (btn && /Update|Check status|Send to IrisBox|Create a requester|Upload your file|Add documents|Add contract|Add certificate|Send message|Log note|Activity|New/.test(btn.textContent)) { ev.preventDefault(); return toast('Prototype : ce bouton ne fait rien ici (rien n\'est envoyé ni sauvegardé).'); }
  if (t.closest('[name=action_irisbox_delete_document], .o_kanban_record .text-end button')) { ev.preventDefault(); return toast('Prototype : suppression désactivée.'); }
  /* address widget */
  if (t.closest('.o_yr_addrx_done')) { ev.preventDefault(); S.addr = null; return renderFrame(true); }
  if (t.closest('.o_field_yr_address[name=PropertyAddressStreetMap] .o_yr_addrx_read') && c) {
    ev.preventDefault();
    S.addr = { tab: tabOf(c), from: addrSource() }; renderFrame(true); placeMarks(); return;
  }
  /* meter field: "Create and edit..." in the proposal */
  if (t.closest('.o_field_widget[name=electric_counter]') && c) {
    ev.preventDefault();
    if (S.mode === 'prop' && c.dProp.includes('meterCreatable')) { OF.openM2oDropdown('electric_counter', ''); return; }
    return toast('Aujourd\'hui : ce champ ne permet pas de créer un compteur (V-09).');
  }
  /* rows and cards */
  if (row && row.closest('[name=tenant_ids]')) { ev.preventDefault(); return tenantDialog(Array.from(row.parentNode.children).filter(r => r.classList.contains('o_data_row')).indexOf(row)); }
  if (t.closest('.o_kanban_record:not(.o_kanban_ghost)') && c) { ev.preventDefault(); return docDialog(); }
  /* everything else a PM may try: say it plainly instead of doing nothing */
  if (btn || row || t.closest('.oe_stat_button, .o_statusbar_status button, .o_breadcrumb a, .breadcrumb a')) { ev.preventDefault(); return toast('Prototype : ce clic ne fait rien ici (écran capturé, rien n\'est envoyé ni sauvegardé).'); }
}
function onDialogSave(name) {
  if (name === 'message') { OF.closeDialog(); return; }
  if (name === 'lease_dates' && S.mode === 'prop') {
    const i = OF.q('.o_dialog [name=date_signature] input');
    if (!i || !i.getAttribute('value')) return toast('Cliquez d\'abord dans le champ « Signed on » : il prend une date d\'exemple.', 'warn');
    OF.closeDialog(); toast('Prototype : date de signature notée (rien n\'est sauvegardé). Le badge disparaît, la date limite se calcule et l\'alerte de délai apparaît (V-03).');
    return goCase('irisbox', 'soon');
  }
  if (name === 'counter_new') { OF.closeDialog(); toast('Prototype : compteur créé (simulation, rien n\'est sauvegardé).'); return; }
  OF.closeDialog(); toast('Prototype : rien n\'est sauvegardé.');
}
function onM2o(kind) {
  if (kind === 'create_edit') OF.openDialog('counter_new', d => { const i = d.querySelector('[name=name] input'); if (i) i.setAttribute('value', 'ELEC-22-001'); });
  else toast('Prototype : création rapide simulée.');
}

/* ---------- navigation ---------- */
function goCase(screen, k) { S.scene = screen; S.cs[screen] = k; S.addr = null; render(); }
const A = {
  go(v) { S.scene = v; S.addr = null; render(); window.scrollTo(0, 0); },
  /* a point: its screen (index si) in Proposed mode with its marker, or its page when it has no screen */
  point(v) {
    const [id, si] = String(v).split('|'), p = pt(id); if (!p) return;
    S.pid = id; S.addr = null; OF.closeDialog();
    if (!p.screens) { S.scene = 'nopoint'; render(); window.scrollTo(0, 0); return; }
    const sc = p.screens[Number(si || 0)] || p.screens[0];
    S.scene = sc.scene; S.cs[sc.scene] = sc.k; S.mode = 'prop';
    if (sc.tab) S.tab[sc.scene + ':' + sc.k] = sc.tab; else delete S.tab[sc.scene + ':' + sc.k];
    render(); revealPoint(sc);
  },
  case(v) { S.cs[S.scene] = v; S.addr = null; render(); },
  mode(v) { S.mode = v; S.addr = null; const keep = SCREEN_KEYS.includes(S.scene); if (keep) { const y = OF.getScroll(); render(); OF.setScroll(y); placeMarks(); } else render(); },
  tab(v) { const c = cse(); if (c.tabs[v]) { S.tab[S.scene + ':' + c.k] = v; S.addr = null; render(); } else toast('Prototype : cet onglet n\'est pas capturé ici.'); },
  run(v) { (v || '').split(';').forEach(st => { const i = st.indexOf(':'), a = i < 0 ? st : st.slice(0, i), x = i < 0 ? undefined : st.slice(i + 1); if (A[a]) A[a](x, document.body, { target: null }); }); },
  reset() { S = fresh(S); render(); toast('Démo remise à zéro. Vos décisions sont gardées.'); },
  zoom(v) { const z = document.createElement('div'); z.className = 'zoom_bg'; z.dataset.a = 'unzoom'; z.innerHTML = `<img src="${img(v)}" alt=""><span class="cap">Capture réelle du 8 décembre 2026 : la fenêtre d'erreur d'Odoo après « Finalize ». Cliquer pour fermer.</span>`; document.body.appendChild(z); },
  unzoom() { const z = $('.zoom_bg'); if (z) z.remove(); }
};
function img(n) { return (window.IMG || {})[n] || ('img/' + n); }
function toast(msg, kind) {
  $('#toast').innerHTML = ''; /* one toast at a time */
  const t = document.createElement('div'); t.className = 't' + (kind ? ' ' + kind : ''); t.textContent = msg;
  $('#toast').appendChild(t); setTimeout(() => t.remove(), 4200);
}
/* shell dialog used by vsys (clear answers) */
let dlgOk = null;
function openDialog(o) {
  dlgOk = o.onOk || null;
  $('#dlg').innerHTML = `<div class="dlg_bg"><div class="dlg" role="dialog" aria-modal="true"><div class="dlg_h">${esc(o.title)}</div><div class="dlg_b">${o.body || ''}</div><div class="dlg_f">${o.ok ? `<button type="button" class="btn ${o.danger ? 'danger' : 'btn-primary'}" data-a="dlgok">${esc(o.okLabel || 'OK')}</button>` : ''}<button type="button" class="btn btn-secondary" data-a="dlgcancel">${esc(o.cancelLabel || 'Fermer')}</button></div></div></div>`;
}
function closeDialog() { $('#dlg').innerHTML = ''; OF.closeDialog(); }
A.dlgok = () => { const f = dlgOk && window.VUI.oks[dlgOk]; if (f) f(); else closeDialog(); };
A.dlgcancel = () => closeDialog();

/* ---------- boot ---------- */
window.PROTO = { A, S: () => S, render, refreshBars, openDialog, closeDialog, toast, img, resetDemo() { S = fresh(S); render(); },
  screenPoints() { if (!SCREEN_KEYS.includes(S.scene)) return S.pid ? [S.pid] : []; const ids = [S.pid].concat(markList().map(m => m[0])); return ids.filter((x, i) => x && ids.indexOf(x) === i); },
  markers() { return marks.map(m => ({ id: m.id, el: m.el, off: m.el.classList.contains('off') })); } };
document.addEventListener('click', ev => {
  const el = ev.target.closest('[data-a]'); if (!el) return;
  const a = el.dataset.a; if (!A[a]) return;
  ev.preventDefault(); A[a](el.dataset.v, el, ev);
});
window.addEventListener('resize', () => { setPbh(); placeMarks(); });
OF.mount($('#odoo'), {
  alert: runAlert, click: onFrameClick, tab: v => A.tab(v), scroll: placeMarks,
  dialogSave: onDialogSave, dialogClick: onDialogClick, dialogClosed() {}, m2o: onM2o,
  resized() { if (SCREEN_KEYS.includes(S.scene)) { OF.layout(); if (S.mode === 'prop' || OF.doc().documentElement.clientWidth < 1400) OF.fitLists(); } }
});
window.VUI.init();
/* capture helper: #run=go:myrent;case:blocked;mode:prop */
function runHash() {
  const m = location.hash.match(/run=([^&]+)/); if (!m) return;
  decodeURIComponent(m[1]).split(';').forEach(st => { const i = st.indexOf(':'), a = i < 0 ? st : st.slice(0, i), v = i < 0 ? undefined : st.slice(i + 1); if (A[a]) A[a](v, document.body, { target: null }); });
}
setPbh();
if (!/run=/.test(location.hash)) loadScreen();
render();
runHash();
window.addEventListener('hashchange', runHash);
window.PROTO_API = { S: () => S, OF, A, box: sel => boxOf(OF.q(sel)), free: freeSpot,
  marks: () => marks.map(x => ({ id: x.id, sel: x.sel, off: x.el.classList.contains('off'), rect: x.el.getBoundingClientRect().toJSON(), x: parseFloat(x.el.style.left), y: parseFloat(x.el.style.top), w: x.el.offsetWidth, h: x.el.offsetHeight })) };
})();
