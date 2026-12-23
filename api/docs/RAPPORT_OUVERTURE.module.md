# Module « Rapport de visite — Demande d'ouverture client »

## 1. Présentation

Module mobile de création, modification, suppression et consultation de
rapports de visite terrain destinés à l'ouverture d'un compte client. Le
formulaire est découpé en **7 étapes** navigables dans les deux sens :

1. Visite et client
2. Local, dépôt et moyens
3. Activité et clientèle
4. Gérant et gestion
5. Fournisseurs actuels
6. Besoin et potentiel
7. Conditions de paiement

Le contrat HTTP complet est décrit dans `RAPPORT_OUVERTURE.openapi.yaml`
(endpoint `/api/commercial/rapport_visite.php`).

## 2. Permissions

- Clé de module : `rapport ouverture client`.
- Actions : `CREATE`, `UPDATE`, `LIST`, `DELETE`.
- Un utilisateur non-admin ne voit et ne manipule que ses propres rapports.
- `role === "admin"` : voit tous les rapports et peut les supprimer
  (uniquement les brouillons). Un admin ne modifie ni n'envoie le rapport d'un
  autre utilisateur.

## 3. Statuts

| Statut | Valeur | Règles |
| --- | --- | --- |
| Brouillon | `Brouillon` | Modifiable et supprimable par le créateur (suppression aussi par admin). |
| Envoyé | `Envoye` | Verrouillé définitivement : plus de modification, suppression ni renvoi. `dateEnvoi` renseignée. |

## 4. Validation

- La **raison sociale** est le seul champ obligatoire pour l'action `envoyer`.
- L'enregistrement en brouillon reste possible avec des champs incomplets.
- Les lignes fournisseurs et machines sont dynamiques et enregistrées dans
  `mapp_rapport_visite_ligne` (`type` = `fournisseur` | `machine`, `rang`,
  `c1..c5`). Elles sont remplacées intégralement à chaque mise à jour.

## 5. Endpoints

| Méthode | Paramètres | Rôle |
| --- | --- | --- |
| GET | `page`, `perPage`, `search`, `statut`, `dateFrom`, `dateTo` | Liste paginée (filtrée sur le créateur sauf admin). |
| GET | `id` | Détail d'un rapport avec ses `lignes`. |
| POST | body du rapport + `lignes` | Créer un brouillon. |
| PUT | `id` + body | Modifier un brouillon (créateur + permission `UPDATE`). |
| DELETE | `id` | Supprimer un brouillon (créateur ou admin). |
| POST | `action=envoyer&id=` | Envoyer et verrouiller un brouillon (créateur uniquement). |

## 6. Réponse et erreurs

Enveloppe commune `{ status, data, pagination? }`.

Erreurs métier en HTTP 200 : `{ status: false, code, message }` avec les codes
`RAPPORT_INTROUVABLE`, `RAPPORT_ENVOYE`, `RAISON_SOCIALE_REQUISE`,
`ACCES_REFUSE`, `PERMISSION_REFUSEE`. Jeton invalide : HTTP 401.
