# Prototype V5 — révision 2 : liste des points

Source : relecture du product owner (`validation_myrent-irisbox_v5_akram-g_2026-12-10.json`, commentaire général).
Règle : le prototype montre seulement ce qui change par rapport à YouRent 19.1. Chaque changement est un point V-xx.
Le repère sur l'écran porte le V-xx de son point. Numérotation nouvelle, dans l'ordre des écrans.

## Les 14 points

| Id | Type | Titre | Aujourd'hui (19.1) | Proposé | Écran(s) | Vient de |
|---|---|---|---|---|---|---|
| V-01 | Amélioration | Bail non résidentiel : pas de bouton d'enregistrement | Le bouton « MyRent registration » s'affiche aussi sur un bail non résidentiel. | Pas de bouton ; la phrase « YouRent does not register non-residential leases. » | Bail · onglet Onboarding : non résidentiel (bail 19) | pin lease_hint_nonres ; ancien V-04 (PM). Règle hors prototype (non montrée au PM) : bien hors de Belgique → toute la section « Lease registration » est cachée |
| V-02 | Amélioration | Un badge par problème bloquant, avec clic pour corriger | Un seul badge « The lease cannot be registered yet », répété, sans dire ce qui manque. | Un badge par type de problème (urgent d'abord, le reste dans « +n more ») ; le survol dit quoi corriger et où ; le clic ouvre la fenêtre existante quand il y en a une (locataires, dates du bail, document refusé). Réutilise les alertes existantes, comme sur le bail. | MyRent brouillon bloqué ; IRISbox brouillon bloqué | pins badges / more ; ancien P1 (partie badges) ; anciens V-06, V-07, V-33. Voir « Modèle d'alertes » ci-dessous |
| V-03 | Amélioration | Date limite d'enregistrement et alertes de délai | Aucune date limite ni alerte de retard. | Champ « Registration deadline » (signature + 2 mois, jour ouvrable suivant) et un badge : délai proche, dépassé, envoyé en retard. Jamais bloquant. Réutilise les alertes existantes, comme sur le bail. | MyRent bloqué (dépassé) ; IRISbox délai proche ; MyRent envoyé (envoyé en retard) | pins deadline / deadline_alert ; anciens V-13, V-22. Voir « Modèle d'alertes » ci-dessous |
| V-04 | Amélioration | Historique des messages (chatter) sur l'enregistrement | On ne voit pas l'historique d'un enregistrement (envois, refus). | Aujourd'hui, le formulaire d'enregistrement n'a pas de chatter. Il serait utile d'ajouter le chatter à ce formulaire. | MyRent envoyé ; IRISbox refusé (et chaque écran en mode Proposé) | pins chatter / chatter_new ; commentaire du PO sur P1 |
| V-05 | Bug | MyRent : la retenue à la source n'est jamais envoyée | Le champ « Withholding tax » est sur le formulaire, mais MyRent reçoit toujours « non ». | Bug à corriger : la valeur du champ est toujours envoyée. Libellé français corrigé. | MyRent brouillon bloqué, onglet Registration Data | page Informations V-29 ; commentaire du PO |
| V-06 | Amélioration | MyRent : documents en lecture seule une fois envoyés | Après l'envoi, on peut encore changer le bail et l'état des lieux sur la fiche. | Section « Documents sent » en lecture seule, comme IRISbox. | MyRent envoyé, onglet Registration Data | pin docs_ro ; ancien V-11 |
| V-07 | Bug | Refus : statut « Rejected » et texte de l'autorité | IRISbox : un refus de « Finalize » laisse la fiche « Sent » ; le message brut ne s'affiche qu'une fois. MyRent : le refus n'est que sur la carte. | Statut « Rejected », texte de l'autorité sur la carte et dans un badge rouge, avec l'étape suivante. | IRISbox refusé ; MyRent refusé | pins status_rejected / refused_badge / refused_card / mr_example ; ancien V-10 |
| V-08 | Amélioration | IRISbox : alertes « date de signature » et « compteur électrique » sur la fiche | Aucune alerte ne dit qu'il manque la date de signature ou le compteur. | Deux badges sur la fiche seulement. « Signature date missing » ouvre « Lease dates », qui reçoit un champ « Signed on ». | IRISbox brouillon bloqué (+ fenêtre Lease dates) | pins signature / signed_on / meter ; ancien V-15 |
| V-09 | Bug | IRISbox : créer le compteur électrique depuis le formulaire | Le champ compteur est obligatoire mais sans « Create » : il faut quitter le formulaire et le brouillon est perdu. | « Create and edit… » standard dans le champ. | IRISbox brouillon bloqué, onglet Property details | pin meter ; ancien V-09 |
| V-10 | Bug · En attente d'un tiers | IRISbox : identifiant de l'adresse du bâtiment pour « Finalize » | « Finalize » est refusé (« The bestAddressId of the building address is missing ») : le module n'envoie jamais cet identifiant. | YouRent obtient l'identifiant dans le registre bruxellois des adresses et l'envoie ; tant qu'il manque, un badge le dit et « Finalize » explique pourquoi. À confirmer avec le fournisseur IRISbox. | IRISbox adresse non localisée | ancien P3 ; pins locate / finalize_msg |
| V-11 | Bug | Mode manuel : le bouton d'envoi reste et envoie | En mode « Manual », « Confirm » / « Send draft » restent et envoient quand même. | En mode manuel, pas de bouton d'envoi. | IRISbox mode manuel ; MyRent mode manuel | pin manual_nosend ; Informations V-32 |
| V-12 | Bug | Données fausses envoyées à MyRent et IRISbox | MyRent ou IRISbox reçoit une adresse fausse ou une mauvaise personne, et l'utilisateur ne peut pas le voir dans YouRent. Liste avec un exemple par ligne : « Chaussée de Saint-Job 10A boîte 3 » → « Chaussée de Saint », « 10 », sans boîte (MyRent) ; rue « Rue des Glycines 22 boîte 3 », numéro « N/A » (IRISbox, adresse sur une ligne) ; numéro national du locataire mis dans la rue par le formulaire d'inscription, et boîte du bailleur mise dans « Street 2 » avec l'adresse parfois effacée ; mère caution déclarée locataire ; ligne du locataire encore rouge alors que l'alerte a disparu. | Chaque défaut corrigé (liste). | aucun | E-32, E-33/E-22, E-23, E-29, E-34, E-26 ; Informations V-27, V-28, V-40 ; PM V-18, V-08 |
| V-13 | Bug | Fichiers et réglages | Liste : PDF du bail public avant l'envoi, fichiers du bail modifiés et MyRent forcé en premier, type IRISbox qui change tous les biens du même type, lien « here » du demandeur avant sauvegarde. | Chaque défaut corrigé (liste). | aucun | Informations V-30, V-31, V-35, V-34 |
| V-14 | Amélioration | Installation automatique chez les clients belges | MyRent et IRISbox s'installent à la main. | Les deux modules passent en auto_install et un script les installe chez tous nos clients belges. | aucun | ancien P4 (raccourci comme demandé) |

## Ce qui est retiré

- Ancien P1 « un seul formulaire au lieu de cinq étapes » (le formulaire 19.1 est déjà un seul formulaire) ; seule la partie « badges » reste (V-02).
- Ancien P2 « Bruxelles reconnu par la région du bien » (aucun changement de code).
- Ancien P5 « barres de progression » (même barre d'état qu'en 19.1) et le pin « statusbar ».
- Page « Décisions du PM appliquées » et toutes les mentions de la V4, des anciens numéros V-xx, de « le PM a dit », des cinq étapes.
- Page « Informations » : son contenu devient V-05, V-11, V-12, V-13 ; le reste (explication de « public », réponse V-35) est retiré.
- Section « Ce qui ne change pas » de la page des décisions, sections « Pourquoi » et « Si refusé » des cartes.
- Ancien V-14 « Échanges avec MyRent et IRISbox » (décision du PO, 2026-12-10) : point, page, navigation et export retirés ; ses quatre défauts (délai d'attente et journal des appels, référence IRISbox selon la langue, échec partiel et ancienne version à « Finalize », clés et jetons dans le code) sont dans `../11_dev_only_fixes.md`, pour les développeurs. L'ancien V-15 devient V-14.
- Numéros rouges des pins et étiquettes P1–P5 : remplacés par les repères V-xx.
- Cas « bien hors de Belgique » (V-01, correction du PO) : écran, entrée du sélecteur et phrase « YouRent registers only leases of properties in Belgium. » retirés ; la règle (section cachée) reste dans les références de V-01.
- Badges impossibles avec le modèle d'alertes existant : un badge par locataire → un badge « Tenant information incomplete » avec les noms au survol ; clics qui allaient au champ et le marquaient en rouge (bailleur, document du bail, adresse du bien, compteur, date limite) → badges sans clic, le survol dit où corriger.
- Cas et états sans changement : bail Bruxelles nouveau, bail Bruxelles avec enregistrements (« liste inchangée »), bail en Belgique hors Bruxelles ; MyRent « brouillon prêt » et « enregistré » ; IRISbox « brouillon prêt », « envoyé » et « enregistré ».
- Pins sans changement : « Boutons selon le bien », « Bruxelles : région du bien », « Liste inchangée ».
- Les clics qui menaient vers un état retiré (envoi, « Finalize » réussi, ligne de la liste du bail) affichent un message.

## Modèle d'alertes (V-02, V-03) — vérifié dans le code 19.1 (lecture seule, `git show origin/19.1:…`)

a. **Un badge par règle et par fiche.** `realty_alert/models/realty_alert_mixin.py` l. 24-32 : une entrée par règle
   applicable ; `todo_badges.xml` : `t-key="item.rule_id"`. Pas de badge par locataire sans étendre `realty_alert`.
   Le titre et la description sont dynamiques : modèles QWeb rendus avec `object` (`realty_alert_rule.py` l. 23-35,
   190-202 ; exemple « Late payments », `realty_tenancy/data/realty_alert_rule_data.xml` l. 24). Donc un badge
   « Tenant information incomplete » avec les noms dans la description est possible.
b. **Clic.** Le badge est un bouton seulement si la règle a `action_id` (`button_label` vaut « Open » par défaut,
   mixin l. 29 ; sinon badge statique, `todo_badges.xml`). Le clic sauve la fiche, appelle `action_alert`
   (`alert_list.js` l. 43-56 ; mixin l. 70-75) qui renvoie l'action de la règle (`realty_alert_rule.py` l. 273-285,
   act_window ou action serveur, avec `active_id`). Une action serveur `action = record.methode()` (comme
   `realty_tenancy_action_server_open_invoices`, l. 10-15 des données du bail) peut ouvrir : la fenêtre d'un locataire
   (le premier incomplet), « Lease dates » (`realty.tenancy.action_open_dates_wizard`, `realty_tenancy.py` l. 523), le
   document refusé. Impossible sans étendre `realty_alert` : aller à un champ du formulaire ouvert et le marquer en
   rouge, choisir un locataire depuis le badge, des alertes sur une fiche non sauvegardée (mixin l. 21-23).
c. **Seuils de délai.** Le niveau est fixe par règle (mixin l. 28) ; `warning_from` / `danger_from` comptent des
   fiches pour les tuiles (`realty_alert_rule.py` l. 63-66, 177-184), pas des dates ; le domaine est un littéral
   (`ast.literal_eval`, l. 168), sans « aujourd'hui ». Il faut donc un champ calculé cherchable dans MyRent (date limite
   + état du délai) et une règle par état (proche, dépassé, envoyé en retard). Possible avec des domaines seuls sur ce
   champ ; le titre peut montrer la date ou les jours restants.
d. **Où sont les changements.** Dans MyRent/IRISbox seulement : des règles (données) par type de problème, qui
   remplacent la règle actuelle « The lease cannot be registered yet »
   (`realty_tenancy_myrent/data/realty_alert_rule_data.xml` l. 4-14) ; des champs calculés cherchables qui découpent
   `_get_myrent_blocking_issues` (modèle : `myrent_blocking_issues` + `_search_myrent_blocking_issues`,
   `realty_tenancy_myrent.py` l. 539, 607-616) ; des actions serveur et méthodes pour les clics. Aucun changement dans
   `realty_alert`. Le champ « Signed on » dans « Lease dates » (V-08) touche la fenêtre de `realty_tenancy`, pas
   `realty_alert`.
