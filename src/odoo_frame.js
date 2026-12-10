/* Odoo frame — renders the captured 19.1 DOM (window.DOM) with the real compiled backend CSS (window.ODOO_CSS) inside an
   isolated iframe, and re-creates the few client behaviours the prototype needs, with the same markup as the product:
   alert badges (realty_alert TodoBadges: line fit, "+n more" list, hover card), notebook tabs, Odoo dialogs, many2one
   dropdown. No network, nothing saved. Product texts stay in English. */
(function () {
'use strict';
const DOM = window.DOM, IMGS = window.ODOO_IMG || {};
/* The captured HTML still names server images and routes. Rewrite it once, before any of it reaches a live document
   (an <img> starts loading as soon as it is parsed): captured images become their embedded data URI, unknown ones lose
   their src, and links keep their look but point to "#". Result: the prototype makes no request at all. */
function clean(h) {
  return h.replace(/\ssrc="([^"]*)"/g, (m, u) => {
    if (u.startsWith('data:')) return m;
    const d = IMGS[u] || IMGS[u.replace(/&amp;/g, '&')];
    return d ? ` src="${d}"` : '';
  }).replace(/\shref="(?!#)[^"]*"/g, ' href="#"');
}
(function cleanAll(o) { Object.keys(o).forEach(k => { if (typeof o[k] === 'string') o[k] = clean(o[k]); else if (o[k] && typeof o[k] === 'object') cleanAll(o[k]); }); })(DOM);
let ifr = null, doc = null, hooks = {};
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const q = (s, r) => (r || doc).querySelector(s);
const qa = (s, r) => Array.from((r || doc).querySelectorAll(s));
function frag(html) { const t = doc.createElement('template'); t.innerHTML = html; return t.content.firstElementChild; }

/* ---------- mount ---------- */
function mount(iframe, h) {
  ifr = iframe; hooks = h || {};
  const d = iframe.contentDocument;
  d.open();
  d.write('<!doctype html><html lang="en-US"><head><meta charset="utf-8"><style id="odoo_css"></style><style id="proto_frame_css"></style></head>'
    + '<body class="o_web_client">' + DOM.navbar + '<div class="o_action_manager"></div>'
    + '<div class="o-main-components-container"><div class="o-overlay-container"></div><div class="o_notification_manager"></div></div></body></html>');
  d.close();
  doc = d;
  d.getElementById('odoo_css').textContent = window.ODOO_CSS;
  /* frame-only helpers: pulse outline for "show me" + the "new widget" tag (none used). Nothing restyles a field. */
  d.getElementById('proto_frame_css').textContent = '.proto_pulse{outline:3px solid #c2255c!important;outline-offset:3px;transition:outline-color .3s}'
    + 'a[href]{cursor:pointer}';
  fixImgs(d.body);
  d.addEventListener('click', onClick, true);
  d.addEventListener('mouseover', onOver, true);
  d.addEventListener('mouseout', onOut, true);
  d.addEventListener('keydown', ev => { if (ev.key === 'Escape') { closePops(); closeDialog(); } });
  d.addEventListener('scroll', () => { closeCard(); if (hooks.scroll) hooks.scroll(); }, true);
  iframe.contentWindow.addEventListener('resize', () => { if (hooks.resized) hooks.resized(); else layout(); fitBadges(); if (hooks.scroll) hooks.scroll(); });
  return d;
}
function fixImgs(root) {
  qa('img', root).forEach(i => {
    const s = i.getAttribute('src') || '';
    const k = Object.keys(IMGS).find(u => u === s || u === s.replace(/&amp;/g, '&'));
    if (k) i.setAttribute('src', IMGS[k]);
    else if (!s.startsWith('data:')) i.removeAttribute('src');
  });
  /* no link may leave the prototype (server routes, maps): keep the look of a link, drop the target */
  qa('a[href]', root).forEach(a => { if (!a.getAttribute('href').startsWith('#')) a.setAttribute('href', '#'); a.removeAttribute('target'); });
}

