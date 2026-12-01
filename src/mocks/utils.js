/**
 * src/mocks/utils.js
 * Shared helpers for all MSW handlers.
 */
import { HttpResponse } from 'msw'
import { store } from './db'

export const BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1'

/** Artificial network delay 300–600 ms */
export const sleep = () =>
  new Promise((r) => setTimeout(r, 300 + Math.random() * 300))

/** Success response */
export const ok = (data, message = 'OK', status = 200) =>
  HttpResponse.json({ data, message, errors: null }, { status })

/** Error response */
export const err = (message, errors = null, status = 422) =>
  HttpResponse.json({ data: null, message, errors }, { status })

/** Strip password from user */
export const safeUser = (u) => {
  if (!u) return null
  const { password: _, ...rest } = u
  return {
    ...rest,
    department_name:
      store.departments.find((d) => d.id === rest.department_id)?.name ?? null,
  }
}

/** Extract authenticated user from Authorization header */
export function getAuth(request) {
  const h = request.headers.get('Authorization') ?? ''
  if (!h.startsWith('Bearer ')) return null
  const token = h.slice(7)
  const userId = store.sessions.get(token)
  if (!userId) return null
  return store.users.find((u) => u.id === userId) ?? null
}

/** Returns { user } or { error: HttpResponse } */
export function requireAuth(request) {
  const user = getAuth(request)
  if (!user) return { error: err('Non authentifié.', null, 401) }
  return { user }
}

/** Paginate an array; reads page & per_page from URLSearchParams */
export function paginate(arr, sp) {
  const page    = Math.max(1, parseInt(sp.get('page') ?? '1', 10))
  const perPage = Math.max(1, parseInt(sp.get('per_page') ?? '15', 10))
  const total   = arr.length
  const items   = arr.slice((page - 1) * perPage, page * perPage)
  return ok({ items, meta: { total, page, per_page: perPage, last_page: Math.max(1, Math.ceil(total / perPage)) } })
}

/** Filter documents the user is allowed to see */
export function visibleDocs(user) {
  const docs = store.documents.filter((d) => !d.deleted_at)
  if (user.role === 'super_admin') return docs
  if (user.role === 'admin_dept')  return docs.filter((d) => d.department_id === user.department_id)

  // employe: own docs + granted (non-expired)
  const now = Date.now()
  const grantedIds = store.accessGrants
    .filter((g) => g.user_id === user.id && (!g.expires_at || new Date(g.expires_at).getTime() > now))
    .map((g) => g.document_id)
  const grantedDepartments = store.departmentAccessGrants
    .filter((g) => g.user_id === user.id && new Date(g.expires_at).getTime() > now)
    .map((g) => g.department_id)
  return docs.filter((d) =>
    d.owner_id === user.id || grantedIds.includes(d.id) || grantedDepartments.includes(d.department_id)
  )
}

/** Enrich document with owner, folder names */
export function enrichDoc(doc) {
  const owner  = store.users.find((u) => u.id === doc.owner_id)
  const folder = store.folders.find((f) => f.id === doc.folder_id)
  const dept   = store.departments.find((d) => d.id === doc.department_id)
  const vers   = store.versions
    .filter((v) => v.document_id === doc.id)
    .sort((a, b) => b.version_number - a.version_number)
  return {
    ...doc,
    owner_name: owner?.name ?? '',
    folder_name: folder?.name ?? '',
    department_name: dept?.name ?? '',
    version_count: vers.length,
    latest_version: vers[0] ?? null,
  }
}

/** Add an audit log entry */
export function audit(userId, action, documentId, details, extra = {}) {
  const document = store.documents.find((item) => item.id === documentId)
  store.auditLog.push({
    id: store.ids.auditLog++,
    user_id: userId,
    action,
    document_id: documentId ?? null,
    document_title: document?.title ?? null,
    details,
    ip_address: extra.ip_address || '192.168.1.' + Math.floor(10 + Math.random() * 80),
    user_agent: extra.user_agent || navigator.userAgent || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
    before_state: extra.before_state || null,
    after_state: extra.after_state || null,
    created_at: new Date().toISOString(),
  })
}
