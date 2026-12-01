/**
 * src/mocks/db.js
 * In-memory data store. All handlers import `store` and mutate it in-place.
 */

const T = Date.now()
const daysAgo  = (d) => new Date(T - d * 86400e3).toISOString()
const daysFrom = (d) => new Date(T + d * 86400e3).toISOString()
const fmtSize  = (ko) => (ko >= 1000 ? `${(ko / 1000).toFixed(1)} Mo` : `${ko} Ko`)

// ── DEPARTMENTS ─────────────────────────────────────────────
const departments = [
  { id: 1, name: 'Ressources Humaines', code: 'RH',   created_at: daysAgo(400) },
  { id: 2, name: 'Finance',             code: 'FIN',  created_at: daysAgo(400) },
  { id: 3, name: 'Technique',           code: 'TECH', created_at: daysAgo(400) },
]

// ── USERS ────────────────────────────────────────────────────
const users = [
  { id:1,  email:'super@ged.ma',           password:'password', name:'Super Admin',       role:'super_admin', department_id:null, active:true, created_at:daysAgo(500) },
  { id:2,  email:'admin.rh@ged.ma',        password:'password', name:'Isabelle Moreau',   role:'admin_dept',  department_id:1,    active:true, created_at:daysAgo(380) },
  { id:3,  email:'admin.finance@ged.ma',   password:'password', name:'François Bertrand', role:'admin_dept',  department_id:2,    active:true, created_at:daysAgo(375) },
  { id:4,  email:'admin.tech@ged.ma',      password:'password', name:'Nadia Benali',      role:'admin_dept',  department_id:3,    active:true, created_at:daysAgo(370) },
  { id:5,  email:'employe@ged.ma',         password:'password', name:'Pierre Martin',     role:'employe',     department_id:1,    active:true, created_at:daysAgo(300) },
  { id:6,  email:'sophie.bernard@ged.ma',  password:'password', name:'Sophie Bernard',    role:'employe',     department_id:1,    active:true, created_at:daysAgo(290) },
  { id:7,  email:'lucas.robert@ged.ma',    password:'password', name:'Lucas Robert',      role:'employe',     department_id:1,    active:true, created_at:daysAgo(280) },
  { id:8,  email:'marc.leroy@ged.ma',      password:'password', name:'Marc Leroy',        role:'employe',     department_id:2,    active:true, created_at:daysAgo(270) },
  { id:9,  email:'julie.moreau@ged.ma',    password:'password', name:'Julie Moreau',      role:'employe',     department_id:2,    active:true, created_at:daysAgo(260) },
  { id:10, email:'nicolas.simon@ged.ma',   password:'password', name:'Nicolas Simon',     role:'employe',     department_id:2,    active:true, created_at:daysAgo(250) },
  { id:11, email:'claire.durand@ged.ma',   password:'password', name:'Claire Durand',     role:'employe',     department_id:3,    active:true, created_at:daysAgo(240) },
  { id:12, email:'thomas.martin@ged.ma',   password:'password', name:'Thomas Martin',     role:'employe',     department_id:3,    active:true, created_at:daysAgo(230) },
  { id:13, email:'emma.petit@ged.ma',      password:'password', name:'Emma Petit',        role:'employe',     department_id:3,    active:true, created_at:daysAgo(220) },
  { id:14, email:'maxime.dubois@ged.ma',   password:'password', name:'Maxime Dubois',     role:'employe',     department_id:3,    active:true, created_at:daysAgo(210) },
  { id:15, email:'chloe.richard@ged.ma',   password:'password', name:'Chloé Richard',     role:'employe',     department_id:2,    active:true, created_at:daysAgo(200) },
  { id:16, email:'lea.simon@ged.ma',       password:'password', name:'Léa Simon',         role:'employe',     department_id:1,    active:true, created_at:daysAgo(190) },
]