/* ---------- page ---------- */
let state = { items: [], shown: null, moreOpen: false };
function setPage(snapName) {
  const am = q('.o_action_manager');
  am.innerHTML = DOM.snaps[snapName];
  fixImgs(am);
  /* inputs are frozen copies: keep them inert like a read pass of the screen (no typing into a fake form) */
  qa('input:not([type=checkbox]), textarea', am).forEach(i => i.setAttribute('readonly', ''));
  qa('input[type=checkbox]', am).forEach(i => i.addEventListener('click', e => e.preventDefault()));
  closePops(); closeDialog();
  state = { items: null, shown: null, moreOpen: false };
}
/* the element that scrolls: the sheet background when the chatter is aside (wide layout), else the content */
function scroller() {
  const c = [q('.o_action_manager .o_form_sheet_bg'), q('.o_action_manager .o_content')].filter(Boolean);
  return c.find(e => e.scrollHeight > e.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(e).overflowY)) || c[0];
}
/* 19.1 layout rule (form_compiler.js + mail form_renderer.js): at 1400 px and more the chatter is aside the form
   ("o-aside"); below, the renderer is a column and the chatter goes inside the sheet background, under the sheet. */
const XXL = 1400;
function layout() {
  const r = q('.o_action_manager .o_form_renderer'); if (!r || !r.classList.contains('d-flex')) return;
  const narrow = doc.documentElement.clientWidth < XXL;
  const bg = r.querySelector(':scope > .o_form_sheet_bg');
  const ch = r.querySelector(':scope > .o-mail-ChatterContainer') || (bg && bg.querySelector(':scope > .o-mail-ChatterContainer'));
  r.classList.toggle('flex-column', narrow); r.classList.toggle('flex-nowrap', !narrow); r.classList.toggle('h-100', !narrow);
  if (ch && bg) {
    if (narrow) { ch.classList.remove('o-aside', 'w-print-100'); ch.classList.add('mt-4', 'mt-md-0'); bg.appendChild(ch); }
    else { ch.classList.add('o-aside', 'w-print-100'); ch.classList.remove('mt-4', 'mt-md-0'); bg.after(ch); }
  }
}
/* embedded lists keep the column widths frozen at capture time: let the table size its columns again, as Odoo does
   when the list is rendered at another width (used when the sheet width changes: chatter aside, narrow layout) */
function fitLists() {
  qa('.o_action_manager .o_form_sheet table.o_list_table').forEach(t => {
    t.style.tableLayout = 'auto'; t.style.width = '100%';
    qa('thead th', t).forEach(th => { th.style.width = ''; th.style.minWidth = ''; th.style.maxWidth = ''; });
  });
}
/* how Odoo shows a field to fix: the field and its label in the invalid state (red), and the page moved to it */
function markInvalid(fieldSel, noScroll) {
  const w = typeof fieldSel === 'string' ? q(fieldSel) : fieldSel; if (!w) return false;
  const fw = w.classList.contains('o_field_widget') ? w : (w.querySelector('.o_field_widget') || w);
  fw.classList.add('o_field_invalid');
  const name = fw.getAttribute('name');
  const c = fw.closest('.o_cell'); const lc = c && c.previousElementSibling;
  const lab = (lc && lc.querySelector('label.o_form_label')) || (name && q(`label.o_form_label[for^="${name}"]`));
  if (lab) lab.classList.add('o_field_invalid');
  if (!noScroll) fw.scrollIntoView({ block: 'center' });
  return true;
}
function getScroll() { const s = scroller(); return s ? s.scrollTop : 0; }
function setScroll(y) { const s = scroller(); if (s) s.scrollTop = y; }

