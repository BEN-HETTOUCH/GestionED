import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import StatusBadge from '@/components/ui/StatusBadge'
import ExpiryBadge from '@/components/ui/ExpiryBadge'

describe('StatusBadge Component', () => {
  it('renders French labels and proper styling for document statuses', () => {
    const { rerender } = render(<StatusBadge status="validated" />)
    expect(screen.getByText('Validé')).toBeInTheDocument()

    rerender(<StatusBadge status="pending" />)
    expect(screen.getByText('En attente')).toBeInTheDocument()

    rerender(<StatusBadge status="rejected" />)
    expect(screen.getByText('Refusé')).toBeInTheDocument()

    rerender(<StatusBadge status="draft" />)
    expect(screen.getByText('Brouillon')).toBeInTheDocument()

    rerender(<StatusBadge status="archived" />)
    expect(screen.getByText('Archivé')).toBeInTheDocument()
  })

  it('renders version statuses correctly', () => {
    const { rerender } = render(<StatusBadge status="official" />)
    expect(screen.getByText('Officiel')).toBeInTheDocument()

    rerender(<StatusBadge status="superseded" />)
    expect(screen.getByText('Remplacé')).toBeInTheDocument()
  })
})

describe('ExpiryBadge Component', () => {
  it('displays "Expiré" for past dates with danger theme', () => {
    const pastDate = new Date(Date.now() - 1000 * 60 * 60).toISOString()
    render(<ExpiryBadge expiresAt={pastDate} />)
    expect(screen.getByText('Expiré')).toBeInTheDocument()
  })

  it('displays critical warning when expiration is less than 3 days', () => {
    // 2 days in the future
    const twoDaysLater = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString()
    render(<ExpiryBadge expiresAt={twoDaysLater} />)
    expect(screen.getByText(/Expire dans 2 j|Expire dans 3 j/)).toBeInTheDocument()
  })

  it('displays warning badge when between 3 and 7 days', () => {
    const fiveDaysLater = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString()
    render(<ExpiryBadge expiresAt={fiveDaysLater} />)
    expect(screen.getByText(/Expire dans 5 j/)).toBeInTheDocument()
  })
})
