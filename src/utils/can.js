/**
 * utils/can.js
 * Frontend permission helpers to hide/show UI based on user role and context.
 *
 * Roles:
 * - super_admin: does everything, creates departments & admins, sees all documents,
 *   validates uploads of department admins, approves/rejects cross-department requests, sees global audit.
 * - admin_dept: manages ONLY their department: creates employees, validates employees' documents,
 *   grants TEMPORARY access to employees, gets notified on modifications.
 * - employe: uploads documents (pending validation), sees only documents granted to them,
 *   edits only with temporary permission.
 */
import { ROLES } from '@/constants/roles'

export const can = {
  // Validate documents or versions
  validate(user) {
    if (!user) return false
    return user.role === ROLES.SUPER_ADMIN || user.role === ROLES.ADMIN_DEPT
  },

  // Grant temporary access to employees
  grantAccess(user) {
    if (!user) return false
    return user.role === ROLES.SUPER_ADMIN || user.role === ROLES.ADMIN_DEPT
  },

  // Delete document
  deleteDocument(user, document) {
    if (!user) return false
    if (user.role === ROLES.SUPER_ADMIN) return true
    if (user.role === ROLES.ADMIN_DEPT && document?.department_id === user.department_id) return true
    return false
  },

  // Edit document
  editDocument(user, document, accessGrants = []) {
    if (!user || !document) return false
    if (user.role === ROLES.SUPER_ADMIN) return true
    if (user.role === ROLES.ADMIN_DEPT && document.department_id === user.department_id) return true

    // Employee can edit if they have a non-expired 'edit' grant or own the document
    if (user.role === ROLES.EMPLOYE) {
      if (document.owner_id === user.id) return true
      const now = Date.now()
      return accessGrants.some(
        (g) =>
          g.document_id === document.id &&
          g.user_id === user.id &&
          g.permission === 'edit' &&
          (!g.expires_at || new Date(g.expires_at).getTime() > now)
      )
    }

    return false
  },

  // Create users
  createUser(user) {
    if (!user) return false
    return user.role === ROLES.SUPER_ADMIN || user.role === ROLES.ADMIN_DEPT
  },

  // Manage departments
  manageDepartments(user) {
    if (!user) return false
    return user.role === ROLES.SUPER_ADMIN
  },

  // Decide cross-department requests
  decideCrossDept(user) {
    if (!user) return false
    return user.role === ROLES.SUPER_ADMIN
  },

  // Request cross-department access
  requestCrossDept(user) {
    if (!user) return false
    return user.role === ROLES.ADMIN_DEPT || user.role === ROLES.EMPLOYE
  },

  // View global audit log
  viewAudit(user) {
    if (!user) return false
    return user.role === ROLES.SUPER_ADMIN
  },

  // View department employees
  viewEmployees(user) {
    if (!user) return false
    return user.role === ROLES.SUPER_ADMIN || user.role === ROLES.ADMIN_DEPT
  },
}