/* ---------- generic DOM edits used by the derivations ---------- */
function setStatus(value) {
  const bar = q('[name=status] .o_statusbar_status, [name=state] .o_statusbar_status');
  if (!bar) return;
  qa('button[data-value]', bar).forEach(b => {
    const on = b.dataset.value === value;
    b.classList.toggle('o_arrow_button_current', on);
    b.setAttribute('aria-checked', on ? 'true' : 'false');
    if (on) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
  });
  const cur = qa('button[data-value]', bar).find(b => b.dataset.value === value);
  const mob = qa('button.dropdown-toggle', bar).pop();
  if (cur && mob && !mob.classList.contains('o_arrow_button')) mob.textContent = cur.textContent;
}
function setHeader(html) { const h = q('.o_form_statusbar .o_statusbar_buttons'); if (h) h.innerHTML = html; }
function headerHtml(snapName) {
  const t = doc.createElement('div'); t.innerHTML = DOM.snaps[snapName];
  const h = t.querySelector('.o_form_statusbar .o_statusbar_buttons'); return h ? h.innerHTML : '';
}
function cell(fieldName) { const f = q(`[name="${fieldName}"]`); return f ? f.closest('.o_cell') : null; }
function labelCell(fieldName) { const c = cell(fieldName); return c ? c.previousElementSibling : null; }
function setInput(fieldName, value) {
  const f = q(`.o_field_widget[name="${fieldName}"]`); if (!f) return;
  const i = f.querySelector('input'); if (i) i.setAttribute('value', value);
  const sp = f.querySelector('span.text-truncate, .o_yr_unitw_val'); if (sp && !i) sp.textContent = value;
}
function setDateText(fieldName, text) {
  const f = q(`.o_field_widget[name="${fieldName}"]`); if (!f) return;
  const sp = f.querySelector('span.text-truncate');
  if (sp) { sp.textContent = text; if (!text) sp.removeAttribute('data-tooltip'); }
}
/* Adds a read-only date pair after an existing pair of the same group (same markup as "Signature date"). */
function addDatePairAfter(afterField, name, label, text) {
  const lc = labelCell(afterField), vc = cell(afterField);
  if (!lc || !vc) return null;
  const l2 = lc.cloneNode(true), v2 = vc.cloneNode(true);
  const lab = l2.querySelector('label'); lab.textContent = label; lab.setAttribute('for', name + '_0');
  const w = v2.querySelector('.o_field_widget'); w.setAttribute('name', name);
  w.innerHTML = text ? `<div class="d-flex gap-2 align-items-center"><span class="text-truncate">${esc(text)}</span></div>` : '';
  vc.after(l2, v2);
  /* Odoo sizes the label column from the longest label (inline grid-template-columns): do the same */
  const grid = vc.parentElement;
  if (grid && grid.style.gridTemplateColumns) {
    const labels = Array.from(grid.children).filter(e => e.classList.contains('o_wrap_label'));
    grid.style.gridTemplateColumns = 'max-content minmax(0px, 1fr)';
    const w = Math.max(...labels.map(e => e.getBoundingClientRect().width));
    grid.style.gridTemplateColumns = Math.ceil(w) + 'px minmax(0px, 1fr)';
  }
  return v2;
}
function hideField(fieldName) { const c = cell(fieldName), l = labelCell(fieldName); if (c) c.remove(); if (l) l.remove(); }
function tenantsAllValid() {
  qa('[name=tenant_ids] tr.o_data_row').forEach(tr => { tr.classList.remove('text-danger'); qa('.text-danger', tr).forEach(e => e.classList.remove('text-danger')); });
  const w = q('[name=tenants] .alert.alert-warning'); if (w) w.remove();
}
/* MyRent once sent: lease / inventory as read-only links, as IRISbox already shows them (no "or", no upload button). */
function docsReadonly() {
  ['lease_contract', 'inventory_contract'].forEach(k => {
    const box = q(`.o_yr_myrent_file[name="${k}"]`); if (!box) return;
    const inp = box.querySelector(`[name="${k}_id"] input`);
    const v = inp ? inp.getAttribute('value') || '' : '';
    box.innerHTML = `<div name="${k}_id" class="o_field_widget o_readonly_modifier o_required_modifier o_field_many2one"><div class="o_many2one">${v ? `<a class="o_form_uri text-truncate d-inline-block w-100 align-bottom" href="#" data-tooltip="${esc(v)}">${esc(v)}</a>` : ''}</div></div>`;
    const lab = box.closest('.o_cell').previousElementSibling.querySelector('label'); if (lab) lab.classList.add('o_form_label_readonly');
  });
}
/* Document cards (Registration Info) */
const DOC_ST = { TOVAL: ['IN VALIDATION', 'info'], REG: ['REGISTERED', 'success'], REJ: ['REJECTED', 'danger'], INC: ['TO COMPLETE', 'warning'], None: ['WAITING', 'muted'] };
function docCards(fn) {
  qa('.o_kanban_record:not(.o_kanban_ghost) .o_yr_myrent_doc').forEach((c, i) => fn(c, i));
}
function cardStatus(card, code) {
  const [label, deco] = DOC_ST[code];
  const w = card.querySelector('.o_yr_myrent_doc_status .o_field_widget');
  w.className = w.className.replace(/\btext-(info|success|danger|warning|muted)\b/g, '').trim() + ' text-' + deco;
  w.innerHTML = `<span class="badge rounded-pill text-bg-${deco}">${label}</span>`;
}
function cardLine(card, icon, label, valueHtml, cls) {
  const ul = card.querySelector('.o_yr_myrent_doc_lines');
  const li = doc.createElement('li'); if (cls) li.className = cls;
  li.innerHTML = `<i class="fa ${icon}" title="${esc(label.replace(':', ''))}"></i><span class="o_yr_myrent_doc_label">${esc(label)}</span>${valueHtml}`;
  ul.appendChild(li); return li;
}
function cardNoTrash(card) { const t = card.querySelector('.text-end'); if (t) t.remove(); }

