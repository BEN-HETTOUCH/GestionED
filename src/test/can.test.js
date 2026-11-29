import { describe, it, expect } from 'vitest'
import { can } from '@/utils/can'
import { ROLES } from '@/constants/roles'

describe('can() permission helper', () => {
  const superAdmin = { id: 1, role: ROLES.SUPER_ADMIN }
  const adminDept1 = { id: 2, role: ROLES.ADMIN_DEPT, department_id: 1 }
  const employee1 = { id: 4, role: ROLES.EMPLOYE, department_id: 1 }

  const docDept1 = { id: 101, department_id: 1, owner_id: 4 }
  const docDept2 = { id: 102, department_id: 2, owner_id: 5 }

  it('validates permissions for admin and super admin', () => {
    expect(can.validate(superAdmin)).toBe(true)
    expect(can.validate(adminDept1)).toBe(true)
    expect(can.validate(employee1)).toBe(false)
    expect(can.validate(null)).toBe(false)
  })

  it('allows delete only for super_admin or department admin of that department', () => {
    expect(can.deleteDocument(superAdmin, docDept1)).toBe(true)
    expect(can.deleteDocument(superAdmin, docDept2)).toBe(true)
    expect(can.deleteDocument(adminDept1, docDept1)).toBe(true)
    expect(can.deleteDocument(adminDept1, docDept2)).toBe(false)
    expect(can.deleteDocument(employee1, docDept1)).toBe(false)
  })

  it('allows edit for owner or employee with temporary active edit grant', () => {
    // Owner employee
    expect(can.editDocument(employee1, docDept1, [])).toBe(true)

    // Non-owner employee without grant
    expect(can.editDocument(employee1, docDept2, [])).toBe(false)

    // Non-owner with active grant
    const activeGrant = [
      {
        document_id: 102,
        user_id: 4,
        permission: 'edit',
        expires_at: new Date(Date.now() + 86400000).toISOString(),
      },
    ]
    expect(can.editDocument(employee1, docDept2, activeGrant)).toBe(true)

    // Non-owner with expired grant
    const expiredGrant = [
      {
        document_id: 102,
        user_id: 4,
        permission: 'edit',
        expires_at: new Date(Date.now() - 86400000).toISOString(),
      },
    ]
    expect(can.editDocument(employee1, docDept2, expiredGrant)).toBe(false)
  })

  it('checks createUser and manageDepartments permissions', () => {
    expect(can.manageDepartments(superAdmin)).toBe(true)
    expect(can.manageDepartments(adminDept1)).toBe(false)
    expect(can.manageDepartments(employee1)).toBe(false)

    expect(can.createUser(superAdmin)).toBe(true)
    expect(can.createUser(adminDept1)).toBe(true)
    expect(can.createUser(employee1)).toBe(false)
  })
})
