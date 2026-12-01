/**
 * src/mocks/handlers.js
 * Comprehensive MSW handlers covering all requested endpoints with department isolation,
 * role validation, pagination, filtering, and artificial delay (300-600ms).
 */
import { http } from 'msw'
import {
  BASE,
  sleep,
  ok,
  err,
  safeUser,
  requireAuth,
  paginate,
  visibleDocs,
  enrichDoc,
  audit,
} from './utils'
import { store } from './db'

export const handlers = [
  // ── AUTH: POST /login ──────────────────────────────────────────
  http.post(`${BASE}/login`, async ({ request }) => {
    await sleep()
    const body = await request.json().catch(() => ({}))
    const { email, password } = body

    if (!email || !password) {
      return err('Email et mot de passe requis.', {
        email: !email ? ['L\'adresse email est requise.'] : undefined,
        password: !password ? ['Le mot de passe est requis.'] : undefined,
      })
    }

    const user = store.users.find(
      (u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password
    )

    if (!user || !user.active) {
      return err('Identifiants incorrects ou compte inactif.', null, 401)
    }

    const token = `mock-token-${user.id}-${Date.now()}`
    store.sessions.set(token, user.id)

    audit(user.id, 'auth.login', null, `Connexion réussie (${user.role})`)

    return ok({
      token,
      user: safeUser(user),
    }, 'Connexion réussie.')
  }),

  // ── AUTH: GET /me ──────────────────────────────────────────────
  http.get(`${BASE}/me`, async ({ request }) => {
    await sleep()
    const auth = requireAuth(request)
    if (auth.error) return auth.error
    return ok(safeUser(auth.user))
  }),

  // ── DOCUMENTS: GET /documents ──────────────────────────────────
  http.get(`${BASE}/documents`, async ({ request }) => {
    await sleep()
    const auth = requireAuth(request)
    if (auth.error) return auth.error

    const url = new URL(request.url)
    const sp = url.searchParams
    const q = (sp.get('q') || '').trim().toLowerCase()
    const folderId = sp.get('folder_id') ? parseInt(sp.get('folder_id'), 10) : null
    const status = sp.get('status')
    const type = sp.get('type')

    let docs = visibleDocs(auth.user)

    if (q) {
      docs = docs.filter(
        (d) =>
          d.title.toLowerCase().includes(q) ||
          (d.tags && d.tags.some((t) => t.toLowerCase().includes(q))) ||
          (d.description && d.description.toLowerCase().includes(q))
      )
    }

    if (folderId) {
      docs = docs.filter((d) => d.folder_id === folderId)
    }

    if (status) {
      docs = docs.filter((d) => d.status === status)
    }

    if (type) {
      docs = docs.filter((d) => d.type.toLowerCase() === type.toLowerCase())
    }

    // Sort by updated_at descending
    docs = [...docs].sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at))
    const enriched = docs.map((doc) => {
      const directExpiry = store.accessGrants
        .filter((grant) => grant.document_id === doc.id && grant.user_id === auth.user.id)
        .map((grant) => grant.expires_at)
      const departmentExpiry = store.departmentAccessGrants
        .filter((grant) => grant.department_id === doc.department_id && grant.user_id === auth.user.id)
        .map((grant) => grant.expires_at)
      const expiries = [...directExpiry, ...departmentExpiry]
        .filter((value) => value && new Date(value).getTime() > Date.now())
        .sort()
      return { ...enrichDoc(doc), access_expires_at: expiries[expiries.length - 1] ?? null }
    })

    return paginate(enriched, sp)
  }),

  // ── TRASH: GET /documents/trash ───────────────────────────────────
  http.get(`${BASE}/documents/trash`, async ({ request }) => {
    await sleep()
    const auth = requireAuth(request)
    if (auth.error) return auth.error

    let trashed = store.documents.filter((d) => !!d.deleted_at)

    if (auth.user.role === 'admin_dept') {
      trashed = trashed.filter((d) => d.department_id === auth.user.department_id)
    } else if (auth.user.role === 'employe') {
      trashed = trashed.filter((d) => d.owner_id === auth.user.id)
    }

    const enriched = trashed.map((doc) => {
      const deleter = store.users.find((u) => u.id === doc.deleted_by)
      const dept = store.departments.find((d) => d.id === doc.department_id)
      return {
        ...doc,
        deleted_by_name: deleter?.name ?? 'Administration',
        deleted_by_email: deleter?.email ?? '',
        department_name: dept?.name ?? '',
      }
    })

    return ok(enriched)
  }),

  // ── DOCUMENTS: GET /documents/:id ──────────────────────────────
  http.get(`${BASE}/documents/:id`, async ({ request, params }) => {
    await sleep()
    const auth = requireAuth(request)
    if (auth.error) return auth.error

    const docId = parseInt(params.id, 10)
    const doc = store.documents.find((d) => d.id === docId)

    if (!doc) {
      return err('Document non trouvé.', null, 404)
    }

    // Check visibility permissions
    const allowed = visibleDocs(auth.user).some((d) => d.id === doc.id)
    if (!allowed) {
      return err('Accès refusé. Vous n\'avez pas les droits pour consulter ce document.', null, 403)
    }

    const versions = store.versions
      .filter((v) => v.document_id === doc.id)
      .sort((a, b) => b.version_number - a.version_number)
      .map((v) => {
        const creator = store.users.find((u) => u.id === v.created_by)
        return {
          ...v,
          creator_name: creator?.name ?? 'Utilisateur',
        }
      })

    const grants = store.accessGrants
      .filter((g) => g.document_id === doc.id)
      .map((g) => {
        const targetUser = store.users.find((u) => u.id === g.user_id)
        const granter = store.users.find((u) => u.id === g.granted_by)
        return {
          ...g,
          user_name: targetUser?.name ?? '',
          user_email: targetUser?.email ?? '',
          granted_by_name: granter?.name ?? '',
        }
      })
    if (auth.user.role === 'employe') {
      const departmentGrant = store.departmentAccessGrants.find((grant) =>
        grant.department_id === doc.department_id &&
        grant.user_id === auth.user.id &&
        new Date(grant.expires_at).getTime() > Date.now()
      )
      if (departmentGrant) {
        grants.push({
          ...departmentGrant,
          department_scope: true,
          user_name: auth.user.name,
        })
      }
    }

    const enriched = {
      ...enrichDoc(doc),
      versions,
      access_grants: grants,
    }

    return ok(enriched)
  }),

  http.get(`${BASE}/documents/:id/comments`, async ({ request, params }) => {
    await sleep()
    const auth = requireAuth(request)
    if (auth.error) return auth.error
    const docId = parseInt(params.id, 10)
    if (!visibleDocs(auth.user).some((doc) => doc.id === docId)) {
      return err("Accès refusé. Vous n'avez pas les droits pour consulter ce document.", null, 403)
    }
    const comments = store.comments
      .filter((comment) => comment.document_id === docId)
      .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
      .map((comment) => {
        const author = store.users.find((item) => item.id === comment.user_id)
        return {
          id: comment.id,
          author: author?.name ?? 'Utilisateur',
          role: author?.role === 'super_admin' ? 'Super Admin' : author?.role === 'admin_dept' ? 'Admin Dép.' : 'Employé',
          date: new Date(comment.created_at).toLocaleString('fr-FR'),
          text: comment.text,
          created_at: comment.created_at,
        }
      })
    return ok(comments)
  }),

  http.post(`${BASE}/documents/:id/comments`, async ({ request, params }) => {
    await sleep()
    const auth = requireAuth(request)
    if (auth.error) return auth.error
    const docId = parseInt(params.id, 10)
    if (!visibleDocs(auth.user).some((doc) => doc.id === docId)) {
      return err("Accès refusé. Vous n'avez pas les droits pour consulter ce document.", null, 403)
    }
    const body = await request.json().catch(() => ({}))
    const text = typeof body.text === 'string' ? body.text.trim() : ''
    if (!text || text.length > 5000) return err('Le commentaire est requis (5 000 caractères maximum).')
    const createdAt = new Date().toISOString()
    const comment = {
      id: store.ids.comment++,
      document_id: docId,
      user_id: auth.user.id,
      text,
      created_at: createdAt,
    }
    store.comments.push(comment)
    audit(auth.user.id, 'document.comment', docId, 'Commentaire ajouté au document.')
    return ok({
      id: comment.id,
      author: auth.user.name,
      role: auth.user.role === 'super_admin' ? 'Super Admin' : auth.user.role === 'admin_dept' ? 'Admin Dép.' : 'Employé',
      date: new Date(createdAt).toLocaleString('fr-FR'),
      text,
      created_at: createdAt,
    }, 'Commentaire ajouté.', 201)
  }),

  http.get(`${BASE}/documents/:id/history`, async ({ request, params }) => {
    await sleep()
    const auth = requireAuth(request)
    if (auth.error) return auth.error
    const docId = parseInt(params.id, 10)
    if (!visibleDocs(auth.user).some((doc) => doc.id === docId)) {
      return err("Accès refusé. Vous n'avez pas les droits pour consulter ce document.", null, 403)
    }
    const history = store.auditLog
      .filter((entry) => entry.document_id === docId)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .map((entry) => ({
        id: entry.id,
        action: entry.action,
        user_name: store.users.find((item) => item.id === entry.user_id)?.name ?? 'Utilisateur',
        changes: entry.after_state,
        created_at: entry.created_at,
      }))
    return ok(history)
  }),

  // ── DOCUMENTS: POST /documents ─────────────────────────────────
  http.post(`${BASE}/documents`, async ({ request }) => {
    await sleep()
    const auth = requireAuth(request)
    if (auth.error) return auth.error

    const body = await request.json().catch(() => ({}))
    const { title, folder_id, type = 'pdf', confidential = false, tags = [], size_ko = 150, description = '' } = body

    if (!title || !folder_id) {
      return err('Champs obligatoires manquants.', {
        title: !title ? ['Le titre est obligatoire.'] : undefined,
        folder_id: !folder_id ? ['Le dossier est obligatoire.'] : undefined,
      })
    }

    const folder = store.folders.find((f) => f.id === parseInt(folder_id, 10))
    if (!folder) {
      return err('Dossier introuvable.', null, 404)
    }

    // Department isolation: employe and admin_dept cannot upload to another department's folder
    if (auth.user.role !== 'super_admin' && folder.department_id !== auth.user.department_id) {
      return err('Impossible de créer un document dans un autre département.', null, 403)
    }

    const docId = store.ids.document++
    const formattedSize = size_ko >= 1000 ? `${(size_ko / 1000).toFixed(1)} Mo` : `${size_ko} Ko`

    // Upload status rule: pending until validated by level above
    // Employe/admin_dept uploads start as 'pending'
    const status = auth.user.role === 'super_admin' ? 'validated' : 'pending'
    const nowIso = new Date().toISOString()

    const newDoc = {
      id: docId,
      title: title.trim(),
      type: (type || 'pdf').toLowerCase().replace('.', ''),
      folder_id: folder.id,
      folder_name: folder.name,
      department_id: folder.department_id,
      owner_id: auth.user.id,
      owner_name: auth.user.name,
      status,
      confidential: Boolean(confidential),
      size: formattedSize,
      tags: Array.isArray(tags) ? tags : [],
      description: description || `Document ${title}.`,
      created_at: nowIso,
      updated_at: nowIso,
    }

    store.documents.unshift(newDoc)

    // Create Version 1
    const versionId = store.ids.version++
    const newVersion = {
      id: versionId,
      document_id: docId,
      version_number: 1,
      status: status === 'validated' ? 'official' : 'pending',
      size: formattedSize,
      created_by: auth.user.id,
      rejection_reason: null,
      created_at: nowIso,
    }
    store.versions.push(newVersion)

    // Notifications:
    // If employee uploads -> notify admin_dept
    // If admin_dept uploads -> notify super_admin
    if (auth.user.role === 'employe') {
      const deptAdmin = store.users.find(
        (u) => u.role === 'admin_dept' && u.department_id === auth.user.department_id
      )
      if (deptAdmin) {
        store.notifications.unshift({
          id: store.ids.notification++,
          user_id: deptAdmin.id,
          type: 'validation_request',
          title: 'Nouveau document à valider',
          message: `${auth.user.name} a soumis "${newDoc.title}"`,
          read: false,
          related_id: docId,
          related_type: 'document',
          created_at: nowIso,
        })
      }
    } else if (auth.user.role === 'admin_dept') {
      const superAdmin = store.users.find((u) => u.role === 'super_admin')
      if (superAdmin) {
        store.notifications.unshift({
          id: store.ids.notification++,
          user_id: superAdmin.id,
          type: 'validation_request',
          title: 'Document départemental en attente',
          message: `${auth.user.name} a soumis "${newDoc.title}"`,
          read: false,
          related_id: docId,
          related_type: 'document',
          created_at: nowIso,
        })
      }
    }

    audit(auth.user.id, 'document.upload', docId, `Téléversement initial — ${newDoc.title}`)

    return ok(enrichDoc(newDoc), 'Document créé avec succès.', 201)
  }),

  // ── DOCUMENTS: POST /documents/:id/versions ────────────────────
  http.post(`${BASE}/documents/:id/versions`, async ({ request, params }) => {
    await sleep()
    const auth = requireAuth(request)
    if (auth.error) return auth.error

    const docId = parseInt(params.id, 10)
    const doc = store.documents.find((d) => d.id === docId)
    if (!doc) {
      return err('Document non trouvé.', null, 404)
    }

    // Check edit permission
    let canEdit = false
    if (auth.user.role === 'super_admin') {
      canEdit = true
    } else if (auth.user.role === 'admin_dept' && doc.department_id === auth.user.department_id) {
      canEdit = true
    } else {
      // Employe can only edit if temporary grant allows 'edit'
      const now = Date.now()
      const grant = store.accessGrants.find(
        (g) =>
          g.document_id === doc.id &&
          g.user_id === auth.user.id &&
          g.permission === 'edit' &&
          (!g.expires_at || new Date(g.expires_at).getTime() > now)
      )
      if (grant || doc.owner_id === auth.user.id) {
        canEdit = true
      }
    }

    if (!canEdit) {
      return err('Vous n\'avez pas les droits de modification sur ce document.', null, 403)
    }

    const body = await request.json().catch(() => ({}))
    const { size_ko = 200, notes = '' } = body

    const docVersions = store.versions.filter((v) => v.document_id === doc.id)
    const nextVerNum = Math.max(0, ...docVersions.map((v) => v.version_number)) + 1
    const formattedSize = size_ko >= 1000 ? `${(size_ko / 1000).toFixed(1)} Mo` : `${size_ko} Ko`
    const nowIso = new Date().toISOString()

    // Business rule: Every modification creates a NEW version with status pending;
    // the old version stays official until the admin accepts, rejects, or reverts.
    const newVersion = {
      id: store.ids.version++,
      document_id: doc.id,
      version_number: nextVerNum,
      status: 'pending',
      size: formattedSize,
      created_by: auth.user.id,
      rejection_reason: null,
      notes,
      created_at: nowIso,
    }
    store.versions.push(newVersion)

    doc.updated_at = nowIso
    doc.status = 'pending'
    if (auth.user.role !== 'super_admin') {
      const reviewerRole = auth.user.role === 'admin_dept' ? 'super_admin' : 'admin_dept'
      const reviewers = store.users.filter(
        (u) => u.role === reviewerRole && (reviewerRole !== 'admin_dept' || u.department_id === doc.department_id)
      )
      for (const reviewer of reviewers) {
        store.notifications.unshift({
          id: store.ids.notification++,
          user_id: reviewer.id,
          type: 'validation_request',
          title: 'Nouvelle version à valider',
          message: `${auth.user.name} a soumis la version ${nextVerNum} de "${doc.title}"`,
          read: false,
          related_id: doc.id,
          related_type: 'document',
          created_at: nowIso,
        })
      }
    }

    audit(auth.user.id, 'document.version_create', doc.id, `Nouvelle version v${nextVerNum} soumise pour validation`)

    return ok(newVersion, `Nouvelle version v${nextVerNum} soumise. En attente de validation.`, 201)
  }),

  // ── FOLDERS: GET /folders ──────────────────────────────────────
  http.get(`${BASE}/folders`, async ({ request }) => {
    await sleep()
    const auth = requireAuth(request)
    if (auth.error) return auth.error

    let folders = store.folders
    if (auth.user.role !== 'super_admin') {
      folders = folders.filter((f) => f.department_id === auth.user.department_id)
    }

    // Attach document count and department info
    const enriched = folders.map((f) => {
      const dept = store.departments.find((d) => d.id === f.department_id)
      const count = store.documents.filter((d) => d.folder_id === f.id).length
      return {
        ...f,
        department_name: dept?.name ?? '',
        department_code: dept?.code ?? '',
        document_count: count,
      }
    })

    return ok(enriched)
  }),

  // ── VALIDATIONS: GET /validations/pending ──────────────────────
  http.get(`${BASE}/validations/pending`, async ({ request }) => {
    await sleep()
    const auth = requireAuth(request)
    if (auth.error) return auth.error

    if (auth.user.role === 'employe') {
      return err('Accès réservé aux administrateurs.', null, 403)
    }

    const pendingItems = []
    for (const v of store.versions) {
      if (v.status !== 'pending') continue
      const doc = store.documents.find((d) => d.id === v.document_id)
      if (!doc || doc.status !== 'pending') continue
      const creator = store.users.find((u) => u.id === v.created_by)
      const needsDepartmentReview = creator?.role === 'employe' && !v.department_approved_at
      const isSuperAdminReview = creator?.role === 'admin_dept' || (creator?.role === 'employe' && v.department_approved_at)
      const visibleToReviewer = auth.user.role === 'admin_dept'
        ? doc.department_id === auth.user.department_id && needsDepartmentReview
        : auth.user.role === 'super_admin' && isSuperAdminReview
      if (!visibleToReviewer) continue

      pendingItems.push({
        type: 'version',
        id: v.id,
        document_id: doc.id,
        title: doc.title,
        file_type: doc.type,
        department_id: doc.department_id,
        owner_name: creator?.name ?? 'Utilisateur',
        submitted_by_name: creator?.name ?? 'Utilisateur',
        submitted_by_role: creator?.role,
        review_stage: needsDepartmentReview ? 'department' : 'super_admin',
        department_approved_at: v.department_approved_at ?? null,
        created_at: v.created_at,
        version_number: v.version_number,
        details: `Version v${v.version_number} en attente de validation`,
      })
    }

    return ok(pendingItems)
  }),

  // ── VALIDATIONS: POST /validations/:id/approve ─────────────────
  http.post(`${BASE}/validations/:id/approve`, async ({ request, params }) => {
    await sleep()
    const auth = requireAuth(request)
    if (auth.error) return auth.error

    if (auth.user.role === 'employe') {
      return err('Accès réservé aux administrateurs.', null, 403)
    }

    const id = parseInt(params.id, 10)
    const url = new URL(request.url)
    const targetType = url.searchParams.get('type') || 'document'

    if (targetType === 'version') {
      const version = store.versions.find((v) => v.id === id)
      if (!version) return err('Version non trouvée.', null, 404)
      if (version.status !== 'pending') return err('Cette version n’est plus en attente.', null, 422)

      const doc = store.documents.find((d) => d.id === version.document_id)
      if (!doc) return err('Document non trouvé.', null, 404)

      const creator = store.users.find((user) => user.id === version.created_by)
      if (auth.user.role === 'admin_dept') {
        if (creator?.role !== 'employe' || doc.department_id !== auth.user.department_id || version.department_approved_at) {
          return err('Cette version ne relève pas de votre validation.', null, 403)
        }
        version.department_approved_by = auth.user.id
        version.department_approved_at = new Date().toISOString()
        for (const superAdmin of store.users.filter((user) => user.role === 'super_admin')) {
          store.notifications.unshift({
            id: store.ids.notification++,
            user_id: superAdmin.id,
            type: 'validation_request',
            title: 'Document à valider',
            message: `Le document "${doc.title}" attend votre validation finale.`,
            read: false,
            related_id: doc.id,
            related_type: 'document',
            created_at: new Date().toISOString(),
          })
        }
        return ok(version, 'Document transmis au Super Administrateur pour validation finale.')
      }

      if (creator?.role !== 'admin_dept' && !(creator?.role === 'employe' && version.department_approved_at)) {
        return err('Le document doit d’abord être approuvé par son administrateur de département.', null, 403)
      }

      store.versions
        .filter((v) => v.document_id === doc.id && v.id !== version.id && v.status === 'official')
        .forEach((v) => { v.status = 'superseded' })

      version.status = 'official'
      version.rejection_reason = null
      doc.status = 'validated'
      doc.updated_at = new Date().toISOString()

      // Notify version creator
      store.notifications.unshift({
        id: store.ids.notification++,
        user_id: version.created_by,
        type: 'document_validated',
        title: 'Version validée',
        message: `La version v${version.version_number} de "${doc.title}" a été approuvée.`,
        read: false,
        related_id: doc.id,
        related_type: 'document',
        created_at: new Date().toISOString(),
      })

      audit(auth.user.id, 'document.version_approve', doc.id, `Version v${version.version_number} approuvée`)
      return ok({ version, document: doc }, 'Version approuvée avec succès.')
    } else {
      // Document approval
      const doc = store.documents.find((d) => d.id === id)
      if (!doc) return err('Document non trouvé.', null, 404)

      doc.status = 'validated'
      doc.updated_at = new Date().toISOString()

      // Set latest pending version to official
      const v = store.versions
        .filter((ver) => ver.document_id === doc.id)
        .sort((a, b) => b.version_number - a.version_number)[0]
      if (v && v.status === 'pending') {
        v.status = 'official'
      }

      // Notify owner
      store.notifications.unshift({
        id: store.ids.notification++,
        user_id: doc.owner_id,
        type: 'document_validated',
        title: 'Document validé',
        message: `Votre document "${doc.title}" a été validé.`,
        read: false,
        related_id: doc.id,
        related_type: 'document',
        created_at: new Date().toISOString(),
      })

      audit(auth.user.id, 'document.validate', doc.id, `Document validé — ${doc.title}`)
      return ok(enrichDoc(doc), 'Document validé avec succès.')
    }
  }),

  // ── VALIDATIONS: POST /validations/:id/reject ──────────────────
  http.post(`${BASE}/validations/:id/reject`, async ({ request, params }) => {
    await sleep()
    const auth = requireAuth(request)
    if (auth.error) return auth.error

    if (auth.user.role === 'employe') {
      return err('Accès réservé aux administrateurs.', null, 403)
    }

    const id = parseInt(params.id, 10)
    const body = await request.json().catch(() => ({}))
    const { reason } = body

    if (
      typeof reason !== 'string' ||
      reason.trim().length < 10 ||
      reason.trim().length > 200 ||
      reason.trim().split(/\r\n|\r|\n/).length > 2
    ) {
      return err('Le motif de refus est obligatoire.', {
        reason: ['Le motif doit comporter 10 à 200 caractères et tenir sur une ou deux lignes.'],
      })
    }

    const url = new URL(request.url)
    const targetType = url.searchParams.get('type') || 'document'

    if (targetType === 'version') {
      const version = store.versions.find((v) => v.id === id)
      if (!version) return err('Version non trouvée.', null, 404)

      const doc = store.documents.find((d) => d.id === version.document_id)
      const creator = store.users.find((user) => user.id === version.created_by)
      if (auth.user.role === 'admin_dept') {
        if (creator?.role !== 'employe' || doc?.department_id !== auth.user.department_id || version.department_approved_at) {
          return err('Cette version ne relève pas de votre validation.', null, 403)
        }
      } else if (creator?.role !== 'admin_dept' && !(creator?.role === 'employe' && version.department_approved_at)) {
        return err('Le document doit d’abord être approuvé par son administrateur de département.', null, 403)
      }
      if (version.status !== 'pending') return err('Cette version n’est plus en attente.', null, 422)
      version.status = 'rejected'
      version.rejection_reason = reason.trim()

      if (doc) {
        doc.status = store.versions.some((candidate) => candidate.document_id === doc.id && candidate.status === 'official')
          ? 'validated'
          : 'rejected'
        store.notifications.unshift({
          id: store.ids.notification++,
          user_id: version.created_by,
          type: 'document_rejected',
          title: 'Version refusée',
          message: `La version v${version.version_number} de "${doc.title}" a été refusée : ${reason.trim()}`,
          read: false,
          related_id: doc.id,
          related_type: 'document',
          created_at: new Date().toISOString(),
        })
        audit(auth.user.id, 'document.version_reject', doc.id, `Version v${version.version_number} refusée : ${reason.trim()}`)
      }

      return ok(version, 'Version rejetée.')
    } else {
      const doc = store.documents.find((d) => d.id === id)
      if (!doc) return err('Document non trouvé.', null, 404)

      doc.status = 'rejected'
      doc.updated_at = new Date().toISOString()

      const v = store.versions
        .filter((ver) => ver.document_id === doc.id)
        .sort((a, b) => b.version_number - a.version_number)[0]
      if (v) {
        v.status = 'rejected'
        v.rejection_reason = reason.trim()
      }

      store.notifications.unshift({
        id: store.ids.notification++,
        user_id: doc.owner_id,
        type: 'document_rejected',
        title: 'Document refusé',
        message: `Votre document "${doc.title}" a été refusé : ${reason.trim()}`,
        read: false,
        related_id: doc.id,
        related_type: 'document',
        created_at: new Date().toISOString(),
      })

      audit(auth.user.id, 'document.reject', doc.id, `Refus : ${reason.trim()}`)
      return ok(enrichDoc(doc), 'Document rejeté.')
    }
  }),

  // ── ACCESS GRANTS: GET /access-grants ──────────────────────────
  http.get(`${BASE}/access-grants`, async ({ request }) => {
    await sleep()
    const auth = requireAuth(request)
    if (auth.error) return auth.error

    let grants = store.accessGrants

    if (auth.user.role === 'employe') {
      // Employees see grants that concern them
      grants = grants.filter((g) => g.user_id === auth.user.id)
    } else if (auth.user.role === 'admin_dept') {
      // Admin dept sees grants for documents in their department
      grants = grants.filter((g) => {
        const doc = store.documents.find((d) => d.id === g.document_id)
        return doc && doc.department_id === auth.user.department_id
      })
    }
    // super_admin sees all

    const enriched = grants.map((g) => {
      const doc = store.documents.find((d) => d.id === g.document_id)
      const u = store.users.find((user) => user.id === g.user_id)
      const granter = store.users.find((user) => user.id === g.granted_by)
      return {
        ...g,
        document_title: doc?.title ?? 'Document inconnu',
        user_name: u?.name ?? 'Utilisateur',
        user_email: u?.email ?? '',
        granted_by_name: granter?.name ?? 'Admin',
      }
    })

    const departmentGrants = auth.user.role === 'employe'
      ? store.departmentAccessGrants
          .filter((g) => g.user_id === auth.user.id && new Date(g.expires_at).getTime() > Date.now())
          .map((g) => ({
            ...g,
            scope: 'department',
            document_id: null,
            document_title: `Documents du département ${store.departments.find((d) => d.id === g.department_id)?.name ?? ''}`,
            department_name: store.departments.find((d) => d.id === g.department_id)?.name ?? '',
            user_name: auth.user.name,
            granted_by_name: store.users.find((u) => u.id === g.granted_by)?.name ?? 'Super Administrateur',
          }))
      : []
    return ok([...enriched.map((grant) => ({ ...grant, scope: 'document' })), ...departmentGrants])
  }),

  // ── ACCESS GRANTS: POST /access-grants ─────────────────────────
  http.post(`${BASE}/access-grants`, async ({ request }) => {
    await sleep()
    const auth = requireAuth(request)
    if (auth.error) return auth.error

    if (auth.user.role === 'employe') {
      return err('Action non autorisée.', null, 403)
    }

    const body = await request.json().catch(() => ({}))
    const { document_id, user_id, permission = 'view', expires_at } = body

    if (!document_id || !user_id || !expires_at) {
      return err('Paramètres manquants.', {
        document_id: !document_id ? ['Le document est obligatoire.'] : undefined,
        user_id: !user_id ? ['L\'utilisateur est obligatoire.'] : undefined,
        expires_at: !expires_at ? ['La date d\'expiration est obligatoire.'] : undefined,
      })
    }

    const doc = store.documents.find((d) => d.id === parseInt(document_id, 10))
    if (!doc) return err('Document non trouvé.', null, 404)

    if (auth.user.role === 'admin_dept' && doc.department_id !== auth.user.department_id) {
      return err('Vous ne pouvez octroyer d\'accès que sur les documents de votre département.', null, 403)
    }

    const targetUser = store.users.find((u) => u.id === parseInt(user_id, 10))
    if (!targetUser) return err('Utilisateur non trouvé.', null, 404)

    const newGrant = {
      id: store.ids.accessGrant++,
      document_id: doc.id,
      user_id: targetUser.id,
      granted_by: auth.user.id,
      permission,
      expires_at: new Date(expires_at).toISOString(),
      created_at: new Date().toISOString(),
    }

    store.accessGrants.unshift(newGrant)

    // Notify target user
    store.notifications.unshift({
      id: store.ids.notification++,
      user_id: targetUser.id,
      type: 'access_granted',
      title: 'Nouvel accès accordé',
      message: `Un accès (${permission}) vous a été accordé sur "${doc.title}".`,
      read: false,
      related_id: doc.id,
      related_type: 'document',
      created_at: new Date().toISOString(),
    })

    audit(auth.user.id, 'access.grant', doc.id, `Accès accordé à ${targetUser.name} (${permission})`)

    return ok(newGrant, 'Accès temporaire accordé avec succès.', 201)
  }),

  // ── ACCESS GRANTS: PUT /access-grants/:id ──────────────────────
  http.put(`${BASE}/access-grants/:id`, async ({ request, params }) => {
    await sleep()
    const auth = requireAuth(request)
    if (auth.error) return auth.error

    if (auth.user.role === 'employe') {
      return err('Action non autorisée.', null, 403)
    }

    const id = parseInt(params.id, 10)
    const grant = store.accessGrants.find((g) => g.id === id)
    if (!grant) {
      return err('Accès non trouvé.', null, 404)
    }

    const body = await request.json().catch(() => ({}))
    const { expires_at, permission } = body

    if (expires_at) {
      grant.expires_at = new Date(expires_at).toISOString()
    }
    if (permission) {
      grant.permission = permission
    }

    audit(auth.user.id, 'access.extend', grant.document_id, `Accès prolongé jusqu'au ${grant.expires_at}`)
    return ok(grant, 'Accès prolongé avec succès.')
  }),

  // ── EXTENSION REQUESTS: POST /access-grants/:id/extend-request ─
  http.post(`${BASE}/access-grants/:id/extend-request`, async ({ request, params }) => {
    await sleep()
    const auth = requireAuth(request)
    if (auth.error) return auth.error

    const grantId = parseInt(params.id, 10)
    const body = await request.json().catch(() => ({}))
    const { days = 7, reason } = body

    if (!reason || !reason.trim()) {
      return err('Veuillez fournir un motif pour la demande de prolongation.', null, 422)
    }

    const grant = store.accessGrants.find((g) => g.id === grantId)
    if (!grant) return err('Accès introuvable.', null, 404)

    const doc = store.documents.find((d) => d.id === grant.document_id)

    const req = {
      id: store.ids.extensionRequest++,
      access_grant_id: grantId,
      document_id: grant.document_id,
      user_id: auth.user.id,
      requested_days: parseInt(days, 10),
      reason: reason.trim(),
      status: 'pending',
      created_at: new Date().toISOString(),
    }
    store.extensionRequests.unshift(req)

    // Notify admin
    const deptAdmin = store.users.find((u) => u.role === 'admin_dept' && u.department_id === auth.user.department_id)
    if (deptAdmin) {
      store.notifications.unshift({
        id: store.ids.notification++,
        user_id: deptAdmin.id,
        type: 'extension_request',
        title: 'Demande de prolongation d\'accès',
        message: `${auth.user.name} demande ${days} jours supplémentaires pour "${doc?.title || 'document'}"`,
        read: false,
        related_id: req.id,
        related_type: 'extension_request',
        created_at: new Date().toISOString(),
      })
    }

    audit(auth.user.id, 'access.extend_request', grant.document_id, `Demande de prolongation : ${reason.trim()}`)
    return ok(req, 'Demande de prolongation transmise à votre responsable.', 201)
  }),

  // ── DELETION REQUESTS: GET /deletion-requests ──────────────────
  http.get(`${BASE}/deletion-requests`, async ({ request }) => {
    await sleep()
    const auth = requireAuth(request)
    if (auth.error) return auth.error

    let list = store.deletionRequests
    if (auth.user.role === 'employe') {
      list = list.filter((r) => r.requester_id === auth.user.id)
    }

    const enriched = list.map((r) => {
      const doc = store.documents.find((d) => d.id === r.document_id)
      const user = store.users.find((u) => u.id === r.requester_id)
      return {
        ...r,
        document_title: doc?.title || 'Document',
        document_size: doc?.size,
        requester_name: user?.name || 'Collaborateur',
      }
    })
    return ok(enriched)
  }),

  // ── DOCUMENTS: PATCH /documents/:id (Modification / Déplacement) ──
  http.patch(`${BASE}/documents/:id`, async ({ request, params }) => {
    await sleep()
    const auth = requireAuth(request)
    if (auth.error) return auth.error

    const docId = parseInt(params.id, 10)
    const doc = store.documents.find((d) => d.id === docId)
    if (!doc) return err('Document non trouvé.', null, 404)

    const body = await request.json().catch(() => ({}))
    if (body.folder_id !== undefined) {
      const folder = store.folders.find((f) => f.id === body.folder_id)
      doc.folder_id = body.folder_id
      if (folder) {
        doc.department_id = folder.department_id
      }
    }
    if (body.title) doc.title = body.title
    if (body.description !== undefined) doc.description = body.description
    doc.updated_at = new Date().toISOString()

    audit(auth.user.id, 'document.update', doc.id, `Document mis à jour — ${doc.title}`)
    return ok(enrichDoc(doc), 'Document mis à jour avec succès.')
  }),

  // ── DOCUMENTS: DELETE /documents/:id (Mise en corbeille) ───────
  http.delete(`${BASE}/documents/:id`, async ({ request, params }) => {
    await sleep()
    const auth = requireAuth(request)
    if (auth.error) return auth.error

    const docId = parseInt(params.id, 10)
    const doc = store.documents.find((d) => d.id === docId)
    if (!doc) return err('Document non trouvé.', null, 404)

    // Verification droits
    if (auth.user.role === 'employe' && doc.owner_id !== auth.user.id) {
      return err('Vous ne pouvez mettre en corbeille que vos propres documents.', null, 403)
    }
    if (auth.user.role === 'admin_dept' && doc.department_id !== auth.user.department_id) {
      return err('Vous ne pouvez gérer que les documents de votre département.', null, 403)
    }

    doc.deleted_at = new Date().toISOString()
    doc.deleted_by = auth.user.id
    doc.updated_at = new Date().toISOString()

    audit(auth.user.id, 'document.delete', doc.id, `Document placé dans la corbeille — ${doc.title}`, {
      before_state: { title: doc.title, status: doc.status },
    })

    return ok(null, 'Document placé dans la corbeille.')
  }),

  // ── DELETION REQUESTS: POST /documents/:id/delete-request ──────
  http.post(`${BASE}/documents/:id/delete-request`, async ({ request, params }) => {
    await sleep()
    const auth = requireAuth(request)
    if (auth.error) return auth.error

    const docId = parseInt(params.id, 10)
    const doc = store.documents.find((d) => d.id === docId)
    if (!doc) return err('Document non trouvé.', null, 404)

    const body = await request.json().catch(() => ({}))
    const { reason } = body

    if (!reason || !reason.trim()) {
      return err('Le motif de suppression est obligatoire.', null, 422)
    }

    const req = {
      id: store.ids.deletionRequest++,
      document_id: docId,
      requester_id: auth.user.id,
      reason: reason.trim(),
      status: 'pending',
      decided_by: null,
      decided_at: null,
      created_at: new Date().toISOString(),
    }
    store.deletionRequests.unshift(req)

    // Notify admin
    const deptAdmin = store.users.find((u) => u.role === 'admin_dept' && u.department_id === doc.department_id)
    if (deptAdmin) {
      store.notifications.unshift({
        id: store.ids.notification++,
        user_id: deptAdmin.id,
        type: 'deletion_request',
        title: 'Demande de suppression',
        message: `${auth.user.name} demande la suppression de "${doc.title}"`,
        read: false,
        related_id: req.id,
        related_type: 'deletion_request',
        created_at: new Date().toISOString(),
      })
    }

    audit(auth.user.id, 'document.delete_request', doc.id, `Demande de suppression : ${reason.trim()}`)
    return ok(req, 'Demande de suppression transmise pour arbitrage.', 201)
  }),

  // ── ACCESS GRANTS: DELETE /access-grants/:id ───────────────────
  http.delete(`${BASE}/access-grants/:id`, async ({ request, params }) => {
    await sleep()
    const auth = requireAuth(request)
    if (auth.error) return auth.error

    if (auth.user.role === 'employe') {
      return err('Action non autorisée.', null, 403)
    }

    const id = parseInt(params.id, 10)
    const idx = store.accessGrants.findIndex((g) => g.id === id)
    if (idx === -1) {
      return err('Accès non trouvé.', null, 404)
    }

    const grant = store.accessGrants[idx]
    const doc = store.documents.find((d) => d.id === grant.document_id)

    if (auth.user.role === 'admin_dept' && doc && doc.department_id !== auth.user.department_id) {
      return err('Non autorisé.', null, 403)
    }

    store.accessGrants.splice(idx, 1)
    audit(auth.user.id, 'access.revoke', grant.document_id, `Accès révoqué pour l'utilisateur #${grant.user_id}`)

    return ok(null, 'Accès révoqué avec succès.')
  }),

  // ── NOTIFICATIONS: GET /notifications ──────────────────────────
  http.get(`${BASE}/notifications`, async ({ request }) => {
    await sleep()
    const auth = requireAuth(request)
    if (auth.error) return auth.error

    const userNotifications = store.notifications
      .filter((n) => n.user_id === auth.user.id)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))

    return ok(userNotifications)
  }),

  // ── NOTIFICATIONS: POST /notifications/read ────────────────────
  http.post(`${BASE}/notifications/read`, async ({ request }) => {
    await sleep()
    const auth = requireAuth(request)
    if (auth.error) return auth.error

    const body = await request.json().catch(() => ({}))
    const { id } = body

    if (id) {
      const notif = store.notifications.find((n) => n.id === id && n.user_id === auth.user.id)
      if (!notif) return err('Notification introuvable.', null, 404)
      notif.read = true
    } else {
      // Mark all as read for current user
      store.notifications
        .filter((n) => n.user_id === auth.user.id)
        .forEach((n) => { n.read = true })
    }

    return ok(null, 'Notifications mises à jour.')
  }),

  // ── CROSS-DEPT REQUESTS: GET /cross-dept-requests ──────────────
  http.get(`${BASE}/cross-dept-requests`, async ({ request }) => {
    await sleep()
    const auth = requireAuth(request)
    if (auth.error) return auth.error

    let reqs = store.crossDeptRequests

    if (auth.user.role === 'employe') {
      // Employees see requests they created
      reqs = reqs.filter((r) => r.requester_id === auth.user.id)
    } else if (auth.user.role === 'admin_dept') {
      // Admin dept sees requests made by members of their department OR targeting their department
      const deptUserIds = store.users.filter((u) => u.department_id === auth.user.department_id).map((u) => u.id)
      reqs = reqs.filter((r) => deptUserIds.includes(r.requester_id) || r.target_department_id === auth.user.department_id)
    }
    // super_admin sees all

    const enriched = reqs.map((r) => {
      const requester = store.users.find((u) => u.id === r.requester_id)
      const doc = store.documents.find((d) => d.id === r.document_id)
      const targetDept = store.departments.find((d) => d.id === r.target_department_id)
      const sourceDept = requester?.department_id ? store.departments.find((d) => d.id === requester.department_id) : null
      return {
        ...r,
        requester_name: requester?.name ?? '',
        requester_email: requester?.email ?? '',
        source_department_name: sourceDept?.name ?? '',
        target_department_name: targetDept?.name ?? '',
        scope: r.document_id ? 'document' : 'department',
        document_title: doc?.title ?? '',
      }
    })

    return ok(enriched)
  }),

  // ── CROSS-DEPT REQUESTS: POST /cross-dept-requests ─────────────
  http.post(`${BASE}/cross-dept-requests`, async ({ request }) => {
    await sleep()
    const auth = requireAuth(request)
    if (auth.error) return auth.error

    const body = await request.json().catch(() => ({}))
    const {
      scope = 'document',
      document_id,
      target_department_id,
      permission = 'view',
      duration_days = 7,
      reason,
    } = body
    const targetDepartmentId = parseInt(target_department_id, 10)
    if (!reason || !reason.trim()) return err('Le motif de la demande est obligatoire.')
    if (!auth.user.department_id || !targetDepartmentId || targetDepartmentId === auth.user.department_id) {
      return err('Le département cible doit être différent du vôtre.', null, 422)
    }
    const doc = scope === 'department'
      ? null
      : store.documents.find((d) => d.id === parseInt(document_id, 10))
    if (scope !== 'department' && !doc) return err('Document non trouvé.', null, 404)
    if (doc && doc.department_id !== targetDepartmentId) return err('Le département cible ne correspond pas au document.', null, 422)
    if (store.crossDeptRequests.some((item) =>
      item.requester_id === auth.user.id &&
      item.target_department_id === targetDepartmentId &&
      item.document_id === (doc?.id ?? null) &&
      item.status === 'pending'
    )) return err('Une demande est déjà en attente pour cette cible.', null, 409)

    const newReq = {
      id: store.ids.crossDeptRequest++,
      document_id: doc?.id ?? null,
      requester_id: auth.user.id,
      target_department_id: targetDepartmentId,
      permission,
      duration_days,
      reason: reason.trim(),
      status: 'pending',
      decided_by: null,
      decided_at: null,
      created_at: new Date().toISOString(),
    }

    store.crossDeptRequests.unshift(newReq)

    // Notify super_admin (business rule: super_admin approves/rejects cross-dept)
    const superAdmin = store.users.find((u) => u.role === 'super_admin')
    if (superAdmin) {
      store.notifications.unshift({
        id: store.ids.notification++,
        user_id: superAdmin.id,
        type: 'cross_dept_request',
        title: 'Demande inter-départementale',
        message: scope === 'department'
          ? `${auth.user.name} demande un accès temporaire au département ${store.departments.find((d) => d.id === targetDepartmentId)?.name}.`
          : `${auth.user.name} demande un accès à "${doc.title}"`,
        read: false,
        related_id: newReq.id,
        related_type: 'cross_dept_request',
        created_at: new Date().toISOString(),
      })
    }

    audit(auth.user.id, 'cross_dept.create', doc?.id ?? null, `Demande d'accès inter-département : ${reason.trim()}`)

    return ok(newReq, 'Demande envoyée au Super Administrateur.', 201)
  }),

  // ── CROSS-DEPT REQUESTS: POST /cross-dept-requests/:id/decide ──
  http.post(`${BASE}/cross-dept-requests/:id/decide`, async ({ request, params }) => {
    await sleep()
    const auth = requireAuth(request)
    if (auth.error) return auth.error

    // Only super_admin can decide cross-department requests
    if (auth.user.role !== 'super_admin') {
      return err('Seul le Super Administrateur peut valider les demandes inter-départementales.', null, 403)
    }

    const id = parseInt(params.id, 10)
    const reqItem = store.crossDeptRequests.find((r) => r.id === id)
    if (!reqItem) {
      return err('Demande introuvable.', null, 404)
    }

    const body = await request.json().catch(() => ({}))
    const { decision } = body // 'approved' or 'rejected'

    if (!['approved', 'rejected'].includes(decision)) {
      return err('Décision invalide. Doit être "approved" ou "rejected".', null, 422)
    }

    reqItem.status = decision
    reqItem.decided_by = auth.user.id
    reqItem.decided_at = new Date().toISOString()

    const doc = store.documents.find((d) => d.id === reqItem.document_id)

    if (decision === 'approved') {
      const expiresAt = new Date(Date.now() + (reqItem.duration_days || 14) * 86400e3).toISOString()
      if (reqItem.document_id) {
        store.accessGrants.unshift({
          id: store.ids.accessGrant++,
          document_id: reqItem.document_id,
          user_id: reqItem.requester_id,
          granted_by: auth.user.id,
          permission: reqItem.permission,
          expires_at: expiresAt,
          created_at: new Date().toISOString(),
        })
      } else {
        store.departmentAccessGrants.unshift({
          id: store.ids.departmentAccessGrant++,
          department_id: reqItem.target_department_id,
          user_id: reqItem.requester_id,
          granted_by: auth.user.id,
          permission: reqItem.permission,
          expires_at: expiresAt,
          created_at: new Date().toISOString(),
        })
      }

      store.notifications.unshift({
        id: store.ids.notification++,
        user_id: reqItem.requester_id,
        type: 'access_granted',
        title: 'Demande inter-départementale approuvée',
        message: reqItem.document_id
          ? `Votre demande d'accès à "${doc?.title ?? 'document'}" a été validée.`
          : `Votre demande d'accès temporaire au département ${store.departments.find((d) => d.id === reqItem.target_department_id)?.name} a été validée.`,
        read: false,
        related_id: reqItem.id,
        related_type: 'cross_dept_request',
        created_at: new Date().toISOString(),
      })

      audit(auth.user.id, 'cross_dept.approve', reqItem.document_id, `Demande inter-dép #${reqItem.id} approuvée`)
    } else {
      store.notifications.unshift({
        id: store.ids.notification++,
        user_id: reqItem.requester_id,
        type: 'cross_dept_rejected',
        title: 'Demande inter-départementale refusée',
        message: reqItem.document_id
          ? `Votre demande d'accès à "${doc?.title ?? 'document'}" a été refusée.`
          : 'Votre demande d’accès au département a été refusée.',
        read: false,
        related_id: reqItem.id,
        related_type: 'cross_dept_request',
        created_at: new Date().toISOString(),
      })

      audit(auth.user.id, 'cross_dept.reject', reqItem.document_id, `Demande inter-dép #${reqItem.id} rejetée`)
    }

    return ok(reqItem, `Demande ${decision === 'approved' ? 'approuvée' : 'rejetée'}.`)
  }),

  // ── USERS: GET /users ──────────────────────────────────────────
  http.get(`${BASE}/users`, async ({ request }) => {
    await sleep()
    const auth = requireAuth(request)
    if (auth.error) return auth.error

    let list = store.users
    if (auth.user.role === 'admin_dept') {
      list = list.filter((u) => u.department_id === auth.user.department_id)
    } else if (auth.user.role === 'employe') {
      // Employees only see their colleagues in same department
      list = list.filter((u) => u.department_id === auth.user.department_id)
    }

    return ok(list.map(safeUser))
  }),

  // ── USERS: POST /users ─────────────────────────────────────────
  http.post(`${BASE}/users`, async ({ request }) => {
    await sleep()
    const auth = requireAuth(request)
    if (auth.error) return auth.error

    if (auth.user.role === 'employe') {
      return err('Action non autorisée.', null, 403)
    }

    const body = await request.json().catch(() => ({}))
    const { email, name, role = 'employe', department_id, password = 'password' } = body

    if (!email || !name) {
      return err('Nom et email requis.', {
        email: !email ? ['L\'email est obligatoire.'] : undefined,
        name: !name ? ['Le nom est obligatoire.'] : undefined,
      })
    }

    if (store.users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
      return err('Cet email est déjà utilisé.', { email: ['Un utilisateur avec cet email existe déjà.'] })
    }

    // Role restrictions:
    // admin_dept can only create employees in their own department
    let targetDeptId = department_id
    let assignedRole = role
    if (auth.user.role === 'admin_dept') {
      assignedRole = 'employe'
      targetDeptId = auth.user.department_id
    }

    const newUser = {
      id: Math.max(...store.users.map((u) => u.id)) + 1,
      email: email.trim().toLowerCase(),
      name: name.trim(),
      role: assignedRole,
      department_id: targetDeptId ? parseInt(targetDeptId, 10) : null,
      password,
      active: true,
      created_at: new Date().toISOString(),
    }

    store.users.push(newUser)
    audit(auth.user.id, 'user.create', null, `Création utilisateur ${newUser.name} (${newUser.role})`)

    return ok(safeUser(newUser), 'Utilisateur créé avec succès.', 201)
  }),

  // ── USERS: PUT /users ──────────────────────────────────────────
  http.put(`${BASE}/users/:id`, async ({ request, params }) => {
    await sleep()
    const auth = requireAuth(request)
    if (auth.error) return auth.error

    const id = parseInt(params.id, 10)
    const userToUpdate = store.users.find((u) => u.id === id)
    if (!userToUpdate) {
      return err('Utilisateur introuvable.', null, 404)
    }

    if (auth.user.role === 'employe' && auth.user.id !== id) {
      return err('Action non autorisée.', null, 403)
    }

    if (auth.user.role === 'admin_dept' && userToUpdate.department_id !== auth.user.department_id) {
      return err('Action non autorisée hors département.', null, 403)
    }

    const body = await request.json().catch(() => ({}))
    const { name, active, department_id, role, password } = body

    if (name !== undefined) userToUpdate.name = name.trim()
    if (active !== undefined && auth.user.role !== 'employe') userToUpdate.active = Boolean(active)
    if (password) userToUpdate.password = password
    if (auth.user.role === 'super_admin') {
      if (department_id !== undefined) userToUpdate.department_id = department_id
      if (role !== undefined) userToUpdate.role = role
    }

    audit(auth.user.id, 'user.update', null, `Mise à jour utilisateur ${userToUpdate.name}`)
    return ok(safeUser(userToUpdate), 'Utilisateur mis à jour.')
  }),

  // ── DEPARTMENTS: GET /departments ──────────────────────────────
  http.get(`${BASE}/departments`, async ({ request }) => {
    await sleep()
    const auth = requireAuth(request)
    if (auth.error) return auth.error

    const depts = store.departments.map((d) => {
      const admin = store.users.find((u) => u.role === 'admin_dept' && u.department_id === d.id)
      const empCount = store.users.filter((u) => u.department_id === d.id).length
      const docCount = store.documents.filter((doc) => doc.department_id === d.id).length
      return {
        ...d,
        admin_name: admin?.name ?? 'Non assigné',
        admin_email: admin?.email ?? null,
        users_count: empCount,
        documents_count: docCount,
      }
    })

    return ok(depts)
  }),

  // ── DEPARTMENTS: POST /departments ─────────────────────────────
  http.post(`${BASE}/departments`, async ({ request }) => {
    await sleep()
    const auth = requireAuth(request)
    if (auth.error) return auth.error

    if (auth.user.role !== 'super_admin') {
      return err('Seul le Super Administrateur peut créer des départements.', null, 403)
    }

    const body = await request.json().catch(() => ({}))
    const { name, code } = body

    if (!name || !code) {
      return err('Nom et code de département requis.', {
        name: !name ? ['Le nom est requis.'] : undefined,
        code: !code ? ['Le code est requis.'] : undefined,
      })
    }

    const newDept = {
      id: Math.max(...store.departments.map((d) => d.id)) + 1,
      name: name.trim(),
      code: code.trim().toUpperCase(),
      created_at: new Date().toISOString(),
    }

    store.departments.push(newDept)
    audit(auth.user.id, 'department.create', null, `Création du département ${newDept.name}`)

    return ok(newDept, 'Département créé avec succès.', 201)
  }),

  // ── DEPARTMENTS: PUT /departments/:id ──────────────────────────
  http.put(`${BASE}/departments/:id`, async ({ request, params }) => {
    await sleep()
    const auth = requireAuth(request)
    if (auth.error) return auth.error

    if (auth.user.role !== 'super_admin') {
      return err('Seul le Super Administrateur peut modifier des départements.', null, 403)
    }

    const id = parseInt(params.id, 10)
    const dept = store.departments.find((d) => d.id === id)
    if (!dept) return err('Département introuvable.', null, 404)

    const body = await request.json().catch(() => ({}))
    const { name, code } = body

    if (name !== undefined) dept.name = name.trim()
    if (code !== undefined) dept.code = code.trim().toUpperCase()

    audit(auth.user.id, 'department.update', null, `Mise à jour département ${dept.name}`)
    return ok(dept, 'Département mis à jour avec succès.')
  }),

  // ── AUDIT: GET /audit ──────────────────────────────────────────
  http.get(`${BASE}/audit`, async ({ request }) => {
    await sleep()
    const auth = requireAuth(request)
    if (auth.error) return auth.error

    let entries = [...store.auditLog]

    if (auth.user.role === 'admin_dept') {
      // Admin dept sees audit entries for their department members or docs
      const deptUserIds = store.users.filter((u) => u.department_id === auth.user.department_id).map((u) => u.id)
      const deptDocIds = store.documents.filter((d) => d.department_id === auth.user.department_id).map((d) => d.id)
      entries = entries.filter((e) => deptUserIds.includes(e.user_id) || (e.document_id && deptDocIds.includes(e.document_id)))
    } else if (auth.user.role === 'employe') {
      // Employee sees entries concerning their own actions or documents
      entries = entries.filter((e) => e.user_id === auth.user.id || (e.document_id && store.documents.find((d) => d.id === e.document_id)?.owner_id === auth.user.id))
    }

    const enriched = entries
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .map((entry) => {
        const user = store.users.find((u) => u.id === entry.user_id)
        const doc = entry.document_id ? store.documents.find((d) => d.id === entry.document_id) : null
        const dept = user?.department_id ? store.departments.find((dep) => dep.id === user.department_id) : null
        return {
          ...entry,
          user_name: user?.name ?? 'Inconnu',
          user_email: user?.email ?? '',
          user_role: user?.role ?? '',
          department_id: user?.department_id ?? null,
          department_name: dept?.name ?? 'Direction Générale',
          document_title: doc?.title ?? null,
        }
      })

    return ok(enriched)
  }),

  // ── TRASH: POST /documents/:id/restore ────────────────────────────
  http.post(`${BASE}/documents/:id/restore`, async ({ request, params }) => {
    await sleep()
    const auth = requireAuth(request)
    if (auth.error) return auth.error

    const docId = parseInt(params.id, 10)
    const doc = store.documents.find((d) => d.id === docId)
    if (!doc) return err('Document non trouvé.', null, 404)

    if (auth.user.role === 'admin_dept' && doc.department_id !== auth.user.department_id) {
      return err('Vous ne pouvez restaurer que les documents de votre département.', null, 403)
    }

    doc.deleted_at = null
    doc.deleted_by = null
    doc.updated_at = new Date().toISOString()

    audit(auth.user.id, 'document.restore', doc.id, `Document restauré — ${doc.title}`, {
      after_state: { status: doc.status, title: doc.title },
    })

    return ok(enrichDoc(doc), 'Document restauré avec succès.')
  }),

  // ── TRASH: DELETE /documents/:id/permanent ────────────────────────
  http.delete(`${BASE}/documents/:id/permanent`, async ({ request, params }) => {
    await sleep()
    const auth = requireAuth(request)
    if (auth.error) return auth.error

    // Permanent delete only for admins (super_admin or admin_dept for their dept)
    if (auth.user.role !== 'super_admin' && auth.user.role !== 'admin_dept') {
      return err('Seuls les administrateurs peuvent supprimer définitivement un document.', null, 403)
    }

    const docId = parseInt(params.id, 10)
    const index = store.documents.findIndex((d) => d.id === docId)
    if (index === -1) return err('Document non trouvé.', null, 404)

    const doc = store.documents[index]
    if (auth.user.role === 'admin_dept' && doc.department_id !== auth.user.department_id) {
      return err('Action non autorisée sur un document d\'un autre département.', null, 403)
    }

    store.documents.splice(index, 1)

    // Remove associated versions, grants
    store.versions = store.versions.filter((v) => v.document_id !== docId)
    store.accessGrants = store.accessGrants.filter((g) => g.document_id !== docId)

    audit(auth.user.id, 'document.permanent_delete', null, `Suppression définitive — ${doc.title}`, {
      before_state: { title: doc.title, id: doc.id },
    })

    return ok(null, 'Document supprimé définitivement.')
  }),

  // ── PROFILE: PUT /profile ─────────────────────────────────────────
  http.put(`${BASE}/profile`, async ({ request }) => {
    await sleep()
    const auth = requireAuth(request)
    if (auth.error) return auth.error

    const body = await request.json().catch(() => ({}))
    const { name, email } = body

    if (!name || !email) {
      return err('Le nom et l\'adresse email sont requis.', {
        name: !name ? ['Le nom est requis.'] : undefined,
        email: !email ? ['L\'email est requis.'] : undefined,
      })
    }

    const targetUser = store.users.find((u) => u.id === auth.user.id)
    if (!targetUser) return err('Utilisateur introuvable.', null, 404)

    const prevEmail = targetUser.email
    targetUser.name = name.trim()
    targetUser.email = email.trim()

    audit(auth.user.id, 'profile.update', null, `Mise à jour des informations personnelles`, {
      before_state: { email: prevEmail },
      after_state: { name: targetUser.name, email: targetUser.email },
    })

    return ok(safeUser(targetUser), 'Profil mis à jour avec succès.')
  }),

  // ── SECURITY: PUT /profile/password ───────────────────────────────
  http.put(`${BASE}/profile/password`, async ({ request }) => {
    await sleep()
    const auth = requireAuth(request)
    if (auth.error) return auth.error

    const body = await request.json().catch(() => ({}))
    const { current_password, new_password } = body

    if (!current_password || !new_password) {
      return err('Veuillez renseigner le mot de passe actuel et le nouveau mot de passe.', null, 422)
    }

    const targetUser = store.users.find((u) => u.id === auth.user.id)
    if (!targetUser) return err('Utilisateur introuvable.', null, 404)

    if (targetUser.password !== current_password) {
      return err('Le mot de passe actuel est incorrect.', {
        current_password: ['Mot de passe actuel incorrect.'],
      }, 422)
    }

    targetUser.password = new_password

    audit(auth.user.id, 'security.password_change', null, 'Modification du mot de passe')

    return ok(null, 'Mot de passe modifié avec succès.')
  }),

  // ── SESSIONS: GET /profile/sessions ───────────────────────────────
  http.get(`${BASE}/profile/sessions`, async ({ request }) => {
    await sleep()
    const auth = requireAuth(request)
    if (auth.error) return auth.error

    let userSessions = store.activeSessions.filter((s) => s.user_id === auth.user.id)
    if (userSessions.length === 0) {
      userSessions = [
        {
          id: 'sess_curr_' + auth.user.id,
          token: 'active_token',
          user_id: auth.user.id,
          ip_address: '192.168.1.42',
          device: navigator.userAgent.includes('Mac') ? 'MacBook Pro — Chrome (macOS)' : 'PC Bureau — Chrome 120 (Windows 11)',
          is_current: true,
          last_active: new Date().toISOString(),
        },
      ]
      store.activeSessions.push(...userSessions)
    }

    return ok(userSessions)
  }),

  // ── SESSIONS: DELETE /profile/sessions/:id ─────────────────────────
  http.delete(`${BASE}/profile/sessions/:id`, async ({ request, params }) => {
    await sleep()
    const auth = requireAuth(request)
    if (auth.error) return auth.error

    const sessId = params.id
    const index = store.activeSessions.findIndex((s) => s.id === sessId && s.user_id === auth.user.id)
    if (index !== -1) {
      store.activeSessions.splice(index, 1)
    }

    audit(auth.user.id, 'security.session_revoke', null, `Session ${sessId} déconnectée`)

    return ok(null, 'Session déconnectée.')
  }),

  // ── SESSIONS: DELETE /profile/sessions ─────────────────────────────
  http.delete(`${BASE}/profile/sessions`, async ({ request }) => {
    await sleep()
    const auth = requireAuth(request)
    if (auth.error) return auth.error

    // Keep only the current session
    store.activeSessions = store.activeSessions.filter(
      (s) => s.user_id !== auth.user.id || s.is_current
    )

    audit(auth.user.id, 'security.sessions_revoke_all', null, 'Déconnexion de toutes les autres sessions')

    return ok(null, 'Toutes les autres sessions ont été déconnectées.')
  }),
]
