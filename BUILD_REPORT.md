# Build report — Prototype V5 (2026-12-09)

## What was built

- `prototype_myrent_irisbox_v5.html`: 2.77 MB after the fix pass (2.68 MB before), one file, works from file:// and from http://127.0.0.1:8455 (both tested).
- 3 screens, each with a "Today (19.1)" / "Proposed" switch and numbered pins:
  - **Lease, Onboarding tab**: 5 cases. Brussels residential, new: MyRent + IRISbox buttons. Brussels with registrations in
    progress: list unchanged. Belgium outside Brussels: MyRent only, no change. Non-residential (lease 19 relabelled "Business"): no button + one
    `o_yr_hint` sentence. Property outside Belgium: no button + one `o_yr_hint` sentence.
  - **MyRent form**: draft blocked, draft ready, sent, refused, registered, manual.
  - **IRISbox form**: draft blocked, deadline close (derived), draft ready, sent, address not located (V-26), refused,
    registered, manual.
- Proposed changes, all built from existing 19.1 markup:
  - One `alert_list` badge per blocking issue. Hover card (level, fact, description). A click opens the existing
    dialog (tenant, Lease dates, Create Electricity counter) or reveals the form field (landlord, property address,
    document). Overflow goes into the existing "+n more" list.
  - "Registration deadline" as a plain date field in "Contract information". It is empty without a signature date and
    never blocks.
  - Two alerts on the record only (IRISbox): signature date missing, electricity meter missing. The meter many2one
    offers "Create and edit…".
  - Documents read-only once sent (MyRent; IRISbox already shows them this way).
  - Refusal: status "Rejected", REJECTED card with `rejection_reason`, a badge and a chatter line.
  - Chatter on the right, one line per step, cloned from the lease chatter DOM.
  - V-26 (rewritten in the fix pass): a static badge "Building address not located in the Brussels address register";
    Finalize shows why it cannot work. See P3 and the Fix pass section.
- Pages: "Décisions du PM appliquées" (no buttons) and "Informations" (V-29, V-30, V-35, fixes V-27…V-40).
- Validation: the 5 points P1–P5, through `vsys.js` from V4 (small changes in the fix pass, listed in README).

## New widgets

None. The only frame-only CSS is the `.proto_pulse` outline that shows where a click landed.

## Deviations from the real DOM / CSS, and why

1. **Lease dates dialog: added a "Signed on" row** (Proposed only, pinned). The 19.1 dialog has no signature date field.
   The signature alert needs a place to fix it. The row is a clone of the dialog's own empty "Notice by" date row.
2. **Landlord badge reveals the form fields** instead of opening a dialog. The partner dialog has no birth place/date
   fields; in 19.1 they are edited on the registration form.
3. **IRISbox "Refused" Today = the Sent capture.** Today IRISbox never writes "Rejected": a refused Finalize leaves the
   record "Sent". Proposed is derived from #4.
4. **MyRent refusal text is an example** (marked as such). No real MyRent refusal was observed. The IRISbox text is the
   real one from the 8 December test: "The bestAddressId of the building address is missing (LR_VAL_5061)".
5. **IRISbox "draft blocked"**: in both modes, the signature date and the electricity meter of the #3 capture are
   cleared so that the two record alerts can be shown (marked "dérivé").