/* ---------- chatter (Odoo standard, DOM of the lease form) ---------- */
function chatterTemplate() {
  const t = doc.createElement('div'); t.innerHTML = DOM.snaps.lease21_onboarding;
  return t.querySelector('.o-mail-ChatterContainer');
}
/* msgs: newest first: { date: 'Dec 8, 2026', author, avatar: 'bot'|'admin', time, body (html), tracking: [old, new, field] } */
function addChatter(msgs) {
  const sheetBg = q('.o_form_renderer > .o_form_sheet_bg'); if (!sheetBg) return;
  const ch = chatterTemplate(); fixImgs(ch);
  const list = ch.querySelector('.o-mail-Thread > div');
  const dateTpl = list.querySelector('.o-mail-DateSection').cloneNode(true);
  const allMsgs = qa('.o-mail-Message', list);
  const msgTpl = allMsgs[allMsgs.length - 1].cloneNode(true); /* YourentBot "Tenancy created" */
  const trkTpl = allMsgs[0].querySelector('.o-mail-Message-tracking').cloneNode(true);
  const admAvatar = allMsgs[0].querySelector('img.o-mail-Message-avatar').getAttribute('src');
  const botAvatar = msgTpl.querySelector('img.o-mail-Message-avatar').getAttribute('src');
  qa('.o-mail-DateSection, .o-mail-Message', list).forEach(e => e.remove());
  let lastDate = null;
  msgs.forEach(m => {
    if (m.date !== lastDate) { const ds = dateTpl.cloneNode(true); ds.querySelector('span').textContent = m.date; list.appendChild(ds); lastDate = m.date; }
    const el = msgTpl.cloneNode(true);
    el.classList.toggle('o-selfAuthored', m.avatar === 'admin');
    el.querySelector('img.o-mail-Message-avatar').setAttribute('src', m.avatar === 'admin' ? admAvatar : botAvatar);
    el.querySelector('.o-mail-Message-author strong').textContent = m.author;
    const dt = el.querySelector('.o-mail-Message-date'); dt.textContent = m.time; dt.setAttribute('title', m.date + ', ' + m.time);
    const tc = el.querySelector('.o-mail-Message-textContent');
    let html = '<div>';
    if (m.body) html += `<div><div class="o-mail-Message-body text-break mb-0 w-100 o-note"><p>${m.body}</p></div></div>`;
    html += '</div>';
    tc.innerHTML = html;
    if (m.tracking) {
      const ul = doc.createElement('ul'); ul.className = 'mb-0 list-unstyled d-flex flex-column gap-1';
      const li = trkTpl.cloneNode(true);
      li.querySelector('.o-mail-Message-trackingOld').textContent = m.tracking[0];
      li.querySelector('.o-mail-Message-trackingNew').textContent = m.tracking[1];
      li.querySelector('.o-mail-Message-trackingField').textContent = '(' + m.tracking[2] + ')';
      ul.appendChild(li); tc.firstElementChild.appendChild(ul);
    }
    list.appendChild(el);
  });
  /* followers / attachments counters of the lease are not this record's: empty them */
  qa('.o-mail-Chatter-attachFiles sup', ch).forEach(b => b.remove());
  qa('.o-mail-Followers-counter', ch).forEach(b => { b.textContent = '1'; });
  sheetBg.after(ch);
}

