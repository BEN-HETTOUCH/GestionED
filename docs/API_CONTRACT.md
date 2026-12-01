# Contrat d'Interface API Frontend / Backend (GED)

Ce document détaille l'ensemble des spécifications d'échange HTTP JSON attendues par le frontend React.
Le backend Laravel doit implémenter ces formats exacts de requêtes, réponses et codes de statut.

---

## 1. Principes Généraux & En-têtes

- **Format d'échange** : `application/json` (ou `multipart/form-data` pour l'envoi de fichiers).
- **Authentification** : Bearer token dans l'en-tête `Authorization: Bearer <token>`.
- **Codes de statut HTTP** :
  - `200 OK` : Requête traitée avec succès.
  - `201 Created` : Ressource créée avec succès.
  - `400 Bad Request` : Paramètres invalides ou action impossible.
  - `401 Unauthorized` : Token absent, invalide ou session expirée.
  - `403 Forbidden` : Action non autorisée pour le rôle de l'utilisateur (ou violation d'étanchéité départementale).
  - `404 Not Found` : Ressource introuvable.
  - `422 Unprocessable Entity` : Erreur de validation de formulaire.
  - `500 Internal Server Error` : Erreur serveur non gérée.

### Format de réponse unifié

#### Succès (200, 201)
```json
{
  "data": { ... },
  "message": "Opération effectuée avec succès."
}
```

#### Erreur de validation (422)
```json
{
  "message": "Les données fournies sont invalides.",
  "errors": {
    "email": [
      "L'adresse email est déjà utilisée."
    ],
    "password": [
      "Le mot de passe doit comporter au moins 8 caractères."
    ]
  }
}
```

#### Erreur générale (400, 401, 403, 404)
```json
{
  "message": "Vous n'avez pas l'autorisation d'accéder aux documents d'un autre département.",
  "errors": null
}
```

---

## 2. Authentification & Profil

### `POST /api/v1/login`
Authentification par email et mot de passe.

#### Requête
```json
{
  "email": "admin.rh@ged.fr",
  "password": "password"
}
```

#### Réponse (200 OK)
```json
{
  "data": {
    "token": "1|q6jH1F2s8A9Z...",
    "user": {
      "id": 2,
      "name": "Isabelle Moreau",
      "email": "admin.rh@ged.fr",
      "role": "admin_dept",
      "department_id": 1,
      "department_name": "Ressources Humaines",
      "active": true
    }
  },
  "message": "Connexion réussie."
}
```

---

### `POST /api/v1/logout`
Révocation du token d'authentification actuel.

#### Réponse (200 OK)
```json
{
  "data": { "success": true },
  "message": "Déconnexion réussie."
}
```

---

### `GET /api/v1/me`
Retourne le profil de l'utilisateur connecté.

#### Réponse (200 OK)
```json
{
  "data": {
    "id": 2,
    "name": "Isabelle Moreau",
    "email": "admin.rh@ged.fr",
    "role": "admin_dept",
    "department_id": 1,
    "department_name": "Ressources Humaines",
    "active": true,
    "created_at": "2026-01-15T09:00:00Z"
  }
}
```

---

### `PUT /api/v1/profile`
Mise à jour des informations personnelles.

#### Requête
```json
{
  "name": "Isabelle Moreau-Dupont",
  "email": "isabelle.moreau@ged.fr"
}
```

---

### `PUT /api/v1/profile/password`
Modification du mot de passe.

#### Requête
```json
{
  "current_password": "password",
  "new_password": "NewSecretPassword123!"
}
```

---

### `GET /api/v1/profile/sessions`
Liste des sessions actives.

