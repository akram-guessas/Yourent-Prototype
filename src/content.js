/* V5 (revision 2) content: screens that carry a change (which captured DOM, which derivations, which V markers),
   alert badges and chatter lines. Product texts (English) = what YouRent would show; shell texts (French) = notes. */
(function () {
'use strict';
const TODAY = 'Dec 9, 2026';

/* ---------- registration deadlines (07_legal_rules.md §C: 2 months after signature, next working day;
   residential: warning at creation, danger from signature + 45 days, overdue after the deadline) ---------- */
const DEADLINE = {
  lease1: { sig: 'Sep 1, 2026', dl: 'Nov 2, 2026', why: '1 sept. 2026 + 2 mois = 1 nov. 2026 (dimanche, Toussaint) → lundi 2 nov.' },
  lease21: { sig: 'Jun 15, 2025', dl: 'Aug 18, 2025', why: '15 août 2025 = jour férié (Assomption), puis week-end → lundi 18 août' },
  lease23: { sig: '', dl: '', why: 'sans date de signature, pas de date limite' },
  soon: { sig: 'Oct 20, 2026', dl: 'Dec 21, 2026', why: '20 oct. 2026 + 2 mois = 20 déc. 2026 (dimanche) → lundi 21 déc. ; alerte « danger » depuis le 4 déc. (signature + 45 jours)' }
};

/* ---------- alert badges (proposed). Product texts in English. action types:
   dialog = opens an existing Odoo dialog; dates = existing "Lease dates" dialog; doc = existing document dialog.
   Only what the existing realty_alert model can do: one badge per rule (no badge per tenant), a click only through the
   rule's action (a dialog), no move to a field. No action = static badge: the hover card says where to fix ---------- */
const MR_REASON = 'Le document joint n\'est pas un contrat de bail signé par toutes les parties.';
const MR_SHOWN = '[Example text] ' + MR_REASON;
const IB_REASON = 'The bestAddressId of the building address is missing (LR_VAL_5061)';
const A = {
  lease_doc: { key: 'lease_doc', severity: 'warning', text: 'Lease contract missing', title: 'Lease contract missing', desc: '<p>Registration Data › Lease contract: select or upload the signed lease contract.</p>' },
  landlord7: { key: 'landlord', severity: 'warning', text: 'Landlord data missing', title: 'Landlord Immo Antwerpen: data missing', desc: '<p>Registration Data › Landlord: birth place, birth date, street, street number, zip code, city.</p>' },
  property7: { key: 'property', severity: 'warning', text: 'Property address incomplete', title: 'Property address incomplete', desc: '<p>Registration Data › Property › Address: street, street number.</p>' },
  tenants7: { key: 'tenants', severity: 'warning', text: 'Tenant information incomplete', title: 'Tenant information incomplete (3 tenants)', desc: '<p>Els Willems: birth place, birth date, street, street number, zip code, city.</p><p>Nathalie Maes: birth place, birth date, street, street number.</p><p>Marc Janssens: birth place, birth date, street, street number, zip code, city.</p>', action: { type: 'dialog', dlg: 'tenant_reg7_0' } },
  property3: { key: 'property', severity: 'warning', text: 'Property address incomplete', title: 'Property address incomplete', desc: '<p>Registration Data › Property › Address: street number.</p>' },
  tenants3: { key: 'tenants', severity: 'warning', text: 'Tenant information incomplete', title: 'Tenant information incomplete', desc: '<p>Doe John: birth place, birth date, street number.</p>', action: { type: 'dialog', dlg: 'tenant_reg3' } },
  signature: { key: 'signature', severity: 'warning', text: 'Signature date missing', title: 'Signature date missing', desc: '<p>The signature date of the lease is needed to register it and to compute the registration deadline.</p>', action: { type: 'dates' } },
  meter: { key: 'meter', severity: 'warning', text: 'Electricity meter missing', title: 'Electricity meter missing', desc: '<p>IRISbox needs the electricity meter of the property: Property details › Meters › Electricity counter.</p>' },
  locate: { key: 'locate', severity: 'warning', text: 'Building address not located', title: 'Building address not located in the Brussels address register', desc: '<p>IRISbox needs the identifier of the building address in the Brussels address register to finalize. YouRent has not obtained it for this address yet, so Finalize cannot succeed.</p>' },
  mr_refused: { key: 'refused', severity: 'danger', text: 'Refused by MyRent', title: 'Refused by MyRent', desc: '<p>' + MR_SHOWN + '</p><p>Fix the document, then send it again.</p>', action: { type: 'doc' } },
  ib_refused: { key: 'refused', severity: 'danger', text: 'Refused by IRISbox', title: 'Refused by IRISbox at Finalize', desc: '<p>' + IB_REASON + '</p><p>Fix the cause, then click Update and Finalize.</p>', action: { type: 'doc' } },
  /* deadline alerts (never blocking) */
  dl_passed_1: { key: 'deadline_alert', severity: 'danger', text: 'Registration deadline passed', title: 'Registration deadline passed (Nov 2, 2026)', desc: '<p>Signed on Sep 1, 2026: the lease had to be registered within 2 months. It can still be registered.</p>' },
  dl_passed_21: { key: 'deadline_alert', severity: 'danger', text: 'Registration deadline passed', title: 'Registration deadline passed (Aug 18, 2025)', desc: '<p>Signed on Jun 15, 2025: the lease had to be registered within 2 months. It can still be registered.</p>' },
  dl_soon: { key: 'deadline_alert', severity: 'danger', text: 'Register within 12 days', title: 'Registration deadline: Dec 21, 2026 (12 days left)', desc: '<p>Signed on Oct 20, 2026: the lease must be registered within 2 months.</p>' },
  dl_sent_late_mr: { key: 'deadline_alert', severity: 'warning', text: 'Sent after the deadline', title: 'Sent after the registration deadline', desc: '<p>Deadline Aug 18, 2025. Sent to MyRent on Dec 8, 2026.</p>' },
  dl_sent_late_ib: { key: 'deadline_alert', severity: 'warning', text: 'Sent after the deadline', title: 'Sent after the registration deadline', desc: '<p>Deadline Aug 18, 2025. Draft sent to IRISbox on Dec 8, 2026.</p>' }
};

/* ---------- chatter lines (newest first). Lines of derived states are examples (the shell bar says "dérivé") ---------- */
const M = {
  created7: { date: TODAY, author: 'Mitchell Admin', avatar: 'admin', time: '9:20 AM', body: 'Registration created' },
  created3: { date: 'Dec 8, 2026', author: 'Mitchell Admin', avatar: 'admin', time: '9:44 AM', body: 'Registration created' },
  mrCreated: { date: 'Dec 8, 2026', author: 'Mitchell Admin', avatar: 'admin', time: '4:46 PM', body: 'Registration created' },
  mrSent: { date: 'Dec 8, 2026', author: 'Mitchell Admin', avatar: 'admin', time: '4:47 PM', body: 'Lease sent to MyRent. Reference: 2026120800004045086', tracking: ['Draft', 'Sent', 'Status'] },
  mrRefused: { date: TODAY, author: 'YourentBot', avatar: 'bot', time: '7:02 AM', body: 'Refused by MyRent: ' + MR_SHOWN, tracking: ['Sent', 'Rejected', 'Status'] },
  mrRegistered: { date: TODAY, author: 'YourentBot', avatar: 'bot', time: '7:02 AM', body: 'Registered by MyRent.', tracking: ['Sent', 'Registered', 'Status'] },
  mrCertificate: { date: TODAY, author: 'YourentBot', avatar: 'bot', time: '7:02 AM', body: 'Certificate received: certificate_2026120800004045086.pdf (also added to the lease documents)' },
  ibCreated: { date: 'Dec 8, 2026', author: 'Mitchell Admin', avatar: 'admin', time: '4:49 PM', body: 'Registration created' },
  ibSent: { date: 'Dec 8, 2026', author: 'Mitchell Admin', avatar: 'admin', time: '4:50 PM', body: 'Draft sent to IRISbox. Reference: LR-261208-230053', tracking: ['Draft', 'Sent', 'Status'] },
  ibRefused: { date: 'Dec 8, 2026', author: 'Mitchell Admin', avatar: 'admin', time: '4:52 PM', body: 'Refused by IRISbox at Finalize: ' + IB_REASON, tracking: ['Sent', 'Rejected', 'Status'] },
  ibFinalized: { date: TODAY, author: 'Mitchell Admin', avatar: 'admin', time: '8:40 AM', body: 'Finalized: the registration request is sent to IRISbox.' },
  ibRegistered: { date: TODAY, author: 'YourentBot', avatar: 'bot', time: '9:05 AM', body: 'Registered by IRISbox.', tracking: ['Sent', 'Registered', 'Status'] },
  ibCertificate: { date: TODAY, author: 'YourentBot', avatar: 'bot', time: '9:05 AM', body: 'Certificate received: certificate_LR-261208-230053.pdf (also added to the lease documents)' }
};

/* ---------- screens: only the cases that carry a change. marks = [pointId, selector in the frame, side]
   side: 'r' = right of the element's content, 'l' = left of it, 't' = above its left edge (never over the target).
   today = marks drawn in the "Aujourd'hui (19.1)" mode (where the change will happen) ---------- */
const CH = ['V-04', '.o-mail-Form-chatter .o-mail-Chatter-top', 't'];
const SCREENS = {
  lease: {
    label: 'Bail · onglet Onboarding', cases: [
      { k: 'nonres', label: 'Bail non résidentiel', focus: '[name=lease_registration]', tabs: { Onboarding: 'lease19_onboarding' }, tab: 'Onboarding',
        prov: 'Bail 19 « 1102 - Meuse > M.01/Claes » (Liège), type du bien mis sur « Business » (type non résidentiel de la base de démo).', derived: true,
        dToday: ['leaseNonResType'], dProp: ['leaseNonResType', 'leaseNoButton', 'leaseHintNonRes'],
        marks: [['V-01', '[name=lease_registration] .o_yr_hint', 'r']], today: [['V-01', '[name=lease_registration_actions]', 'r']] }
    ]
  },
  myrent: {
    label: 'Formulaire MyRent', cases: [
      { k: 'blocked', label: 'Brouillon bloqué', tabs: { 'Registration Data': 'reg7_registration_data' }, tab: 'Registration Data',
        prov: 'Capture réelle : enregistrement MyRent #7, bail 1 (Anvers), signé le 1er septembre 2026, brouillon avec problèmes.',
        dToday: [], dProp: ['badges:lease_doc,landlord7,property7,tenants7,dl_passed_1', 'deadline:lease1', 'chatter:created7'],
        marks: [['V-02', '[name=alert_items] .o_yr_al_line > :nth-child(2)', 't'], ['V-03', '[name=alert_items] [data-pv=deadline_alert]', 't'], ['V-03', '[name=registration_deadline]', 'r'], ['V-05', '[name=witholding_tax]', 'r'], CH],
        today: [['V-02', '[name=alert_items]', 't'], ['V-05', '[name=witholding_tax]', 'r']] },
      { k: 'sent', label: 'Envoyé', tabs: { 'Registration Info': 'reg5_registration_info', 'Registration Data': 'reg5_registration_data' }, tab: 'Registration Info',
        prov: 'Capture réelle : enregistrement MyRent #5, bail 21, envoyé le 8 décembre 2026 (référence de test 2026120800004045086), après la date limite.',
        dToday: [], dProp: ['badges:dl_sent_late_mr', 'docsReadonly', 'deadline:lease21', 'chatter:mrSent,mrCreated'],
        marks: [['V-03', '[name=alert_items] [data-pv=deadline_alert]', 't'], ['V-03', '[name=registration_deadline]', 'r'], ['V-06', '[name=documents_to_send] .o_yr_sect_title', 'r'], CH],
        today: [['V-06', '[name=documents_to_send] .o_yr_sect_title', 'r']] },
      { k: 'refused', label: 'Refusé', tabs: { 'Registration Info': 'reg5_registration_info', 'Registration Data': 'reg5_registration_data' }, tab: 'Registration Info',
        prov: 'Dérivé de la capture #5 : statut « Rejected » et carte « REJECTED ». Aucun refus réel de MyRent n\'a été observé : le texte du refus est un exemple.', derived: true,
        dToday: ['status:rejected', 'cardRefusedMR'], dProp: ['status:rejected', 'cardRefusedMR', 'badges:mr_refused,dl_passed_21', 'docsReadonly', 'deadline:lease21', 'chatter:mrRefused,mrSent,mrCreated'],
        marks: [['V-07', '[name=alert_items] [data-pv=refused]', 't'], ['V-03', '[name=alert_items] [data-pv=deadline_alert]', 't'], CH],
        today: [] },
      { k: 'manual', label: 'Mode manuel', tabs: { 'Registration Info': 'new_myrent_manual_registration_info' }, tab: 'Registration Info',
        prov: 'Capture réelle : nouvel enregistrement MyRent depuis le bail 21, « Registration mode » mis sur « Manual » (non sauvegardé).',
        dToday: [], dProp: ['manualNoSend', 'chatter:'], marks: [['V-11', '.o_form_statusbar .o_statusbar_status', 'l'], CH], today: [['V-11', '.o_statusbar_buttons', 'r']] }
    ]
  },
  irisbox: {
    label: 'Formulaire IRISbox', cases: [
      { k: 'blocked', label: 'Brouillon bloqué', tabs: { 'Registration Data': 'reg3_registration_data', 'Property details': 'reg3_property_details' }, tab: 'Registration Data',
        prov: 'Dérivé de la capture IRISbox #3 (Ixelles) : date de signature et compteur électrique vidés.', derived: true,
        dToday: ['noSignature', 'noMeter'], dProp: ['noSignature', 'noMeter', 'badges:property3,tenants3,signature,meter', 'deadline:lease23', 'meterCreatable', 'chatter:created3'],
        marks: [['V-02', '[name=alert_items] .o_yr_al_line > :first-child', 't'], ['V-08', '[name=alert_items] [data-pv=signature]', 't'], ['V-08', '[name=alert_items] [data-pv=meter]', 't'], ['V-08', '.o_dialog [name=date_signature]', 'r'], ['V-09', '[name=electric_counter]', 'r'], CH],
        today: [['V-02', '[name=alert_items]', 't'], ['V-09', '[name=electric_counter]', 'r']] },
      { k: 'soon', label: 'Délai proche', tabs: { 'Registration Data': 'reg3_registration_data', 'Property details': 'reg3_property_details' }, tab: 'Registration Data',
        prov: 'Dérivé de la capture IRISbox #3 : date de signature au 20 octobre 2026 (exemple) et compteur vidé. Le 9 décembre, il reste 12 jours.', derived: true,
        dToday: ['signedSoon', 'noMeter'], dProp: ['signedSoon', 'noMeter', 'badges:property3,tenants3,meter,dl_soon', 'deadline:soon', 'meterCreatable', 'chatter:created3'],
        marks: [['V-03', '[name=alert_items] [data-pv=deadline_alert]', 't'], ['V-03', '[name=registration_deadline]', 'r'], ['V-08', '[name=alert_items] [data-pv=meter]', 't'], CH], today: [] },
      { k: 'locate', label: 'Adresse non localisée', tabs: { 'Registration Info': 'reg4_registration_info', 'Registration Data': 'reg4_registration_data', 'Property details': 'reg4_property_details' }, tab: 'Registration Info',
        prov: 'Capture réelle #4 (brouillon envoyé le 8 décembre, référence de test LR-261208-230053).',
        dToday: [], dProp: ['badges:locate,dl_sent_late_ib', 'deadline:lease21', 'chatter:ibSent,ibCreated'],
        marks: [['V-10', '[name=alert_items] [data-pv=locate]', 't'], ['V-10', '.o_statusbar_buttons', 'r'], ['V-03', '[name=alert_items] [data-pv=deadline_alert]', 't'], CH],
        today: [['V-10', '.o_statusbar_buttons', 'r']] },
      { k: 'refused', label: 'Refusé', tabs: { 'Registration Info': 'reg4_registration_info', 'Registration Data': 'reg4_registration_data', 'Property details': 'reg4_property_details' }, tab: 'Registration Info',
        prov: 'Aujourd\'hui : capture réelle #4, la fiche reste « Sent » après le refus. Proposé : dérivé de #4 avec le vrai texte reçu le 8 décembre.', derived: false, todayLabel: 'Aujourd\'hui (capture réelle, état « Sent »)',
        dToday: [], dProp: ['status:rejected', 'cardRefusedIB', 'badges:ib_refused,dl_passed_21', 'deadline:lease21', 'chatter:ibRefused,ibSent,ibCreated'],
        marks: [['V-07', '.o_form_statusbar .o_statusbar_status', 'l'], ['V-07', '[name=alert_items] [data-pv=refused]', 't'], ['V-03', '[name=alert_items] [data-pv=deadline_alert]', 't'], CH],
        today: [['V-07', '.o_form_statusbar .o_statusbar_status', 'l']] },
      { k: 'manual', label: 'Mode manuel', tabs: { 'Registration Info': 'new_irisbox_manual_registration_info' }, tab: 'Registration Info',
        prov: 'Capture réelle : nouvel enregistrement IRISbox depuis le bail 21, « Registration mode » mis sur « Manual » (non sauvegardé).',
        dToday: [], dProp: ['manualNoSend', 'chatter:'], marks: [['V-11', '.o_form_statusbar .o_statusbar_status', 'l'], CH], today: [['V-11', '.o_statusbar_buttons', 'r']] }
    ]
  }
};

window.C = { TODAY, DEADLINE, A, M, SCREENS, MR_REASON, MR_SHOWN, IB_REASON };
})();