/* ---------- alert badges (realty_alert TodoBadges, same markup) ---------- */
const LEVELS = { danger: ['fa-exclamation-triangle', 'Urgent'], warning: ['fa-exclamation-circle', 'Warning'], info: ['fa-info-circle', 'Info'] };
const ORDER = ['danger', 'warning', 'info'];
const pill = (it, i, tag) => tag === 'measure'
  ? `<span class="o_yr_alpill o_yr_al_${it.severity}"><i class="fa ${LEVELS[it.severity][0]}" aria-hidden="true"></i><span class="o_yr_alpill_t">${esc(it.text)}</span></span>`
  : it.action
    ? `<button type="button" class="o_yr_alpill o_yr_al_${it.severity}" aria-label="${LEVELS[it.severity][1]}: ${esc(it.text)}" data-pi="${i}" data-pv="${esc(it.key || '')}"><i class="fa ${LEVELS[it.severity][0]}" aria-hidden="true"></i><span class="o_yr_alpill_t">${esc(it.text)}</span></button>`
    : `<span tabindex="0" class="o_yr_alpill o_yr_alpill_static o_yr_al_${it.severity}" aria-label="${LEVELS[it.severity][1]}: ${esc(it.text)}" data-pi="${i}" data-pv="${esc(it.key || '')}"><i class="fa ${LEVELS[it.severity][0]}" aria-hidden="true"></i><span class="o_yr_alpill_t">${esc(it.text)}</span></span>`;
/* items: [{ key, severity, text, title, desc (html), action }] ; null = keep the captured field as it is */
function setBadges(items) {
  let f = q('[name=alert_items].o_field_alert_list');
  state.items = items; state.shown = null; state.moreOpen = false;
  if (!f && items.length) {
    /* the field is invisible when the record has no alert: same wrapper as on a record with alerts */
    const sheet = q('.o_form_sheet'); if (!sheet) return;
    f = frag('<div name="alert_items" class="o_field_widget o_readonly_modifier o_field_alert_list mb-2"></div>');
    sheet.prepend(f);
  }
  if (!f) return;
  if (!items.length) { f.innerHTML = ''; return; }
  const sorted = items.slice().sort((a, b) => ORDER.indexOf(a.severity) - ORDER.indexOf(b.severity));
  state.items = sorted;
  f.innerHTML = `<div class="o_yr_al"><div class="o_yr_al_line invisible" role="group" aria-label="Alerts"></div><div class="o_yr_al_measure" aria-hidden="true">${sorted.map(it => pill(it, 0, 'measure')).join('')}<span class="o_yr_alpill o_yr_alpill_more"><span class="o_yr_alpill_t">+${sorted.length} more</span></span></div></div>`;
  fitBadges();
}
function ensureBadgeField() {
  /* the registration form always has the field; a record without alert renders it empty */
  return !!q('[name=alert_items].o_field_alert_list');
}
function fitBadges() {
  const items = state.items; if (!items || !items.length) return;
  const root = q('[name=alert_items] .o_yr_al'); if (!root) return;
  const measure = root.querySelector('.o_yr_al_measure');
  const room = root.clientWidth; if (!room) return;
  const widths = qa('.o_yr_alpill:not(.o_yr_alpill_more)', measure).map(e => e.getBoundingClientRect().width);
  const moreW = measure.querySelector('.o_yr_alpill_more').getBoundingClientRect().width;
  const GAP = 8; let used = 0, shown = 0;
  for (const w of widths) {
    const need = used + w + (shown ? GAP : 0), rest = widths.length - shown - 1;
    if (shown && need + (rest ? GAP + moreW : 0) > room) break;
    used = need; shown++;
  }
  state.shown = shown;
  const hidden = items.slice(shown);
  const moreLevel = ORDER.find(l => hidden.some(i => i.severity === l)) || 'info';
  const line = root.querySelector('.o_yr_al_line');
  line.innerHTML = items.slice(0, shown).map((it, i) => pill(it, i)).join('')
    + (hidden.length ? `<button type="button" class="o_yr_alpill o_yr_alpill_more o_yr_al_${moreLevel}" aria-haspopup="dialog" aria-expanded="false" data-more="1"><span class="o_yr_alpill_t">+${hidden.length} more</span></button>` : '');
  line.classList.remove('invisible');
}

