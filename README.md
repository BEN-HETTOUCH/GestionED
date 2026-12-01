# GED — Gestion Électronique des Documents

Plateforme de **Gestion Électronique des Documents (GED)** avec frontend React/Vite et API Laravel/Sanctum. Le mode local utilise l'API réelle par défaut; MSW reste disponible pour le mode démo.

---

## 🎯 Fonctionnalités par Rôle

### 1. Super Administrateur (`super_admin`)
- **Supervision Globale** : Accès complet à tous les documents, dossiers et départements sans barrière d'étanchéité.
- **Gestion des Départements** : Création et modification des départements de l'entreprise.
- **Gouvernance des Administrateurs** : Création des comptes `admin_dept` et assignation à leurs départements respectifs.
- **Arbitrage Inter-Départemental** : Validation ou refus (avec motif obligatoire) des requêtes d'accès formulées entre départements.
- **Accès inter-départemental temporaire** : Après approbation, l'utilisateur obtient un accès à durée limitée aux documents du département cible. Les documents restent masqués avant la décision.
- **Validation Haute Instance** : Validation des documents et nouvelles versions soumis directement par les administrateurs départementaux.
- **Audit & Conformité** : Consultation du journal d'audit immuable avec filtres (action, utilisateur, date, département) et export CSV côté client.
- **Corbeille Globale** : Restauration et suppression définitive sécurisée des documents archivés.

### 2. Administrateur de Département (`admin_dept`)
- **Isolation Stricte** : Gestion restreinte **exclusivement** aux documents et collaborateurs de son propre département.
- **Validation Kanban & Table** : Tableau Kanban (En attente, Validé, Rejeté) pour approuver en un clic ou refuser avec motif les téléversements de ses employés.
- **Revue Comparative de Versions** : Comparaison côte à côte entre la version officielle et la nouvelle révision soumise avant approbation ou rejet.
- **Attribution d'Accès Temporaires** : Octroi d'autorisations temporaires (Lecture, Modification, Suppression) aux employés avec presets rapides (1j, 7j, 30j, personnalisé), prolongation et révocation immédiate.
- **Gestion d'Équipe Locale** : Création, modification et activation/désactivation des comptes employés de son département.
- **Passerelle Inter-Département** : Formulation de demandes d'accès vers d'autres départements, soumises à l'arbitrage du Super Admin.