#### Réponse (200 OK)
```json
{
  "data": [
    {
      "id": 1,
      "device": "MacBook Pro • Chrome 122",
      "ip_address": "192.168.1.45",
      "location": "Paris, France",
      "last_activity": "2026-11-29T11:45:00Z",
      "is_current": true
    },
    {
      "id": 2,
      "device": "iPhone 15 • Safari Mobile",
      "ip_address": "82.124.50.12",
      "location": "Lyon, France",
      "last_activity": "2026-11-28T18:20:00Z",
      "is_current": false
    }
  ]
}
```

---

## 3. Documents & Versions

### `GET /api/v1/documents`
Liste paginée des documents visibles par l'utilisateur connecté.
*Règles d'isolation : les employés ne voient que leurs documents et ceux dont ils ont un accès temporaire valide. Les `admin_dept` ne voient que les documents de leur département.*

#### Paramètres Query
`page=1&per_page=12&search=contrat&status=validated&department_id=1`

#### Réponse (200 OK)
```json
{
  "data": {
    "items": [
      {
        "id": 101,
        "title": "Contrat Cadre Prestation",
        "reference": "CTR-2026-004",
        "type": "pdf",
        "size": "2.4 Mo",
        "status": "validated",
        "confidentiality": "Confidentiel",
        "folder_id": 1,
        "folder_name": "Contrats 2026",
        "department_id": 1,
        "department_name": "Ressources Humaines",
        "owner_id": 4,
        "owner_name": "Pierre Martin",
        "created_at": "2026-02-10T14:30:00Z",
        "updated_at": "2026-02-12T10:15:00Z",
        "latest_version": {
          "id": 201,
          "version_number": 1,
          "status": "official",
          "created_at": "2026-02-10T14:30:00Z"
        }
      }
    ],
    "total": 45,
    "page": 1,
    "per_page": 12,
    "total_pages": 4
  }
}
```

---

### `POST /api/v1/documents` (Upload)
Téléversement d'un nouveau document (statut initial : `pending` pour validation).

#### Requête (`multipart/form-data`)
- `file`: fichier binaire (PDF, Word, Excel, image...)
- `title`: "Accord de Confidentialité"
- `reference`: "NDA-2026-09"
- `folder_id`: 2
- `confidentiality`: "Interne" *(Public | Interne | Confidentiel | Secret)*
- `description`: "Accord signé avec le sous-traitant."
- `tags`: "contrat,juridique,nda"

#### Réponse (201 Created)
```json
{
  "data": {
    "id": 102,
    "title": "Accord de Confidentialité",
    "status": "pending",
    "created_at": "2026-11-29T12:00:00Z"
  },
  "message": "Document téléversé avec succès. En attente de validation administrative."
}
```

---

### `POST /api/v1/documents/:id/versions`
Soumission d'une nouvelle version d'un document existant.
*Règle métier : La nouvelle version est créée au statut `pending`. La version officielle actuelle reste `official` jusqu'à acceptation de la révision.*

#### Requête (`multipart/form-data`)
- `file`: fichier binaire
- `version_notes`: "Prise en compte des remarques juridiques de l'article 4."

#### Réponse (201 Created)
```json
{
  "data": {
    "id": 205,
    "document_id": 101,
    "version_number": 2,
    "status": "pending",
    "notes": "Prise en compte des remarques juridiques de l'article 4.",
    "checksum": "a8f5c381d89b3...",
    "created_at": "2026-11-29T12:15:00Z"
  },
  "message": "Nouvelle version soumise. En attente d'approbation."
}
```

---

## 4. Validations & Workflow (Kanban)

### `GET /api/v1/validations/pending`
Récupère les documents et révisions en attente de validation pour le validateur connecté (`admin_dept` ou `super_admin`).

#### Réponse (200 OK)
```json
{
  "data": [
    {
      "id": 102,
      "type": "document",
      "title": "Accord de Confidentialité",
      "version_number": 1,
      "owner_name": "Pierre Martin",
      "department_name": "Ressources Humaines",
      "submitted_at": "2026-11-29T12:00:00Z",
      "status": "pending"
    },
    {
      "id": 205,
      "type": "version",
      "title": "Contrat Cadre Prestation",
      "version_number": 2,
      "owner_name": "Pierre Martin",
      "notes": "Révision article 4",
      "status": "pending"
    }
  ]
}
```

