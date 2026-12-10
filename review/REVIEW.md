# Independent review — Prototype V5, lease registration MyRent + IRISbox (19.1)

Reviewed: `prototype_myrent_irisbox_v5.html` (2 805 376 bytes), opened by `file://` in headless Chrome at 1440 × 900,
with real clicks on the shell and in the Odoo frame. No server, no database, no network, no file changed outside `review/`.

References used: `10_v5_context.md` (owner rules §2, PM table §3), the PM's V4 answers JSON (comments quoted in §3),
`v5_step1/screens/*` (41 real 19.1 screenshots), `v5_step1/A_design_analysis.md`, `09_phase2_submissions.md` (N-01),
`07_legal_rules.md`, and `git show origin/19.1:` for `rules.md`, `realty_theme/DESIGN.md` and the 19.1 views.

Screenshots: `review/shots/` (walk 1, hash navigation), `review/shots2/` (walk 2, real clicks, panel open and closed),
`review/shots3/` (pages, widths). Scripts and raw logs: `review/_tools/`, `review/walk2.json`, `review/valflow.json`.

**Counts: 3 Blocking · 12 Important · 19 Minor.**

---

## Blocking

### B1. The alert badge line overflows into the chatter; "+n more" does not appear
- **Screen:** MyRent "Brouillon bloqué" (Proposé); IRISbox "Brouillon bloqué" (Proposé, panel open).
- **Seen:** reached by the shell buttons (Formulaire MyRent → Refusé → Brouillon bloqué, or after "Recommencer la démo"),
  the line shows 5 or 6 badges in one row; the last one ("Te…", "Tenant Marc Janssens") runs under the chatter and there
  is **no "+n more"**. Pin 2 « +n more » then explains a control that is not on screen and its popup lands top-left,
  far from any target. On IRISbox with the side panel open, "Electricity meter missing" is not visible at all and pin 4
  (meter) is hidden. The same screen reached another way (first visit, or after a mode switch) shows "2 + +4 more":
  the result depends on the click path.
- **Cause (code):** `proto.js` applies the derivations in the order `badges → deadline → chatter`; `OF.setBadges`
  measures the line width (`fitBadges`) before `addChatter` narrows the sheet. Nothing re-fits after the chatter is
  inserted (the iframe `resize` listener never fires on a shell click).
- **Expected:** rule D6 and the approved design: one line, urgent first, the rest in "+n more", every time.
- **Impact:** the core change of the proposal (P1 "Voir dans le prototype", V-06) is shown broken to the PM.
- **Shots:** `shots2/pin_myrent_blocked_more.png`, `shots/badge_myrent_blocked_0_hover.png`,
  `shots/nav_click_irisbox_blocked.png`; correct state for comparison `shots/nav_click_myrent_blocked.png` and
  `shots3/more_list_open.png` (when "+4 more" does show, its list and row clicks work).

### B2. Default layout (side panel open) squeezes the 19.1 form: values cut, header wraps, chatter beside the form
- **Screen:** every registration screen while the "Points à valider" panel is open — and it opens by itself on the
  first screen visit.
- **Seen:** the Odoo frame is about 1 080 px wide but keeps the captured wide layout (form + chatter side by side).
  Values are cut: "Registration mode **Autc**", "Language **Fren**"; IRISbox header wraps ("Finalize" on a second row
  under "Update"); fewer badges fit (see B1). On the lease screens the captured lease badge line (static) runs past the
  sheet edge: "Invoiced until: change it with care", "+2 more", "No rental deposit" are cut (`walk3.json` → `fit`).
  Nothing like this exists in the real screenshots.
- **Expected:** fidelity to 19.1 (owner rule 6). At this width Odoo puts the chatter **under** the form (rules.md H6:
  "Tablet (768–1399 px): chatter under the form, as Odoo"). Either keep the frame ≥ 1 400 px when the panel is open, or
  render the narrow layout.
- **Shots:** `shots2/panel_irisbox_refused_prop.png`, `shots2/panel_irisbox_blocked_prop.png`,
  `shots2/panel_myrent_blocked_prop.png`, `shots/nav_click_irisbox_blocked.png`.