### 3. Employé (`employe`)
- **Exploration Contrôlée** : Consultation des documents qui lui ont été explicitement accordés ou dont il est propriétaire.
- **Téléversement Multi-Fichiers** : Upload avec glisser-déposer (Dropzone), validation de type/taille, barres de progression animées et métadonnées complètes.
- **Gestion de Nouvelles Versions** : Soumission de révisions créant une version au statut `pending` (la version officielle actuelle reste active jusqu'à validation).
- **Mes Accès & Compte à Rebours** : Vue dédiée des documents accessibles avec badge d'expiration dynamique (alerte rouge si < 3 jours) et demande de prolongation.
- **Suivi des Demandes** : Espace centralisé suivant l'état des téléversements, modifications, demandes d'accès et demandes de suppression.
- **Écran de Verrouillage Intelligent** : Affichage d'un écran verrouillé avec formulaire de demande d'accès motivée en cas d'ouverture d'un document non autorisé.

---

## 🚀 Installation & Démarrage

### Prérequis
- PHP 8.3+ avec `pdo_sqlite` et `sqlite3`, Composer
- Node.js et npm

### 1. Démarrer l'API Laravel
```bash
cd backend
composer install
php artisan migrate --seed
php artisan serve --host=127.0.0.1 --port=8000
```

### 2. Démarrer le frontend dans un second terminal
```bash
npm install
npm run dev
```

Le frontend local est configuré pour utiliser l'API Laravel :
```env
VITE_USE_MOCK=false
VITE_API_URL=http://localhost:8000/api/v1
```

Pour lancer la démo sans backend, définir `VITE_USE_MOCK=true`, puis redémarrer Vite. L'application démarre sur `http://localhost:5173`.

### 3. Build, tests et lint
```bash
# Compilation de production
npm run build

# Lancement des tests unitaires & composants
npm run test

# Vérification du linter
npm run lint
```

---

## 🔑 Comptes de Démonstration

Tous les mots de passe de test sont : `password`

| Rôle | Nom | Email | Département |
| :--- | :--- | :--- | :--- |
| **Super Admin** | Alexandre Dumas | `superadmin@ged.fr` | Tous (Accès global) |
| **Admin Dép.** | Isabelle Moreau | `admin.rh@ged.fr` | Ressources Humaines (RH) |
| **Admin Dép.** | Marc Lefebvre | `admin.finance@ged.fr` | Finance & Comptabilité (FIN) |
| **Employé** | Pierre Martin | `pierre.martin@ged.fr` | Ressources Humaines (RH) |
| **Employé** | Sophie Bernard | `sophie.bernard@ged.fr` | Finance & Comptabilité (FIN) |
| **Employé** | Thomas Dubois | `thomas.dubois@ged.fr` | Technique & IT (TECH) |

---

## 📂 Structure du Projet

```text
backend/                 # Backend Laravel, API Sanctum, SQLite
├── README.md            # Installation et conventions API
src/
├── api/                   # Clients Axios centralisés par domaine métier
│   ├── accessGrants.js    # Accès temporaires
│   ├── audit.js           # Journal d'audit
│   ├── auth.js            # Authentification & sessions
│   ├── client.js          # Instance Axios avec intercepteurs token & formatage
│   ├── crossDept.js       # Requêtes inter-département
│   ├── departments.js     # Départements
│   ├── documents.js       # Documents, versions, corbeille
│   ├── notifications.js   # Centre de notifications
│   ├── profile.js         # Profil utilisateur & sécurité
│   ├── requests.js        # Demandes d'accès et suppressions
│   ├── users.js           # Utilisateurs et employés
│   └── validations.js     # Validations en attente (Kanban)
├── components/            # Composants React modulaires
│   ├── access/            # Modales et formulaires d'attribution d'accès
│   ├── documents/         # UploadDrawer, DocumentCard, FileTypeIcon
│   ├── layout/            # Sidebar, Navbar, MainLayout, NotificationBell
│   ├── ui/                # UI kit : Button, Card, Modal, Drawer, DataTable, EmptyState,
│   │                      # Skeleton, StatusBadge, ExpiryBadge, CommandPalette, OnboardingTour
│   └── validation/        # VersionReviewDrawer (comparaison de versions côte à côte)
├── context/               # Context API (AuthContext, ThemeContext)
├── hooks/                 # Hooks personnalisés (useAuth, useTheme)
├── mocks/                 # Service Worker Mock API (MSW)
│   ├── db.js              # Base de données locale en mémoire
│   ├── handlers.js        # Handlers REST MSW complets
│   └── utils.js           # Helpers (filtrage par rôle, isolation dép., pagination)
├── pages/                 # Pages découpées par domaine et rôle
│   ├── admin-dept/        # Validations, Employees, GrantAccess, CrossDept
│   ├── auth/              # Login
│   ├── shared/            # Dashboard, Documents, DocumentDetail, MyAccess, MyRequests,
│   │                      # AuditLog, Trash, Notifications, Profile
│   └── super-admin/       # Departments, DepartmentAdmins, CrossDeptRequests
├── routes/                # ProtectedRoute, RoleRoute, AppRoutes (React.lazy + Suspense)
├── utils/                 # can.js (permissions frontend), formatters, storage
└── constants/             # roles.js, statuses.js
```

---

## 📡 Spécification des Endpoints API Attendus

Format standard de réponse unifié :
- **Succès (200, 201)** : `{ "data": <données>, "message": "Message optionnel" }`
- **Erreur (400, 401, 403, 404, 422)** : `{ "message": "Description de l'erreur", "errors": { "champ": ["Détail"] } }`

| Méthode | Route | Description | Corps de requête (Payload) | Réponse attendue (`data`) |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/login` | Connexion utilisateur | `{ email, password }` | `{ token, user }` |
| `POST` | `/api/v1/logout` | Déconnexion | - | `{ success: true }` |
| `GET` | `/api/v1/me` | Utilisateur connecté | - | `User` |
| `PUT` | `/api/v1/profile` | Mise à jour du profil | `{ name, email }` | `User` mis à jour |
| `PUT` | `/api/v1/profile/password` | Modification du mot de passe | `{ current_password, new_password }` | `{ success: true }` |
| `GET` | `/api/v1/profile/sessions` | Sessions actives | - | `Array<Session>` |
| `DELETE` | `/api/v1/profile/sessions/:id` | Révocation d'une session | - | `{ success: true }` |
| `DELETE` | `/api/v1/profile/sessions` | Révocation de toutes les sessions | - | `{ success: true }` |
| `GET` | `/api/v1/documents` | Liste paginée filtrée | Query: `?page=&per_page=&search=&status=&type=&department_id=` | `{ items: Document[], total, page, per_page, total_pages }` |
| `GET` | `/api/v1/documents/:id` | Détail d'un document | - | `Document` enrichi (versions, accès, historique) |
| `POST` | `/api/v1/documents` | Téléversement document | `FormData` (file, title, folder_id, confidentiality, description...) | `Document` créé (statut `pending`) |
| `PUT` | `/api/v1/documents/:id` | Mise à jour métadonnées | `{ title, description, tags, confidentiality }` | `Document` mis à jour |
| `DELETE` | `/api/v1/documents/:id` | Déplacement vers corbeille | - | `{ success: true }` |
| `POST` | `/api/v1/documents/:id/versions` | Soumission nouvelle version | `FormData` (file, version_notes) | `Version` (statut `pending`) |
| `GET` | `/api/v1/trash` | Documents corbeille | - | `Array<Document>` |
| `POST` | `/api/v1/trash/:id/restore` | Restaurer document | - | `Document` restauré |
| `DELETE` | `/api/v1/trash/:id/permanent` | Suppression définitive (Admin) | - | `{ success: true }` |
| `GET` | `/api/v1/validations/pending` | Validations en attente (Kanban) | - | `Array<ValidationItem>` |
| `POST` | `/api/v1/validations/:id/approve` | Approbation document/version | `{ type?: 'version' }` | `ValidationItem` validé |
| `POST` | `/api/v1/validations/:id/reject` | Rejet avec motif | `{ reason: string, type?: 'version' }` | `ValidationItem` rejeté |
| `POST` | `/api/v1/validations/:id/revert` | Revenir à l'ancienne version | - | `Document` réverti |
| `GET` | `/api/v1/access-grants` | Accès temporaires actifs | - | `Array<AccessGrant>` |
| `POST` | `/api/v1/access-grants` | Octroyer un accès temporaire | `{ user_id, document_id, permission, expires_at, reason? }` | `AccessGrant` créé |
| `PUT` | `/api/v1/access-grants/:id/extend` | Prolonger un accès | `{ days: number }` | `AccessGrant` prolongé |
| `DELETE` | `/api/v1/access-grants/:id` | Révoquer immédiatement | - | `{ success: true }` |
| `GET` | `/api/v1/cross-dept-requests` | Requêtes inter-département | - | `Array<CrossDeptRequest>` |
| `POST` | `/api/v1/cross-dept-requests` | Demande inter-département | `{ target_department_id, document_id, reason, permission, duration_days }` | `CrossDeptRequest` créée |
| `POST` | `/api/v1/cross-dept-requests/:id/approve` | Approbation Super Admin | `{ comment?: string }` | `CrossDeptRequest` approuvée |
| `POST` | `/api/v1/cross-dept-requests/:id/reject` | Rejet Super Admin | `{ comment: string }` | `CrossDeptRequest` rejetée |
| `GET` | `/api/v1/departments` | Liste des départements | - | `Array<Department>` |
| `POST` | `/api/v1/departments` | Création de département | `{ name, code }` | `Department` créé |
| `PUT` | `/api/v1/departments/:id` | Modification de département | `{ name, code }` | `Department` mis à jour |
| `GET` | `/api/v1/users` | Liste des utilisateurs | Query: `?role=&department_id=&search=` | `Array<User>` |
| `POST` | `/api/v1/users` | Création d'employé ou admin | `{ name, email, role, department_id, password }` | `User` créé |
| `PUT` | `/api/v1/users/:id` | Mise à jour utilisateur | `{ name, email, department_id }` | `User` mis à jour |
| `POST` | `/api/v1/users/:id/toggle-status` | Activer / Désactiver compte | - | `User` mis à jour |
| `GET` | `/api/v1/audit-logs` | Journal d'audit filtré | Query: `?department_id=&action=&search=&date_range=` | `Array<AuditLogEntry>` |
| `GET` | `/api/v1/notifications` | Notifications utilisateur | - | `Array<Notification>` |
| `POST` | `/api/v1/notifications/mark-all-read` | Tout marquer comme lu | - | `{ success: true }` |
| `POST` | `/api/v1/requests/deletion` | Demande de suppression employé | `{ document_id, reason }` | `{ success: true }` |
| `POST` | `/api/v1/requests/access` | Demande d'accès employé | `{ document_id, reason, desired_duration_days }` | `{ success: true }` |

*Pour des exemples JSON détaillés de payload et codes d'erreur, consultez [docs/API_CONTRACT.md](docs/API_CONTRACT.md).*