// ── FOLDERS ──────────────────────────────────────────────────
const folders = [
  // RH
  { id:1,  name:'Contrats',       department_id:1, parent_id:null, created_at:daysAgo(360) },
  { id:2,  name:'Formations',     department_id:1, parent_id:null, created_at:daysAgo(360) },
  { id:3,  name:'Paie',           department_id:1, parent_id:null, created_at:daysAgo(360) },
  { id:4,  name:'Procédures',     department_id:1, parent_id:null, created_at:daysAgo(360) },
  // Finance
  { id:5,  name:'Comptabilité',   department_id:2, parent_id:null, created_at:daysAgo(360) },
  { id:6,  name:'Budgets',        department_id:2, parent_id:null, created_at:daysAgo(360) },
  { id:7,  name:'Rapports',       department_id:2, parent_id:null, created_at:daysAgo(360) },
  { id:8,  name:'Factures',       department_id:2, parent_id:null, created_at:daysAgo(360) },
  // Technique
  { id:9,  name:'Documentation',  department_id:3, parent_id:null, created_at:daysAgo(360) },
  { id:10, name:'Projets',        department_id:3, parent_id:null, created_at:daysAgo(360) },
  { id:11, name:'Architecture',   department_id:3, parent_id:null, created_at:daysAgo(360) },
  { id:12, name:'Tests',          department_id:3, parent_id:null, created_at:daysAgo(360) },
]

// folder_id → department_id lookup
const FD = { 1:1,2:1,3:1,4:1, 5:2,6:2,7:2,8:2, 9:3,10:3,11:3,12:3 }

// ── DOCUMENTS ────────────────────────────────────────────────
// [id, title, type, folder_id, owner_id, status, confidential, size_ko, tags]
const DOC_SEED = [
  // ── RH ──
  [1,  'Contrat CDI – Pierre Martin',         'pdf',  1, 5,  'validated', true,  245,  ['contrat','cdi','rh']],
  [2,  'Contrat CDD – Sophie Bernard',        'pdf',  1, 6,  'validated', false, 189,  ['contrat','cdd']],
  [3,  'Avenant salaire Q4 2024',             'docx', 1, 2,  'pending',   true,  78,   ['avenant','salaire']],
  [4,  'Plan de formation 2025',              'pptx', 2, 2,  'validated', false, 2840, ['formation','plan','2025']],
  [5,  'Support formation Excel avancé',      'xlsx', 2, 5,  'draft',     false, 1230, ['formation','excel']],
  [6,  'Rapport formation IT 2024',           'pdf',  2, 2,  'validated', false, 890,  ['formation','rapport']],
  [7,  'Bulletin de paie Nov 2024 – Pierre',  'pdf',  3, 2,  'validated', true,  156,  ['paie','bulletin']],
  [8,  'Bulletin de paie Nov 2024 – Sophie',  'pdf',  3, 2,  'validated', true,  148,  ['paie','bulletin']],
  [9,  'Bulletin de paie Déc 2024 – Pierre',  'pdf',  3, 2,  'pending',   true,  158,  ['paie','bulletin']],
  [10, 'Procédure recrutement v2',            'pdf',  4, 2,  'validated', false, 445,  ['recrutement','procédure']],
  [11, 'Règlement intérieur 2024',            'pdf',  4, 2,  'validated', false, 678,  ['règlement','rh']],
  [12, 'Charte télétravail 2024',             'docx', 4, 2,  'validated', false, 234,  ['télétravail','charte']],
  [13, 'Évaluation annuelle – Lucas Robert',  'pdf',  1, 7,  'rejected',  false, 312,  ['évaluation','performance']],
  [14, 'Accord GPEC 2024-2026',              'pdf',  4, 2,  'archived',  false, 1540, ['accord','gpec']],
  // ── Finance ──
  [15, 'Budget prévisionnel 2025',           'xlsx', 6, 3,  'validated', true,  2100, ['budget','2025']],
  [16, 'Budget Q4 2024 révisé',              'xlsx', 6, 8,  'pending',   true,  1890, ['budget','q4']],
  [17, 'Rapport financier T3 2024',          'pdf',  7, 3,  'validated', true,  3400, ['rapport','financier','t3']],
  [18, 'Rapport financier T4 2024',          'pdf',  7, 9,  'pending',   true,  3650, ['rapport','financier','t4']],
  [19, 'Bilan comptable 2023',               'pdf',  5, 3,  'validated', true,  5200, ['bilan','comptable','2023']],
  [20, 'Grand livre Novembre 2024',          'xlsx', 5, 10, 'validated', true,  4500, ['grand-livre','comptabilité']],
  [21, 'Facture INFOSYS-2024-089',           'pdf',  8, 3,  'validated', false, 189,  ['facture','infosys']],
  [22, 'Facture BUREAU-2024-112',            'pdf',  8, 8,  'validated', false, 145,  ['facture','bureau']],
  [23, 'Bon de commande IT Q4 2024',         'pdf',  8, 3,  'pending',   false, 234,  ['bon-commande','it']],
  [24, 'Prévisions trésorerie 2025',         'xlsx', 6, 3,  'validated', true,  980,  ['trésorerie','prévisions']],
  [25, 'Note de frais – Marc Leroy Oct 2024','pdf',  5, 8,  'draft',     false, 67,   ['note-frais']],
  [26, 'Rapport audit interne 2024',         'pdf',  7, 3,  'validated', true,  2890, ['audit','rapport']],
  [27, 'Plan investissement 2025-2027',      'pptx', 6, 15, 'pending',   true,  4500, ['investissement','plan']],
  // ── Technique ──
  [28, 'Documentation API REST v2',          'pdf',  9,  4,  'validated', false, 1890, ['api','rest','documentation']],
  [29, 'Architecture microservices GED',     'pdf',  11, 4,  'validated', true,  2340, ['architecture','microservices']],
  [30, 'Spécifications GED Frontend v3',     'docx', 9,  11, 'validated', false, 890,  ['spécifications','frontend']],
  [31, 'Plan de tests Q4 2024',              'xlsx', 12, 12, 'validated', false, 450,  ['tests','plan','q4']],
  [32, 'Rapport de tests Sprint 42',         'pdf',  12, 12, 'pending',   false, 780,  ['tests','rapport','sprint']],
  [33, 'Documentation base de données GED',  'pdf',  9,  11, 'validated', false, 1230, ['base-données','doc']],
  [34, 'Schéma réseau infrastructure 2024',  'jpg',  11, 4,  'validated', true,  3400, ['réseau','infrastructure']],
  [35, 'Roadmap produit 2025',               'pptx', 10, 4,  'validated', false, 5600, ['roadmap','produit','2025']],
  [36, 'Backlog Sprint 43',                  'docx', 10, 13, 'draft',     false, 345,  ['backlog','sprint']],
  [37, "Rapport d'incident SEC-2024-07",     'pdf',  9,  4,  'rejected',  true,  456,  ['incident','sécurité']],
  [38, 'Guide déploiement Docker',           'pdf',  9,  14, 'validated', false, 1200, ['docker','déploiement']],
  [39, 'Contrat prestataire DEVCO 2024',     'pdf',  10, 4,  'archived',  true,  890,  ['contrat','prestataire']],
  [40, 'Configuration serveur Production',   'txt',  11, 14, 'validated', true,  45,   ['serveur','config','prod']],
]