/* ---------- popovers: hover card + "+n more" list (captured markup) ---------- */
function overlay() { return q('.o-overlay-container'); }
function placePop(pop, anchor, align) {
  const r = anchor.getBoundingClientRect();
  pop.style.position = 'fixed'; pop.style.top = (r.bottom + 8) + 'px';
  if (align === 'end') { pop.style.left = '0px'; const w = pop.getBoundingClientRect().width; pop.style.left = Math.max(8, r.right - w) + 'px'; }
  else pop.style.left = r.left + 'px';
  const arrow = pop.querySelector('.popover-arrow');
  if (arrow) { arrow.removeAttribute('style'); const pr = pop.getBoundingClientRect(); arrow.style.left = Math.max(8, Math.min(pr.width - 24, (r.left + r.width / 2) - pr.left - 8)) + 'px'; }
}
let cardAnchor = null;
function openCard(anchor, it) {
  const text = anchor.querySelector('.o_yr_alpill_t');
  const cut = text && text.scrollWidth > text.clientWidth;
  if (state.moreOpen || !(it.desc || cut)) return;
  closeCard();
  const pop = frag(DOM.pop.hovercard);
  pop.dataset.kind = 'card';
  const tip = pop.querySelector('.o_yr_altip');
  tip.className = 'o_yr_altip o_yr_al_' + it.severity;
  tip.querySelector('.o_yr_al_chip i').className = 'fa ' + LEVELS[it.severity][0];
  tip.querySelector('.o_yr_al_word').textContent = LEVELS[it.severity][1];
  tip.querySelector('.o_yr_altip_t').innerHTML = esc(it.title || it.text);
  const body = tip.querySelector('.o_yr_altip_body');
  if (it.desc) body.innerHTML = it.desc; else body.remove();
  const item = doc.createElement('div'); item.className = 'o-overlay-item'; item.appendChild(pop);
  overlay().appendChild(item); placePop(pop, anchor, 'start'); cardAnchor = anchor;
}
function closeCard() { qa('.o_popover[data-kind=card]').forEach(p => p.closest('.o-overlay-item').remove()); cardAnchor = null; }
function toggleMore(btn) {
  closeCard();
  const open = q('.o_popover[data-kind=more]');
  if (open) { open.closest('.o-overlay-item').remove(); state.moreOpen = false; btn.setAttribute('aria-expanded', 'false'); return; }
  const hidden = state.items.slice(state.shown);
  const pop = frag(DOM.pop.morelist); pop.dataset.kind = 'more';
  pop.querySelector('.o_yr_allist_hdr').textContent = hidden.length + ' more alerts';
  pop.querySelector('.o_yr_allist_rows').innerHTML = hidden.map((it, k) => {
    const i = state.shown + k, L = LEVELS[it.severity];
    const inner = `<span class="o_yr_al_chip"><i class="fa ${L[0]}" role="img" aria-label="${L[1]}"></i></span><span class="o_yr_alrow_main"><span class="o_yr_alrow_t">${esc(it.title || it.text)}</span>${it.desc ? `<span class="o_yr_alrow_d">${it.desc}</span>` : ''}</span>`;
    return it.action ? `<button type="button" class="o_yr_alrow o_yr_al_${it.severity}" data-pi="${i}">${inner}<i class="fa fa-angle-right o_yr_alrow_go" aria-hidden="true"></i></button>`
      : `<div class="o_yr_alrow o_yr_al_${it.severity}">${inner}</div>`;
  }).join('');
  const item = doc.createElement('div'); item.className = 'o-overlay-item'; item.appendChild(pop);
  overlay().appendChild(item); placePop(pop, btn, 'end');
  state.moreOpen = true; btn.setAttribute('aria-expanded', 'true');
}
function closePops() { if (!doc) return; qa('.o-overlay-container .o_popover, .o-overlay-container .o-autocomplete--dropdown-menu').forEach(p => (p.closest('.o-overlay-item') || p).remove()); state.moreOpen = false; cardAnchor = null; }

