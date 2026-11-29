import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import Login from '@/pages/auth/Login'
import { ThemeProvider } from '@/context/ThemeContext'

// Mock useAuth
const mockLogin = vi.fn()
vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    login: mockLogin,
    user: null,
  }),
}))

function renderLogin() {
  return render(
    <ThemeProvider>
      <MemoryRouter>
        <Login />
      </MemoryRouter>
    </ThemeProvider>
  )
}

describe('Login Form Validation', () => {
  it('renders email and password inputs with proper labels', () => {
    const { container } = renderLogin()

    const emailInput = container.querySelector('#email')
    const passwordInput = container.querySelector('#password')

    expect(emailInput).toBeInTheDocument()
    expect(passwordInput).toBeInTheDocument()
    expect(screen.getByText('Adresse email professionnelle')).toBeInTheDocument()
    expect(screen.getByText('Mot de passe')).toBeInTheDocument()
  })

  it('shows validation errors when submitting empty form', async () => {
    const { container } = renderLogin()

    const emailInput = container.querySelector('#email')
    const passwordInput = container.querySelector('#password')
    const submitBtn = screen.getByRole('button', { name: /Se connecter/i })

    // Clear default values
    fireEvent.change(emailInput, { target: { value: '' } })
    fireEvent.change(passwordInput, { target: { value: '' } })

    fireEvent.click(submitBtn)

    await waitFor(() => {
      expect(screen.getByText("L'adresse email est requise")).toBeInTheDocument()
      expect(screen.getByText('Le mot de passe est requis')).toBeInTheDocument()
    })
    expect(mockLogin).not.toHaveBeenCalled()
  })

  it('shows error on invalid email format', async () => {
    const { container } = renderLogin()

    const user = userEvent.setup()
    const emailInput = container.querySelector('#email')
    const passwordInput = container.querySelector('#password')
    const submitBtn = screen.getByRole('button', { name: /Se connecter/i })

    await user.type(emailInput, 'invalid-email-address')
    await user.type(passwordInput, 'password123')
    await user.click(submitBtn)

    await waitFor(() => {
      expect(screen.getByText("Format d'adresse email invalide")).toBeInTheDocument()
    })
    expect(mockLogin).not.toHaveBeenCalled()
  })
})