const documents = DOC_SEED.map(([id, title, type, fid, oid, status, conf, sizeKo, tags]) => ({
  id, title, type,
  folder_id: fid,
  folder_name: folders.find(f => f.id === fid)?.name ?? '',
  department_id: FD[fid],
  owner_id: oid,
  owner_name: users.find(u => u.id === oid)?.name ?? '',
  status, confidential: conf,
  size: fmtSize(sizeKo),
  tags,
  description: `Document ${title}.`,
  created_at: daysAgo(100 - id * 2),
  updated_at: daysAgo(50 - Math.floor(id / 2)),
}))

// ── VERSIONS ─────────────────────────────────────────────────
// extra versions on specific docs: { docId: [olderStatus, ...] }
const EXTRA_V = {
  1:['superseded'], 3:['official'], 10:['superseded'], 15:['superseded'],
  16:['official'], 17:['superseded'], 19:['superseded','superseded'],
  28:['superseded'], 29:['superseded'], 35:['superseded'],
}
const DOC_STATUS_TO_VER = { validated:'official', pending:'pending', rejected:'rejected', archived:'official', draft:'pending' }

let _vid = 1
const versions = []
for (const doc of documents) {
  const extras = EXTRA_V[doc.id] ?? []
  extras.forEach((s, i) => {
    versions.push({
      id: _vid++, document_id: doc.id, version_number: i + 1, status: s,
      size: doc.size, created_by: doc.owner_id,
      rejection_reason: null,
      created_at: daysAgo(60 - doc.id + (extras.length - i) * 7),
    })
  })
  const vn = extras.length + 1
  const vs = DOC_STATUS_TO_VER[doc.status] ?? 'pending'
  versions.push({
    id: _vid++, document_id: doc.id, version_number: vn, status: vs,
    size: doc.size, created_by: doc.owner_id,
    rejection_reason: doc.status === 'rejected' ? 'Contenu incomplet ou non conforme.' : null,
    created_at: daysAgo(50 - doc.id),
  })
}