---

### `POST /api/v1/validations/:id/approve`
Approbation d'un document ou d'une version.

#### Requête
```json
{
  "type": "version"
}
```

#### Réponse (200 OK)
```json
{
  "data": { "id": 205, "status": "official" },
  "message": "Version approuvée et publiée avec succès."
}
```

---

### `POST /api/v1/validations/:id/reject`
Rejet avec motif obligatoire.

#### Requête
```json
{
  "reason": "La clause de juridiction n'est pas conforme aux exigences du groupe.",
  "type": "version"
}
```

#### Réponse (200 OK)
```json
{
  "data": { "id": 205, "status": "rejected" },
  "message": "Élément rejeté avec motif transmis à l'auteur."
}
```

---

## 5. Accès Temporaires

### `GET /api/v1/access-grants`
Liste des autorisations temporaires actives.

#### Réponse (200 OK)
```json
{
  "data": [
    {
      "id": 12,
      "user_id": 4,
      "user_name": "Pierre Martin",
      "document_id": 101,
      "document_title": "Contrat Cadre Prestation",
      "permission": "edit",
      "granted_by_name": "Isabelle Moreau",
      "expires_at": "2026-12-05T18:00:00Z",
      "created_at": "2026-11-28T10:00:00Z"
    }
  ]
}
```

---

### `POST /api/v1/access-grants`
Attribution d'un nouvel accès temporaire.

#### Requête
```json
{
  "user_id": 4,
  "document_id": 101,
  "permission": "edit",
  "expires_at": "2026-12-06T23:59:59Z",
  "reason": "Rédaction de l'avenant 2"
}
```

---

### `PUT /api/v1/access-grants/:id/extend`
Prolongation de la durée de validité.

#### Requête
```json
{
  "days": 7
}
```

---

### `DELETE /api/v1/access-grants/:id`
Révocation immédiate d'un accès.

#### Réponse (200 OK)
```json
{
  "data": { "success": true },
  "message": "Accès révoqué immédiatement."
}
```

---

## 6. Demandes Inter-Département

### `POST /api/v1/cross-dept-requests`
Création d'une demande par un utilisateur rattaché à un département. Une demande `department` ne révèle aucun document avant son approbation; une approbation accorde un accès temporaire au département cible.

#### Requête
```json
{
  "scope": "department",
  "target_department_id": 2,
  "permission": "view",
  "duration_days": 14,
  "reason": "Consultation nécessaire pour un rapport commun."
}
```

Pour une demande ciblant un document connu, omettre `scope` et fournir `document_id`; le document doit appartenir au département cible.

---

### `POST /api/v1/cross-dept-requests/:id/approve`
Arbitrage favorable par le `super_admin`.

#### Requête
```json
{
  "comment": "Accès accordé pour la période d'audit."
}
```

---

### `POST /api/v1/cross-dept-requests/:id/reject`
Refus par le `super_admin` avec motif.

#### Requête
```json
{
  "comment": "Demande non justifiée au vu des accords de confidentialité."
}
```

---

## 7. Journal d'Audit (`GET /api/v1/audit-logs`)

#### Réponse (200 OK)
```json
{
  "data": [
    {
      "id": 501,
      "user_id": 2,
      "user_name": "Isabelle Moreau",
      "user_email": "admin.rh@ged.fr",
      "user_role": "admin_dept",
      "department_id": 1,
      "department_name": "Ressources Humaines",
      "action": "document.validate",
      "details": "Validation du document #101",
      "document_title": "Contrat Cadre Prestation",
      "ip_address": "192.168.1.45",
      "user_agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)...",
      "created_at": "2026-11-29T11:30:00Z"
    }
  ]
}
```