/* ---------- many2one dropdown (captured "Create / Create and edit..." list) ---------- */
function openM2oDropdown(fieldName, typed) {
  closePops();
  const f = q(`.o_field_widget[name="${fieldName}"]`); if (!f) return null;
  const inp = f.querySelector('input'); inp.setAttribute('value', typed || ''); inp.setAttribute('aria-expanded', 'true');
  const ul = frag(DOM.dd.m2o_create);
  if (typed) ul.querySelector('.o_m2o_dropdown_option_create a').textContent = `Create "${typed}"`;
  else { const o = ul.querySelector('.o_m2o_dropdown_option_create'); if (o) (o.closest('li') || o).remove(); }
  const r = inp.getBoundingClientRect();
  ul.style.top = r.bottom + 'px'; ul.style.left = r.left + 'px'; ul.style.minWidth = r.width + 'px';
  const item = doc.createElement('div'); item.className = 'o-overlay-item'; item.appendChild(ul);
  overlay().appendChild(item);
  return ul;
}

/* ---------- Odoo dialogs (captured FormViewDialogs) ---------- */
function openDialog(name, edit) {
  closePops(); closeDialog();
  const d = frag(DOM.dlg[name]); d.dataset.proto = name;
  fixImgs(d);
  qa('input:not([type=checkbox]), textarea', d).forEach(i => i.setAttribute('readonly', ''));
  const wrap = doc.createElement('div'); wrap.className = 'o-overlay-item'; wrap.appendChild(d);
  /* Odoo puts a backdrop behind the modal */
  const bd = doc.createElement('div'); bd.className = 'modal-backdrop show'; bd.dataset.proto = 'backdrop';
  overlay().appendChild(bd); overlay().appendChild(wrap);
  doc.body.classList.add('modal-open');
  if (edit) edit(d);
  if (hooks.scroll) hooks.scroll();
  return d;
}
/* Odoo warning dialog (title, message, one "Close" button), built on the frame of a captured Odoo dialog:
   the real 19.1 error dialog was not captured (BUILD_REPORT) */
function messageDialog(title, text) {
  return openDialog('lease_dates', d => {
    d.dataset.proto = 'message';
    d.querySelector('.modal-dialog').className = 'modal-dialog modal-dialog-centered';
    const ex = d.querySelector('.o_expand_button'); if (ex) ex.remove();
    d.querySelector('.modal-title').textContent = title;
    const content = d.querySelector('.modal-content'); content.className = 'modal-content';
    d.querySelector('main').outerHTML = `<main class="modal-body"><div role="alert"><p class="text-prewrap">${esc(text)}</p></div></main>`;
    d.querySelector('footer').innerHTML = '<button class="btn btn-primary o-default-button">Close</button>';
  });
}
function closeDialog() {
  if (!doc) return;
  qa('.o-overlay-container .o_dialog').forEach(d => d.closest('.o-overlay-item').remove());
  qa('.o-overlay-container [data-proto=backdrop]').forEach(b => b.remove());
  doc.body.classList.remove('modal-open');
  if (hooks.scroll) hooks.scroll();
}