// ── ACCESS GRANTS ─────────────────────────────────────────────
const accessGrants = [
  { id:1, document_id:17, user_id:5,  granted_by:1, permission:'view', expires_at:daysFrom(1),   created_at:daysAgo(10) }, // expires in 1 day
  { id:2, document_id:21, user_id:5,  granted_by:1, permission:'view', expires_at:daysFrom(2),   created_at:daysAgo(5)  }, // expires in 2 days
  { id:3, document_id:28, user_id:8,  granted_by:3, permission:'view', expires_at:daysFrom(15),  created_at:daysAgo(3)  },
  { id:4, document_id:4,  user_id:8,  granted_by:2, permission:'view', expires_at:daysFrom(-3),  created_at:daysAgo(33) }, // expired
  { id:5, document_id:35, user_id:9,  granted_by:4, permission:'view', expires_at:daysFrom(30),  created_at:daysAgo(2)  },
  { id:6, document_id:10, user_id:11, granted_by:2, permission:'view', expires_at:daysFrom(5),   created_at:daysAgo(1)  },
  { id:7, document_id:1,  user_id:7,  granted_by:2, permission:'edit', expires_at:daysFrom(14),  created_at:daysAgo(4)  },
]

// ── NOTIFICATIONS ─────────────────────────────────────────────
const notifications = [
  { id:1, user_id:2, type:'validation_request', title:'Nouveau document à valider', message:'Pierre Martin a soumis "Support formation Excel avancé"',   read:false, related_id:5,  related_type:'document',          created_at:daysAgo(1)   },
  { id:2, user_id:5, type:'document_rejected',  title:'Document refusé',           message:'Votre évaluation annuelle a été refusée. Voir le motif.',      read:false, related_id:13, related_type:'document',          created_at:daysAgo(2)   },
  { id:3, user_id:1, type:'validation_request', title:'Document en attente',       message:'Avenant salaire Q4 2024 attend votre validation',               read:false, related_id:3,  related_type:'document',          created_at:daysAgo(0.5) },
  { id:4, user_id:2, type:'access_granted',     title:'Accès accordé',             message:'Un accès temporaire a été accordé à Pierre Martin (17 Rapp.)', read:true,  related_id:1,  related_type:'access_grant',       created_at:daysAgo(10)  },
  { id:5, user_id:1, type:'cross_dept_request', title:'Demande inter-départ.',     message:'Pierre Martin demande accès à "Rapport financier T3 2024"',     read:false, related_id:1,  related_type:'cross_dept_request', created_at:daysAgo(0.1) },
  { id:6, user_id:3, type:'validation_request', title:'Document en attente',       message:'Marc Leroy a soumis "Budget Q4 2024 révisé"',                   read:false, related_id:16, related_type:'document',          created_at:daysAgo(1)   },
  { id:7, user_id:4, type:'validation_request', title:'Document en attente',       message:'Thomas Martin a soumis "Rapport de tests Sprint 42"',           read:false, related_id:32, related_type:'document',          created_at:daysAgo(0.5) },
  { id:8, user_id:5, type:'document_validated', title:'Document validé',           message:'Votre contrat CDI a été validé par l\'administration',           read:true,  related_id:1,  related_type:'document',          created_at:daysAgo(5)   },
  { id:9, user_id:5, type:'access_expiring',    title:'Accès expirant bientôt',   message:'Votre accès au rapport financier T3 expire dans 1 jour',         read:false, related_id:1,  related_type:'access_grant',       created_at:daysAgo(0.2) },
]