### B3. P3 / V-26 proposes a fix that the evidence says cannot work, and presents an unconfirmed rule as product text
- **Screen:** IRISbox "Adresse à localiser (V-26)"; validation point P3; badge "Building address to locate".
- **Seen:** the badge hover says "IRISbox must find this address in the Brussels address register before Finalize. Open
  the address and check the street, number and box." P3 proposes: before Finalize, if the address "n'est pas reconnue",
  a badge sends the user to the address to check street, number and box.
- **Why it is wrong:** `09_phase2_submissions.md` §4 (N-01) says the module **never sends** `bestAddressId` nor
  `addressAddedManually`, that the test address "Rue du Prince Royal 10, 1050 Ixelles" is a real, correct address, and
  that probably **every** Brussels lease stops at Finalize. Checking street / number / box cannot change that; the fix is
  in the code (address lookup, or the manual-address flag). P3 also never says how YouRent would know, before Finalize,
  that the address "is not recognised" (no lookup exists). The PM answered V-26 "No, I want the purpose explained": he
  would now validate a behaviour that does not solve the problem.
- **Also:** the product text states as fact a rule that P3 itself lists as uncertain ("Ni la documentation ni le module
  ne le disent"). The badge sentence is invented product text, not tagged.
- **Expected:** P3 states the known cause (field never sent), the two code options from N-01, and what the user would
  see in each; the badge text stays neutral until the supplier confirms.
- **Shots:** `shots2/badge_irisbox_locate_locate_hover.png`, `shots2/badge_irisbox_locate_locate_click.png`,
  `shots2/val_vgo_P3.png`.

---

## Important

### I1. Lease 23 is both "non-residential, not registered by YouRent" and the residential IRISbox draft example
- **Screens:** Bail · "Bail non résidentiel" (lease 23, shell says "bureau, Ixelles"); IRISbox "Brouillon bloqué" (#3,
  "bail 23, Ixelles").
- **Seen:** the same lease is used to show "YouRent does not register non-residential leases" and, two clicks later, a
  blocked IRISbox draft with residential alerts. The IRISbox shell bar does not say lease 23 is non-residential (only
  BUILD_REPORT deviation 7 does). The lease frame itself shows a "Building" property and an "Occupant", nothing says
  "office", so "(bureau)" in the shell is not visible in the screen.
- **Expected:** V-04 / V-23 (PM: options not even available for these leases). Use a residential source for the
  IRISbox draft, or say it in the shell bar.
- **Shots:** `shots/lease_nonres_prop_Onboarding_a.png`, `shots2/irisbox_blocked_prop_RegistrationData_0.png`.

### I2. P1 claims something the prototype does not show, and the PM's two general concerns are not answered
- **Seen:** P1: "chaque information qui manque **ou qui ne sera pas envoyée** devient un badge". No screen shows a badge
  for data that is not sent (the PM's V-05 reason: "rien que pour la partie bien, il y a des infos qui ne s'envoient pas à
  MyRent"). The PM's general comment "il ne sert à rien de montrer des données inutiles au gestionnaire" is not covered by
  any point or screen: the form is unchanged (owner rule 6), but nobody tells the PM, so it reads as ignored.
- **Expected:** owner rule 7 (all PM answers applied) and rule 9 (understandable points). Either draw one "not sent"
  badge or remove the claim; add one line in "Décisions du PM appliquées" for the general comment.
- **Shots:** `shots2/val_02_decisions_expanded.png`, `shots2/val_vgo_P1.png`.

### I3. P1 and the PM page use words a PM will misread
- **Seen:** P1 "Le **responsable du produit** demande plutôt un seul formulaire" (the reader *is* the product manager);
  PM page V-05 "Remplacé par la **règle du propriétaire**" (in a real-estate tool, "propriétaire" reads as "landlord").
- **Expected:** name the person or role without ambiguity ("le product owner (Akram)", "la règle du responsable").
- **Shots:** `shots2/val_02_decisions_expanded.png`, `shots3/page_pm.png`.

### I4. V-13 (deadline alert and thresholds, PM "Yes") and V-14 e are not drawn; a late lease shows nothing late
- **Seen:** only the "Registration deadline" date. MyRent "Envoyé" (signature Jun 15, 2025, sent Dec 8, 2026) shows
  "Aug 18, 2025" with no sign that it is 16 months late; no warning / danger / overdue badge anywhere. V-14 e (tenants
  changed) is "gardée, pas dessinée". The PM page admits both.
- **Expected:** V-13 "Kept" in `10_v5_context.md` §3; `07_legal_rules.md` §C gives warning / danger / overdue. One
  derived badge would let the PM check it. V-20 (certificate on the lease) is only a chatter sentence; no lease screen.
- **Shots:** `shots/myrent_sent_prop_RegistrationData_a.png`, `shots3/page_pm.png`.

### I5. "Click opens an existing dialog" holds for 2 of 7 badge types; the one dialog used is modified
- **Seen:** tenant → tenant dialog (real) and signature → "Lease dates" dialog. Landlord, lease contract → scroll to a
  field; property address → open address panel; meter → tab switch + toast "Cliquez dans le champ…" (two more clicks);
  refused → tab. The "Lease dates" dialog gets a new "Signed on" row that 19.1 does not have; it is pinned but not tagged
  in the frame.
- **Also in that dialog:** Start Sep 8, 2026 → End Dec 7, 2026 with "Duration **24.03 months**" (lease 21's value);
  the "Signed on" input cannot be typed in, yet Save "records" Sep 8, 2026.
- **Expected:** approved design ("click to an existing dialog"); rule 3 ("new widget" tag for what does not exist).
- **Shots:** `shots2/badge_irisbox_blocked_signature_click.png`, `shots2/badge_irisbox_blocked_signature_save.png`,
  `shots2/badge_myrent_blocked_landlord_click.png`, `shots2/badge_irisbox_blocked_meter_click.png`.

### I6. The open address panel shows another record's data and cuts its own values
- **Seen:** MyRent #7 (property "2018 Antwerp · Belgium", badge "Street, street number" missing) → the panel shows
  "Complete address **Rue de la Croix 22**" (lease 23's Ixelles street, copied from the #3 capture) with an empty Street.
  IRISbox "locate": in the panel "Rue du Prince Ro", No. "1(", Box "3[" are cut and the panel covers "Additional address
  information". IRISbox "Brouillon prêt" (Proposé) has the same cut values in its open address parts (street, No., Box)
  and MyRent "Brouillon prêt" cuts the landlord street (`walk3.json` → `fit`, panel closed).
- **Expected:** the record's own values, readable (real `35_new_myrent_from_lease21_rest.png` shows the full panel).
- **Shots:** `shots2/badge_myrent_blocked_property_click.png`, `shots2/badge_irisbox_locate_locate_click.png`.

### I7. Manual mode: the screen contradicts the "Informations" page
- **Seen:** IRISbox "Mode manuel" (Proposé) still shows **Send draft**; MyRent "Mode manuel" still shows **Confirm**.
  Informations V-32 says "En mode manuel, aucun bouton n'envoie à l'autorité".
- **Expected:** one story. (Hiding the button also needs the dev's OK under rule C0; say so.)
- **Shots:** `shots2/irisbox_manual_prop_RegistrationInfo_0.png`, `shots3/page_info.png`.

### I8. IRISbox "Refusé": a new status behaviour without a pin, and no next step
- **Seen:** Proposé sets the status bar to **Rejected** (today IRISbox never writes it — the shell says so), but no pin
  names this change. The header still shows **Update** and **Finalize**; nothing tells the user what to do next.
- **Expected:** a pin for "status Rejected" (code change) and the expected action after a refusal.
- **Shots:** `shots/irisbox_refused_prop_RegistrationInfo_a.png`.

### I9. The MyRent refusal text is invented but shown as authority text inside the product
- **Seen:** badge, card and chatter say "Refused by MyRent: Le document joint n'est pas un contrat de bail signé par
  toutes les parties." The only "example" warning is in the shell bar. PM V-10 asked for the **real** error text.
- **Expected:** a visible "example" marker next to the text in the frame, or a real SPF message.
- **Shots:** `shots2/badge_myrent_refused_refused_hover.png`.

### I10. Switching Today / Proposé loses the scroll position
- **Seen:** scrolled to 700 px in "Registration Data", switch mode → back to the top (`scrollTop` 0). Comparing a field
  low in the form (deadline, meters, tenants) needs scrolling again after each switch.
- **Cause:** `OF.getScroll/setScroll` use `.o_action_manager .o_content`; the element that scrolls is
  `.o_form_sheet_bg`. Same no-op in `renderFrame(true)` after a dialog Save or "Done".
- **Shots:** `review/_tools/install_click.py` output (scroll_after_mode_switch: 0).

### I11. The document dialog contradicts its card on refused / registered states, and still edits sent documents
- **Seen:** MyRent "Refusé" (Proposé): the card says **REJECTED** with the rejection text; a click on the card opens
  "Open: Documents" with **Status IN VALIDATION** and an **empty Rejection Reason**. The derivation in `docDialog()`
  looks for `[name=status] input` / `[name=rejection_reason] textarea|input`, but the captured dialog renders these
  read-only fields as plain text, so nothing is replaced (same for "Enregistré"). The same dialog on a sent document
  keeps **Add contract / Add certificate** and Save, in Proposé too — V-11 "sent documents protected" is applied to the
  Registration Data section only.
- **Expected:** card and dialog tell the same status and reason (V-10); V-11 covers the dialog or says why not.
- **Shots:** `shots3/docdlg_myrent_refused_prop.png`, `shots3/docdlg_irisbox_sent_today.png` (real:
  `v5_step1/screens/12_reg4_irisbox_sent_registration_info_dialog_document.png`, matches the Today capture).

### I12. With the chatter added, the tenant list keeps its full-width columns: "Tenant type" disappears
- **Screen:** every registration screen in Proposé, tab "Registration Data", section Tenants.
- **Seen:** the captured list keeps its 1 359 px column widths inside an ~850 px sheet: "Street number" is cut to
  "Stree", **"Tenant type" (Occupant) is not visible**, and the table runs under the chatter. Real 19.1 recomputes
  column widths. This hides the column that V-18 (guarantors not sent as tenants) depends on.
- **Expected:** the 19.1 list at the Proposé width (rules.md F6/F15: embedded list fits the sheet).
- **Shot:** `shots2/myrent_blocked_prop_RegistrationData_2.png`.

---

## Minor

1. **Pins cover what they explain.** Pin 1 and the vsys "P1" chip sit on the first badge's icon; pin 5 and "P5" sit on
   the "Draft" stage; pin 2 covers the end of "Tenant Els Willems". The "Points à valider" side tab covers the pager's
   "next" arrow (already noted by the builder). `shots/myrent_blocked_prop_RegistrationData_a.png`.
2. **Pin 3 "Date limite" is off-screen** when P1 "Voir dans le prototype" lands (deadline is below the fold);
   `valflow.json` vgo_P1.
3. **Docs read-only (MyRent Envoyé):** section title stays "SELECT OR UPLOAD NEW DOCUMENTS"; "Inventory contract" label
   with no value. `shots/myrent_sent_prop_RegistrationData_a.png`.
4. **New counter dialog:** "Properties: Which properties?" is empty — the PM cannot see that the new meter is linked to
   the property. `shots2/badge_irisbox_blocked_meter_create_dialog.png`.
5. **"ELEC-22-001" appears typed** in the counter field without any typing. `shots2/badge_irisbox_blocked_meter_dropdown.png`.
6. **Derived empty required fields** (IRISbox blocked: electricity counter, signature date) do not show the 19.1 blue
   "required" underline that an empty required field gets (`A_design_analysis.md` §0.3). Not verified against a real
   empty-field screenshot. `shots2/irisbox_blocked_today_Propertydetails_1.png`.
7. **"Refusé" Today is labelled "capture réelle"** (`derived: false`) while it is the "Sent" capture used to illustrate a
   refusal; the text explains it, the label does not.
8. **Chatter of derived states** shows invented, real-looking events (Finalize succeeded Dec 8 4:55 PM, three minutes
   after the real refusal at 4:52 PM; YourentBot Dec 9 7:02 / 7:05 AM; certificate file names). Marked "dérivé" only in
   the shell bar.
9. **Signature state leaks across screens:** after "Save" in Lease dates, `sigSet` stays true until "Recommencer la démo".
10. **Screen state lost on reload:** the page returns to the guide (answers and name are kept). `valflow.json`.
11. **"ouvrir l'écran" on "Mise en service"** opens no screen (scene "install" has none; only the side panel changes).
    `shots3/guide_install_click.png`.
12. **Stale V4 wording:** guide "Les badges numérotés … (par exemple **V-07**)" and side panel "badges numérotés (V-…)" —
    V5 uses P1–P5. `shots3/page_guide.png`, `shots3/page_pm.png`.
13. **French slips:** "En attente d'un tiers **1 points**" (decisions page); V-29 answer "MyRent accepte donc ce champ,
    mais … son acceptation n'est pas vérifiée" (contradicts itself); guide "Les données sont fictives" while the two test
    references and the IRISbox error are real.
14. **"Où le voir"** on the PM page is plain text, not a link to the screen.
15. **`View` button in the lease list stays `btn-info`** (19.1 as is); `A_design_analysis.md` §5 V-02 notes rule C5
    wants it light. Not a regression, but the V-02 screen is the place to show it.
16. **Toasts pile up** (up to 3 stacked over the chatter bottom-right) after a few clicks; they hide the chatter end.
    `shots2/badge_irisbox_blocked_signature_save.png`.
17. **Silent clicks** (no effect, no toast) on elements a PM will try: rows of the lease "Lease registration" list
    (19.1 opens the record), lease header buttons Confirm / Open / Reset / Terminate, smart buttons Documents / Tickets,
    "Create expertise", lease tabs other than Onboarding, notebook tab already active. 1 954 clicks swept, 0 errors
    (`walk3.json` → `clicks`). Chatter, pager and status-bar clicks are silent too, as expected.
18. **A pin whose target scrolled above the form is drawn over the YouRent navbar** (pin 3 over "Dashboards").
    `shots2/myrent_blocked_prop_RegistrationData_2.png`.
19. **"Finalize" in Proposé always succeeds** (goes to "Enregistré") except on the "Adresse à localiser" state, while
    `09_phase2_submissions.md` N-01 says every Brussels Finalize likely fails today. Ties to B3.

---

## Requirements check

### Owner's rules (10_v5_context.md §2)
| # | Rule | Verdict |
|---|---|---|
| 1 | 100 % design system | Not met at the default width (B2); badge line breaks D6 (B1) |
| 2 | Reuse existing widgets | Met (alert_list, yr_address, chatter, statusbar, FormViewDialog) |
| 3 | New widget tagged | No "new widget" tag anywhere; "Signed on" row in Lease dates is new and untagged (I5) |
| 4 | Minimise clicks, no wizard | Met for the form; meter needs 3 clicks after the badge (I5) |
| 5 | Like the lease form, missing-information list | Met in principle; broken in practice (B1) |
| 6 | No field redesign, looks like 19.1 | Met at 1 440 px with panel closed; not met with panel open (B2) |
| 7 | All PM answers applied | V-13, V-14 e, V-20 not shown (I4); V-05 reason and general comment not covered (I2); V-26 explanation misleading (B3) |
| 8 | Auto-install for all clients | Restricted to Belgian companies, asked as P4 — acceptable, but it changes the owner's rule: say so in P4 |
| 9 | Few validation points | Exactly 5 (P1–P5) ✔ |

### PM table (§3)
| Point | Verdict |
|---|---|
| V-01 | Applied (lease cases Liège, Paris); P4 narrows "all clients" |
| V-02 | Applied (no IRISbox outside Brussels, no "Why", manual records kept) |
| V-03 | Applied |
| V-04 | Applied on the lease screen; contradicted by the IRISbox draft built on lease 23 (I1) |
| V-05 | Open as P1; the PM's reason is claimed but not shown (I2) |
| V-06 | Applied, but broken line (B1) |
| V-07 | Partly: 2 of 7 badge types open a dialog; the dialog is modified (I5) |
| V-08 | Code only; screen still shows red rows + badges, consistent |
| V-09 | Applied ("Create and edit…") |
| V-10 | Applied (chatter, earlier steps kept); MyRent text invented (I9) |
| V-11 | Applied in Registration Data only; the document dialog still offers Add contract / Add certificate (I11) |
| V-12 | Applied (no column) |
| V-13 | **Not shown** (I4) |
| V-14 | a, d shown; e not shown (I4) |
| V-15 | Applied (record-only) |
| V-16, V-24, V-25 | Removed ✔ |
| V-17 | Removed; P2 keeps today's region rule — consistent |
| V-18, V-19 | Code / out of screen ✔ |
| V-20 | Only a chatter sentence (I4) |
| V-21 | Applied (both buttons) |
| V-22 | Applied (date, never blocking); legal computation checked: Nov 2, 2026 and Aug 18, 2025 are correct |
| V-23 | Applied by V-04 |
| V-26 | Misleading (B3) |
| V-29, V-30, V-35 | Answered on Informations; V-29 wording contradicts itself (Minor 13) |

### Validation points
Exactly five (P1–P5). P2, P4, P5 are clear for a PM. P1 contains an unsupported claim and an ambiguous role (I2, I3).
P3 is not understandable as a decision because its stated cause and fix do not match the documented cause (B3).

---

## Behaviour
- **Network:** 0 requests other than the bundle's own `file://` URL in every run (walks 1–3, validation flow, pages).
- **Console:** no error, no warning and no page error (`walk3.json` → `console`, `pageerrors`; `valflow.json`).
- **Switches:** every screen × state × mode × tab renders (62 combinations); Today / Proposé and all state buttons work.
- **Validation flow:** name typed, 5 answers clicked, comment typed, JSON downloaded
  (`validation_myrent-irisbox_v5_relecteur-test_2026-12-09.json`, 5 decisions + comment), reload keeps name, answers and
  comment ("5 / 5 décidés"), "Synthèse" imports own answers. ✔ (`valflow.json`, `shots2/val_*.png`)
- **Dead clicks:** see Minor 17. Badge clicks, "+n more" (when it shows), tenant rows, document cards, address
  "Done", meter dropdown and both Odoo dialogs' Save / Discard / × all respond.
- **Walk 2 note:** the walk-2 run (`_tools/walk2.py`) stopped on its time limit before writing `walk2.json`; its
  screenshots in `shots2/` are complete for badges, pins and scroll captures; the click sweep was redone by `walk3.py`.

## Privacy (offsets in the bundle, values not repeated)
- National-number patterns (`NN.NN.NN-NNN.NN`, 11 digits): **none**. National Number inputs are all empty
  (offsets 2510294, 2517809, 2525314, 2532694, 2540119).
- 11-digit hits are a French phone number in `tel:` links (1966643, 1966671, 1966704).
- Phone numbers (Belgian mobile format): 1854515; 1930394 and 8 more up to 2003726.
- E-mail addresses (all demo domains `.test`, `example.com`, `yourent.immo`): 1833901 (+13), 1930568 (+8), 1854573,
  1966814 (+2).
- Birth place / birth date of a demo tenant in a tenant dialog: 2516451, 2517094; landlord birth date 2044905 (+7).
- 40-hex IRISbox document references (test server): 2099750, 2101086, 2545392 — BUILD_REPORT says only the two test
  references appear; these are also there.
- Internal server URLs `http://localhost:8400/...` left in the captured HTML (rewritten at run time): 35, first 1811229.
- Tokens, keys, PEM certificates, JWT, bearer strings, IBAN, VAT numbers: **none** (one VAT placeholder at 2495212 is
  Odoo's standard placeholder).
- Person names: all demo names; those visible in the real screenshots (Anthony Barthelemy, Els Willems, Nathalie Maes,
  Marc Janssens, Doe John, Mitchell Admin, Philippe Hermans, Immo Liège / Antwerpen). Not in any real screenshot:
  "Immo Paris" (1966457) — demo name of lease 7. No name of a team member or client was found.

## What I did not check
- Phone width and tablet width as Odoo would render them (only 1 280 / 1 440 / 1 920 px desktop shots).
- Firefox / Safari; double-click opening in a desktop session.
- Pixel-level comparison of every dialog with its real screenshot (tenant and IRISbox document dialogs compared by eye;
  co-landlord, landlord, requester dialogs not compared).
- Keyboard navigation and screen-reader labels.
- Hover cards of the "+n more" rows (the list itself and a row click were checked: `shots3/more_list_open.png`,
  row 3 opens the tenant dialog).
- Whether the real 19.1 Lease dates dialog / counter FormViewDialog match the captured ones (no real screenshot exists).
- Legal deadlines beyond the two examples; legal correctness of the Informations answers beyond the code references.
