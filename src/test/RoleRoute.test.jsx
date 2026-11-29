import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import RoleRoute from '@/routes/RoleRoute'
import { ROLES } from '@/constants/roles'

// Mock useAuth
vi.mock('@/hooks/useAuth', () => ({
  useAuth: vi.fn(),
}))

import { useAuth } from '@/hooks/useAuth'

describe('RoleRoute Component', () => {
  it('redirects to /403 when user does not have allowed role', () => {
    useAuth.mockReturnValue({
      user: { id: 4, role: ROLES.EMPLOYE },
      loading: false,
    })

    render(
      <MemoryRouter initialEntries={['/admin-only']}>
        <Routes>
          <Route element={<RoleRoute allowedRoles={[ROLES.SUPER_ADMIN]} />}>
            <Route path="/admin-only" element={<div>Contenu Secret</div>} />
          </Route>
          <Route path="/403" element={<div>Accès Refusé 403</div>} />
        </Routes>
      </MemoryRouter>
    )

    expect(screen.queryByText('Contenu Secret')).not.toBeInTheDocument()
    expect(screen.getByText('Accès Refusé 403')).toBeInTheDocument()
  })

  it('renders child outlet when user role is allowed', () => {
    useAuth.mockReturnValue({
      user: { id: 1, role: ROLES.SUPER_ADMIN },
      loading: false,
    })

    render(
      <MemoryRouter initialEntries={['/admin-only']}>
        <Routes>
          <Route element={<RoleRoute allowedRoles={[ROLES.SUPER_ADMIN]} />}>
            <Route path="/admin-only" element={<div>Contenu Secret</div>} />
          </Route>
          <Route path="/403" element={<div>Accès Refusé 403</div>} />
        </Routes>
      </MemoryRouter>
    )

    expect(screen.getByText('Contenu Secret')).toBeInTheDocument()
    expect(screen.queryByText('Accès Refusé 403')).not.toBeInTheDocument()
  })
})