// ── CROSS-DEPT REQUESTS ───────────────────────────────────────
const crossDeptRequests = [
  { id:1, document_id:17, requester_id:5,  target_department_id:2, permission:'view', reason:'Besoin du rapport pour présentation direction', status:'pending',  decided_by:null, decided_at:null,        created_at:daysAgo(0.1) },
  { id:2, document_id:28, requester_id:8,  target_department_id:3, permission:'view', reason:'Documentation API nécessaire pour intégration Finance',           status:'approved', decided_by:1, decided_at:daysAgo(3),  created_at:daysAgo(5)   },
  { id:3, document_id:35, requester_id:9,  target_department_id:3, permission:'view', reason:'Roadmap nécessaire pour planification budget annuel',             status:'approved', decided_by:1, decided_at:daysAgo(2),  created_at:daysAgo(4)   },
  { id:4, document_id:4,  requester_id:11, target_department_id:1, permission:'view', reason:'Plan de formation pour orientation de l\'équipe technique',       status:'rejected', decided_by:1, decided_at:daysAgo(10), created_at:daysAgo(12)  },
]

// ── DELETION REQUESTS ─────────────────────────────────────────
const deletionRequests = [
  { id:1, document_id:5, requester_id:5, reason:'Fichier obsolète remplacé par une version collaborative en ligne.', status:'pending', decided_by:null, decided_at:null, created_at:daysAgo(1) },
  { id:2, document_id:25, requester_id:8, reason:'Note de frais traitée et comptabilisée.', status:'approved', decided_by:3, decided_at:daysAgo(2), created_at:daysAgo(4) },
]

// ── EXTENSION REQUESTS ────────────────────────────────────────
const extensionRequests = [
  { id:1, access_grant_id:1, user_id:5, requested_days:14, reason:'Projet de revue financière prolongé de deux semaines.', status:'pending', decided_by:null, created_at:daysAgo(0.5) },
]

// ── AUDIT LOG ─────────────────────────────────────────────────
const auditLog = [
  { id:1,  user_id:5,  action:'document.upload',     document_id:5,    details:'Téléversement initial — Support formation Excel avancé', ip_address:'192.168.1.42', user_agent:'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0', before_state:null, after_state:{ status:'pending', title:'Support formation Excel avancé' }, created_at:daysAgo(1)   },
  { id:2,  user_id:1,  action:'auth.login',           document_id:null, details:'Connexion réussie (super_admin)',                         ip_address:'10.0.0.1', user_agent:'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/17.2', before_state:null, after_state:{ session:'active' }, created_at:daysAgo(0.1) },
  { id:3,  user_id:2,  action:'document.validate',    document_id:1,    details:'Document validé — Contrat CDI Pierre Martin',             ip_address:'192.168.1.10', user_agent:'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Firefox/121.0', before_state:{ status:'pending' }, after_state:{ status:'validated' }, created_at:daysAgo(5)   },
  { id:4,  user_id:2,  action:'document.reject',      document_id:13,   details:'Refus : contenu incomplet ou non conforme',               ip_address:'192.168.1.10', user_agent:'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Firefox/121.0', before_state:{ status:'pending' }, after_state:{ status:'rejected', reason:'incomplet' }, created_at:daysAgo(2)   },
  { id:5,  user_id:1,  action:'access.grant',         document_id:17,   details:'Accès accordé à Pierre Martin — Rapport T3',             ip_address:'10.0.0.1', user_agent:'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/120.0', before_state:null, after_state:{ permission:'view', user_id:5 }, created_at:daysAgo(10)  },
  { id:6,  user_id:3,  action:'document.validate',    document_id:15,   details:'Budget prévisionnel 2025 validé',                         ip_address:'192.168.2.15', user_agent:'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Edge/120.0', before_state:{ status:'pending' }, after_state:{ status:'validated' }, created_at:daysAgo(10)  },
  { id:7,  user_id:8,  action:'document.upload',      document_id:16,   details:'Révision du Budget Q4 2024 soumise',                     ip_address:'192.168.2.22', user_agent:'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0', before_state:null, after_state:{ status:'pending', title:'Budget Q4 2024 révisé' }, created_at:daysAgo(1)   },
  { id:8,  user_id:1,  action:'cross_dept.approve',   document_id:28,   details:'Accès inter-dép approuvé — Documentation API',           ip_address:'10.0.0.1', user_agent:'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/17.2', before_state:{ status:'pending' }, after_state:{ status:'approved' }, created_at:daysAgo(3)   },
  { id:9,  user_id:4,  action:'document.validate',    document_id:28,   details:'Documentation API REST v2 validée',                      ip_address:'192.168.3.5', user_agent:'Mozilla/5.0 (X11; Linux x86_64) Firefox/121.0', before_state:{ status:'pending' }, after_state:{ status:'validated' }, created_at:daysAgo(15)  },
  { id:10, user_id:12, action:'document.upload',      document_id:32,   details:'Rapport de tests Sprint 42 soumis',                      ip_address:'192.168.3.18', user_agent:'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0', before_state:null, after_state:{ status:'pending' }, created_at:daysAgo(0.5) },
  { id:11, user_id:1,  action:'cross_dept.reject',    document_id:4,    details:'Demande inter-dép refusée — Plan formation',             ip_address:'10.0.0.1', user_agent:'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/17.2', before_state:{ status:'pending' }, after_state:{ status:'rejected' }, created_at:daysAgo(10)  },
  { id:12, user_id:2,  action:'document.validate',    document_id:4,    details:'Plan de formation 2025 validé',                          ip_address:'192.168.1.10', user_agent:'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0', before_state:{ status:'pending' }, after_state:{ status:'validated' }, created_at:daysAgo(20)  },
  { id:13, user_id:4,  action:'document.upload',      document_id:37,   details:"Rapport d'incident SEC-2024-07 soumis",                  ip_address:'192.168.3.5', user_agent:'Mozilla/5.0 (X11; Linux x86_64) Firefox/121.0', before_state:null, after_state:{ status:'pending' }, created_at:daysAgo(8)   },
  { id:14, user_id:4,  action:'document.reject',      document_id:37,   details:"Rapport d'incident refusé — informations manquantes",   ip_address:'192.168.3.5', user_agent:'Mozilla/5.0 (X11; Linux x86_64) Firefox/121.0', before_state:{ status:'pending' }, after_state:{ status:'rejected' }, created_at:daysAgo(7)   },
]