6. **Registered states, certificate file names** (`certificate_<reference>.pdf`): derived. The names are invented.
7. **Lease 23 records** (#3, #6) are non-residential demo data shown as residential drafts. The deadline examples use
   the legal rule (2 months after signature, next working day; Aug 15 checked). Other holidays are not checked.
8. **Captured images and links**: server image URLs are replaced by the captured data URI. Unknown images are removed
   (e.g. `/web/static/img/placeholder.png`). Every link points to "#". This is needed so that nothing is loaded.
9. **Inputs are read-only** in the frame: the screens are frozen copies, not a form you can type in.
10. **Full compiled CSS, not purged.** The bundle fits within 3 MB with the full `web.assets_web.min.css`, so no rule was
    removed. Only server `url(...)` values were dropped, plus the source-map comment. Only the two icon fonts are embedded.
    The text font is the browser's system stack, so it can differ per OS.
11. The vsys side tab "Points à valider" was moved down in the fix pass so that it no longer covers the pager.
12. At the Proposed width (form + chatter), the "Energy Performance Level" bubbles go a few px beyond the sheet edge.
    This is the real widget at that width.

## What is not identical

- Today mode of every derived state (refused, registered, IRISbox blocked) is a DOM edit, not a capture.
- The Odoo error dialog of a refused Finalize is not captured. P3 "Today" shows the old V4 screenshot `t_finalize_error.jpg`.
- The 19.1 IRISbox electricity counter field is `no_create`. Its own empty dropdown was not captured. The proposed
  dropdown reuses the lease form's many2one dropdown markup.
- Dialog open/close, hover card and "+n more" behaviours are re-created in JS. The markup and classes are the product's
  (TodoBadges, `o_popover`, FormViewDialog). Timing and animation are not.

## Self-check results

- `tools/selfcheck.py` (bundle, file://, 1440 px): **68 screenshots after the fix pass** (64 before) in `check/` (every screen × state × tab × mode +
  2 pages). **0 external requests, 0 console errors.** (A first run found that captured `<img>` tags were requesting
  localhost:8400 before the rewrite. This was fixed in `odoo_frame.js`. The run was repeated and is clean.)
- Side by side with `v5_step1/screens` (`check/compare_*.png`): registration #5 "Registration Info" and #4 "Property
  details" match the real screens apart from the shell bar and the side tab. The earlier check of #7 matched screen 30.
- Interactions (headless): badge hover card, "+n more" → tenant dialog, property badge → open address panel, signature
  badge → Lease dates dialog → Save hides the badge, meter badge → dropdown → "Create Electricity counter" dialog.
  Fixed during the check: pins drawn over open dialogs (now hidden), "Signed on" label wrapping.
- `tools/check_validation.py` (file://): name typed, P1–P5 answered by clicks, JSON downloaded
  (`validation_myrent-irisbox_v5_<name>_<date>.json`, holds the 5 decisions), after reload the name and 5 answers are
  kept ("5 / 5 décidés"). `checkLinks` and `checkBadges` are OK for the 4 points with a screen target (P4 has none).
- Bundle scan: no SSIN or national number, no requester identity, no token, key or certificate. Only the two test
  references 2026120800004045086 and LR-261208-230053 appear.

## Safety

- Only http://localhost:8400 was used. The server ran with a dead proxy. All capture runs reported 0 blocked RPCs and no
  Confirm / Send draft / Finalize / Update / Check status call.
- After the work: server stopped; registrations #3–#7 `write_date` unchanged (last one 2026-12-09 09:20:51); 0 active
  crons; `git status` of `Realty_V14-irisbox-191` clean; no commit, no push. The 8455 test server was stopped.
- prototype, prototype_v2, _v3, _v4 were not touched.

## Not verified

- Firefox and Safari (only headless Chrome was used). Opening by double-click in a desktop session was not tried.
  file:// was tested headless.
- The exact IRISbox rule behind "bestAddressId" (to confirm with the supplier, point P3).
- The effect of `auto_install` + `countries: ['be']` on a real Belgian / non-Belgian database (P4 describes it, nothing was installed).
- Whether MyRent accepts a "yes" withholding tax (V-29): read in the code only.

## Fix pass (2026-12-10)

Input: `review/REVIEW.md` (3 Blocking, 12 Important, 19 Minor) and the coordinator's decisions. `review/` was not edited.
Result: **28 fixed, 2 partly fixed, 4 not fixed** out of 34 findings.
Bundle: **2.77 MB**. Every fix was checked on a new screenshot (`check/fix_*.png`, facts in `check/fix_results.json`).

### Blocking
- **B1** Fixed. The badge line is fitted after the final layout and again on every screen, state, mode switch and resize.
  Reached by the shell buttons (the failing path): "+3 more", line ends at x 870 inside the sheet (887). `fix_B1_*.png`.
- **B2** Fixed. The panel is closed by default and overlays the page (frame stays 1440 px wide). The 19.1 XXL rule
  (1400 px, `form_compiler.js`) is applied: below it the chatter goes under the form, as in the lease 21 capture at
  1200 px. At 1280 px: chatter in `.o_form_sheet_bg`, line "+1 more". `fix_B2_*.png`.
- **B3** Fixed. No advice to check street/number/box. P3, the badge, the pin and the Finalize message state the facts
  (8 Dec test: draft accepted, Finalize refused "The bestAddressId of the building address is missing"; the module never
  sends the identifier, 09_phase2_submissions.md N-01, so probably every Brussels lease fails), the proposal (YouRent
  gets the identifier from the Brussels address register and sends it; badge "Building address not located in the
  Brussels address register" while missing; Finalize explains why) and the open points for the IRISbox supplier (how the
  identifier is obtained, whether a manual-address option exists). `fix_B3_*.png`.

### Important
- **I1** Fixed. The non-residential case uses lease 19 ("1102 - Meuse > M.01/Claes", Liège, type set to Business);
  lease 23 stays only the residential IRISbox draft. `fix_I1_lease_nonres.png`.
- **I2** Fixed. P1 no longer claims "ne sera pas envoyée"; it invites a comment. A "Général" row on the PM page answers
  the general comment (real 19.1 screens, no added data except badges, deadline, history). `fix_I2_pm_page.png`.
- **I3** Fixed. "product owner" instead of "responsable du produit"; rule names explicit.
- **I4** Fixed. Deadline alert badges (07_legal_rules §C thresholds): passed (MyRent/IRISbox blocked, ready, refused),
  close (new derived IRISbox state "Délai proche", 12 days left on 9 Dec, also reached by Save in Lease dates), "Sent
  after the deadline" on sent leases. Never blocking. `fix_I4_*.png`.
- **I5** Fixed. Tenant → tenant dialog, signature → Lease dates, refusal → document dialog. No dialog holds the other
  data: the click goes to the field and marks it `o_field_invalid` (landlord, lease contract, meter, deadline); property
  address opens the yr_address panel with the missing parts invalid. The pin note says which is which. "Signed on" has
  its own pin and note (field added to an existing dialog, not a widget). Duration in the dialog fixed (3 months).
- **I6** Fixed. Registration #7 shows its own address (Lange Leemstraat 10, 2018 Antwerp), captured with
  `capture_v5_address.py 7`. Values cut in the narrow inline panel are the real widget at that width (kept).
- **I7** Fixed. Manual mode: Proposé hides Send draft / Confirm (bug fix, needs the developer's OK, rule C0); Aujourd'hui
  keeps them. The Informations page says the same. `fix_I7_manual_prop.png`.
- **I8** Fixed. Pin "Statut Rejected" (code change) and the next step in the badge description and the pin.
- **I9** Fixed. The MyRent refusal text starts with "[Example text]" in badge, card, dialog and chatter.
- **I10** Fixed. Scroll is read from the element that scrolls (`.o_form_sheet_bg` or `.o_content`): 700 kept after switch.
- **I11** Fixed. Card and dialog show the same status (REJECTED) and reason; "Add contract" removed in Proposé.
- **I12** Fixed. List columns are refitted to the sheet: all 5 columns incl. "Tenant type" visible (ends at 870 < 887).

### Minor
1. Partly fixed. The badges pin moved to the second badge, the side tab moved below the pager. The pins and vsys chips
   still sit just above the badges/stage bar (needed to point at them).
2. Not fixed. Pin 3 can be below the fold on the P1 landing; it is drawn when the user scrolls.
3. Fixed. "Documents sent", rows of documents not sent removed.
4. Not fixed. The captured counter dialog has no property; filling it would be invented data.
5. Fixed. The meter dropdown opens with no typed text.
6. Not fixed. No real 19.1 screenshot of the "required" underline to copy; the badge click now marks the field invalid.
7. Fixed. Refusé Today has its own label (Sent capture used to illustrate a refusal).
8. Partly fixed. Timeline is consistent (Finalize later than the real refusal). Derived lines are marked "exemples" in
   the chatter pin and "dérivé" in the shell bar, not inside the frame.
9. Fixed. `sigSet` removed; the signature date is derived per state.
10. Fixed. The screen is kept on reload (localStorage, key `yr_proto_myrent-irisbox_v5_screen`).
11. Fixed. No "ouvrir l'écran" link on "Mise en service".
12. Fixed. P1–P5 wording in guide and panel.
13. Fixed. Singular/plural, V-29 answer, "données de démo" sentence.
14. Fixed. "Où le voir" are links to the screen.
15. Not fixed. The `View` button is the real 19.1 style; changing it is outside the V5 decisions.
16. Fixed. One toast at a time.
17. Fixed. Lease registration rows open the record; other unhandled buttons, tabs and smart buttons show a toast.
18. Fixed. Pins whose target is above the form content are hidden.
19. Fixed by B3. Finalize in Proposé succeeds only when YouRent has the identifier; the "not located" state explains why
    it cannot work; Today shows the real error.

Counts: Blocking 3/3 fixed; Important 12/12 fixed; Minor 13 fixed, 2 partly, 4 not fixed (2, 4, 6, 15).

### New deviations (fix pass)
- "Signed on" row in Lease dates (unchanged, now pinned). The Finalize error for "not located" is an "Invalid
  Operation" dialog built from the captured Lease dates dialog frame (title, text, one Close button).
- "Délai proche" is derived from #3 (signature Oct 20, 2026, meter empty). Lease 19 is relabelled "Business".
- `t_finalize_error.jpg` (V4): the two 40-character document references are masked with TEST-DOC-REF-PLACEHOLDER.

### Privacy (fix pass)
- 40-character IRISbox document references replaced by `TEST-DOC-REF-PLACEHOLDER` (DOM and image). No `localhost` or
  `:8400` left in the bundle (image keys are relative paths). Scan: 0 40-hex strings, no SSIN, no requester identity,
  no token/key/certificate. Only test references 2026120800004045086 and LR-261208-230053.
- Demo personal data that stays (demo database, fictitious): person and company names (tenants, landlords, Mitchell
  Admin, Immo Paris/Liège/Antwerpen…), demo phone numbers incl. one French `tel:+33…` link, demo e-mails
  (.test / example.com / yourent.immo), one tenant birth place and date, landlord birth dates, demo addresses.

### Checks after the fix pass
- `selfcheck.py`: 68 screenshots, 0 external requests, 0 console errors (`check/` replaced).
- `check_fixes.py`: all facts as above, 0 errors, 0 external requests.
- `check_validation.py` (file://): 5/5 answered, JSON downloaded with the 5 decisions, name and answers kept after
  reload, checkLinks / checkBadges OK.
- The 19.1 server was restarted for read-only captures (`capture_v5_fix.py`, `capture_v5_address.py 7`, `extract.py`):
  0 blocked RPCs, nothing saved. After: port 8400 not listening; registrations #3–#7 `write_date` unchanged
  (last 2026-12-09 09:20:51); 0 active crons; `git status` of `Realty_V14-irisbox-191` clean; no commit, no push.

## Révision 2 (2026-12-10)

Input: the product owner's review of the first V5 (`validation_myrent-irisbox_v5_akram-g_2026-12-10.json`, general
comment = main brief). Built in `prototype_v5_r2/` (copy of `prototype_v5/`, which is left untouched as the backup).
Bundle `prototype_myrent_irisbox_v5.html`, still "Prototype V5": **2.75 MB**.

### What changed
- **Only what changes compared with 19.1.** 15 points V-01…V-15, numbered in the order of the screens, each with a
  type ("Bug" / "Amélioration", plus "En attente d'un tiers" on V-10), a title, "Aujourd'hui" and "Proposé" in one or
  two sentences, Oui / Non / comment. Full list, sources and removals: `POINTS.md`.
- **One label system.** The marker on the screen is the V-id of its point (gold chip, state colour once decided). It is
  placed beside its target: right of the target's text, above or left of it, at the first spot with no text and no
  control under it, never on another marker. A click opens the point's card in the panel. Red numbered pins, the pin
  notes and the P1–P5 labels are gone (shell, screens, guide, export).
- **Navigation = the list of points** (bar "Points"). A point opens its screen in Proposé mode with its marker; the bar
  shows the point (type, title, Oui / Non, the screens of the point, the Aujourd'hui / Proposé switch and the one-line
  text of the current mode). Points without a screen (V-12…V-15) open a page with their card.
- **Chatter = its own point (V-04)**, marked on the chatter in Proposé; in Aujourd'hui the form has no chatter.
- **Bugs presented as bugs**: V-05 withholding tax (field shown, value never sent), V-07 refusal status, V-09 meter
  creation, V-10 address identifier, V-11 manual mode, and three grouped points with plain defect → fix lists:
  V-12 addresses and persons, V-13 files and settings, V-14 exchanges with MyRent and IRISbox.
- **V-15 auto-install** in one sentence, as the owner wrote it.
- Validation: same system (name, Oui / Non / comment, progress n / 15, export JSON `version: "v5"` with the V ids and
  a `type` field, reload keeps answers, synthesis import). New storage keys (`yr-validation:myrent-irisbox:v5-r2`,
  screen key `yr_proto_myrent-irisbox_v5r2_screen`). Guide rewritten in a few lines.

### Removed
Old P1 (one form instead of five steps; only the badges part stays as V-02), P2 (Brussels by region, no code change),
P5 (progress bars, same bar as 19.1); the pages "Décisions du PM appliquées" and "Informations" (their content became
V-05, V-11, V-12, V-13, V-14 or was removed); "Ce qui ne change pas", "Pourquoi", "Si refusé"; cases and states with
no change (lease: Brussels new, Brussels with registrations, Belgium outside Brussels; MyRent: draft ready,
registered; IRISbox: draft ready, sent, registered); the pins "Boutons selon le bien", "Bruxelles : région du bien",
"Liste inchangée", "barres de progression"; every mention of V4, of earlier V-numbers, of the PM's earlier answers.
Clicks that led to a removed state (send, successful Finalize, rows of the lease list) now show a short message.
`tools/check_fixes.py` (first-V5 review checks) is removed from this folder.

### Checks (file://, headless Chrome 1440 px)
- `tools/selfcheck.py`: 42 screenshots in `check/` (22 point × screen views in Proposé and Aujourd'hui, 4 point pages,
  guide, decisions). Every screen view shows its point's marker; no marker on its target's content, on any text or
  control, or on another marker; 0 numbered pins; 0 external requests; 0 console errors.
- `tools/check_validation.py`: name typed, Oui from the point bar, "Signed on" marker (V-08) in the Lease dates dialog,
  15 answers on the decisions page + one comment, JSON downloaded (`version: "v5"`, ids V-01…V-15, no P id,
  decisions and comment exact), after reload name and 15 answers kept ("15 / 15 décidés"), synthesis import OK,
  `checkLinks` (every point reaches its screen with a visible marker, or its page) and `checkBadges` (every marker
  opens its card): 0 failures, 0 page errors, 0 external requests.
- Extra shots: `check/marker_click_panel_V-07.png` (marker → card), `check/V-10_finalize_message.png`.
- Bundle grep (outside data URIs): 0 "P1"…"P5", 0 "V4", 0 "ne change pas" / "inchangé" / "unchanged", 0 "Décisions du
  PM" / "cinq étapes", 0 old V-16…V-49 ids, 0 pin markup, 0 localhost, 0 40-hex strings.
- No server was started for this revision (no new capture). No git change.

### Not done / limits
- The derived states and their example chatter lines are unchanged from the first V5 (MyRent refusal text is still an
  example, marked "[Example text]").
- V-12 to V-14 have no screen by design. The marker placement is automatic; at other window widths a marker can move
  to another side of its target.

## Révision 2 — corrections (2026-12-10)

Input: the owner's second review (`validation_myrent-irisbox_v5_akram-guessas_2026-12-10.json`). In place in
`prototype_v5_r2/`; `prototype_v5/` untouched. V-05…V-11 and V-15 unchanged; V-12, V-13, V-14 not touched (decision
pending). Bundle: **2.72 MB**.

- **V-01**: non-residential only. Title "Bail non résidentiel : pas de bouton d'enregistrement"; Proposé = no button +
  "YouRent does not register non-residential leases." The "property outside Belgium" case is removed (screen, switch
  entry, sentence, derivation `leaseHintAbroad`, the lease 7 snapshot in `dom.js` and in `capture/extract.py`). The rule
  "outside Belgium → whole Lease registration section hidden" is kept only in V-01's technical references and POINTS.md.
- **V-04**: Proposé = "Aujourd'hui, le formulaire d'enregistrement n'a pas de chatter. Il serait utile d'ajouter le
  chatter à ce formulaire." Aujourd'hui = "On ne voit pas l'historique d'un enregistrement (envois, refus)."
- **V-02 / V-03**: the alert model was checked in the 19.1 code (read-only `git show origin/19.1:…`; answer a–d with
  file and line in POINTS.md, section "Modèle d'alertes", and in the points' technical references). The Proposé badges
  now only show what the existing model can produce: one badge per rule (the per-tenant badges became one "Tenant
  information incomplete" badge with the names in the hover card; its click opens the first tenant's dialog); clicks
  only through a rule action opening a dialog (tenants, Lease dates, refused document); the badges whose click moved to
  a field and marked it red (landlord, lease contract, property address, meter, deadline) are static, their hover card
  says where to fix. V-02 and V-03 say in one sentence that they reuse the existing alerts (no new alert system). V-08:
  "Electricity meter missing" now says where to fill the meter.
- Checks (file://, 1440 px): `selfcheck.py` 40 screenshots, 21 point × screen views, every own marker visible, no marker
  on content or on another marker, 0 external requests, 0 console errors; extra shots `check/V-02_more_list.png`,
  `V-02_tenants_hover.png`, `V-02_tenants_click_dialog.png`. `check_validation.py`: 15 answers + comment, JSON
  `version "v5"` V-01…V-15, reload keeps all, synthesis import OK, every point reachable, every marker opens its card,
  0 errors. Text search of the bundle: 0 "registers only leases of properties in Belgium", 0 Paris / lease 7 leftovers
  (only "hors de Belgique" in V-01's technical reference), 0 per-tenant badge texts, 0 P1–P5, 0 V4.
- `git fetch origin 19.1` was run in `Realty_V14` before the read-only `git show` (remote-tracking refs only, no
  checkout, working tree unchanged).

### Révision 2 — corrections, suite (décision du PO sur V-12 et V-14, 2026-12-10)

- V-12 réécrit : titre « Données fausses envoyées à MyRent et IRISbox » ; Aujourd'hui = l'autorité reçoit une adresse
  fausse ou une mauvaise personne, sans que l'utilisateur le voie dans YouRent ; un exemple concret par ligne, tous
  appuyés par le journal (E-32, E-33/E-22, E-23, E-29, E-34, E-26). Exemples du PO ajustés : « une valeur d'un autre
  champ dans la rue » ne couvre que E-23 → la ligne cite les deux écritures réelles (E-23 numéro national du locataire
  dans la rue, sans valeur ; E-29 boîte du bailleur dans « Street 2 », adresse parfois effacée) ; ligne rouge / alerte :
  seul le sens « encore rouge alors que l'alerte a disparu » est prouvé (E-26), le sens inverse n'est pas montré.
- Ancien V-14 « Échanges avec MyRent et IRISbox » retiré (point, page, barre, export, guide). Ses quatre défauts sont
  dans `../11_dev_only_fixes.md` (anglais, développeurs : défaut, preuve, correction ; secrets nommés par fichier seulement).
- Ancien V-15 devient V-14 ; 14 points ; nouvelle clé localStorage `yr-validation:myrent-irisbox:v5-r2b`.
- POINTS.md (ligne V-12, ligne V-14 retirée, liste des retraits) et README (14 points, n / 14) mis à jour.
- Contrôles : bundle 2,72 Mo ; selfcheck 39 captures, 20 vues, 0 problème, 0 requête externe, 0 erreur ;
  validation : export JSON OK (14 réponses), « 14 / 14 décidés » après rechargement, import de synthèse OK,
  checkLinks / checkBadges 0 échec, 0 erreur de page. Recherche texte du bundle : « Échanges avec MyRent » 0, « V-15 » 0.
  Python avec Playwright : ~/.cache/yrv-venv/bin/python. Realty_V14 : `git status` propre.