/* ---------- events ---------- */
function onClick(ev) {
  const t = ev.target;
  const inPop = t.closest('.o-overlay-container');
  const a = t.closest('a[href]'); if (a) ev.preventDefault();
  /* alert badges */
  const more = t.closest('[data-more]');
  if (more) { ev.preventDefault(); toggleMore(more); return; }
  const p = t.closest('[data-pi]');
  if (p && state.items) {
    ev.preventDefault(); const it = state.items[Number(p.dataset.pi)];
    closePops();
    if (it && it.action && hooks.alert) hooks.alert(it);
    return;
  }
  if (!inPop) { if (q('.o_popover[data-kind=more]') || q('.o-autocomplete--dropdown-menu', overlay())) closePops(); }
  /* dialogs */
  const dlg = t.closest('.o_dialog');
  if (dlg) {
    if (hooks.dialogClick && hooks.dialogClick(dlg.dataset.proto, t)) { ev.preventDefault(); return; }
    const b = t.closest('button');
    if (b && (b.classList.contains('btn-close') || /Discard|Cancel|Close/.test(b.textContent))) { closeDialog(); if (hooks.dialogClosed) hooks.dialogClosed(dlg.dataset.proto, 'discard'); return; }
    if (b && (b.classList.contains('o_form_button_save') || b.classList.contains('btn-primary'))) { ev.preventDefault(); if (hooks.dialogSave) hooks.dialogSave(dlg.dataset.proto, b); return; }
    ev.preventDefault(); return;
  }
  /* dropdown option */
  const opt = t.closest('.o_m2o_dropdown_option');
  if (opt) { ev.preventDefault(); const create = opt.classList.contains('o_m2o_dropdown_option_create_edit'); closePops(); if (hooks.m2o) hooks.m2o(create ? 'create_edit' : 'create'); return; }
  /* notebook tabs */
  const tab = t.closest('.o_notebook .nav-link');
  if (tab) { ev.preventDefault(); if (hooks.tab) hooks.tab(tab.textContent.trim()); return; }
  /* everything else goes to the prototype (buttons, rows, cards) */
  if (hooks.click) hooks.click(t, ev);
}
function onOver(ev) {
  const p = ev.target.closest('.o_yr_al_line [data-pi]');
  if (p && p !== cardAnchor && state.items) openCard(p, state.items[Number(p.dataset.pi)]);
}
function onOut(ev) {
  const p = ev.target.closest('.o_yr_al_line [data-pi]');
  if (p && !p.contains(ev.relatedTarget)) closeCard();
}

/* ---------- helpers for the prototype ---------- */
function rectOf(sel) {
  const e = typeof sel === 'string' ? q(sel) : sel; if (!e) return null;
  const r = e.getBoundingClientRect(); if (!r.width && !r.height) return null;
  return r;
}
function reveal(sel) {
  const e = typeof sel === 'string' ? q(sel) : sel; if (!e) return false;
  e.scrollIntoView({ block: 'center' }); return true;
}
function pulse(sel) {
  const e = typeof sel === 'string' ? q(sel) : sel; if (!e) return;
  e.classList.add('proto_pulse'); setTimeout(() => e.classList.remove('proto_pulse'), 2400);
}

window.OF = { mount, setPage, getScroll, setScroll, setStatus, setHeader, headerHtml, cell, labelCell, setInput, setDateText,
  addDatePairAfter, hideField, tenantsAllValid, docsReadonly, docCards, cardStatus, cardLine, cardNoTrash, addChatter,
  setBadges, ensureBadgeField, fitBadges, openCard, closeCard, closePops, openM2oDropdown, openDialog, closeDialog,
  rectOf, reveal, pulse, layout, fitLists, markInvalid, messageDialog, q: (s, r) => q(s, r), qa: (s, r) => qa(s, r), doc: () => doc, frag: h => frag(h), esc };
})();