// ── MUTABLE STORE ─────────────────────────────────────────────
// Initial sample deleted documents for the trash
documents[2].deleted_at = daysAgo(2)
documents[2].deleted_by = 2 // admin rh
documents[6].deleted_at = daysAgo(4)
documents[6].deleted_by = 1 // super admin

// Mock initial active sessions
const initialSessions = [
  { id: 'sess_1', token: 'token_1', user_id: 1, ip_address: '10.0.0.1', device: 'MacBook Pro — Chrome 120 (macOS)', is_current: true, last_active: new Date().toISOString() },
  { id: 'sess_2', token: 'token_2', user_id: 1, ip_address: '192.168.1.55', device: 'iPhone 15 — Safari Mobile (iOS 17)', is_current: false, last_active: daysAgo(0.8) },
  { id: 'sess_3', token: 'token_3', user_id: 2, ip_address: '192.168.1.10', device: 'Dell Precision — Firefox 121 (Windows 11)', is_current: true, last_active: new Date().toISOString() },
  { id: 'sess_4', token: 'token_4', user_id: 5, ip_address: '192.168.1.42', device: 'ThinkPad T14 — Chrome 120 (Windows 11)', is_current: true, last_active: new Date().toISOString() },
]

export const store = {
  departments:       [...departments],
  users:             [...users],
  folders:           [...folders],
  documents:         [...documents],
  versions:          [...versions],
  accessGrants:      [...accessGrants],
  departmentAccessGrants: [],
  notifications:     [...notifications],
  crossDeptRequests: [...crossDeptRequests],
  deletionRequests:  [...deletionRequests],
  extensionRequests: [...extensionRequests],
  auditLog:          [...auditLog],
  comments:          [],
  sessions:          new Map(), // token → userId
  activeSessions:    [...initialSessions],
  ids: {
    document: 41, version: _vid, accessGrant: 8,
    notification: 10, crossDeptRequest: 5, deletionRequest: 3, extensionRequest: 2, auditLog: 15, comment: 1, departmentAccessGrant: 1, session: 5,
  },
}
