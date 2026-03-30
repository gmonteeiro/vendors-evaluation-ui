import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Header } from './Header'

describe('Header', () => {
  it('renders the app title', () => {
    render(<Header onRun={vi.fn()} onRefresh={vi.fn()} loading={false} />)
    expect(screen.getByText('LLM Observability — Vendor Evaluation')).toBeInTheDocument()
  })

  it('shows "Run research" button when no researchedAt', () => {
    render(<Header onRun={vi.fn()} onRefresh={vi.fn()} loading={false} />)
    expect(screen.getByRole('button', { name: 'Run research' })).toBeInTheDocument()
  })

  it('shows "Recalculate" button when researchedAt is provided', () => {
    render(
      <Header onRun={vi.fn()} onRefresh={vi.fn()} loading={false} researchedAt="2024-01-15T10:00:00Z" />
    )
    expect(screen.getByRole('button', { name: 'Recalculate' })).toBeInTheDocument()
  })

  it('shows "Researching…" when loading', () => {
    render(<Header onRun={vi.fn()} onRefresh={vi.fn()} loading={true} />)
    expect(screen.getByRole('button', { name: 'Researching…' })).toBeInTheDocument()
  })

  it('disables the button while loading', () => {
    render(<Header onRun={vi.fn()} onRefresh={vi.fn()} loading={true} />)
    expect(screen.getByRole('button')).toBeDisabled()
  })

  it('calls onRun when no researchedAt and button is clicked', async () => {
    const onRun = vi.fn()
    render(<Header onRun={onRun} onRefresh={vi.fn()} loading={false} />)
    await userEvent.click(screen.getByRole('button'))
    expect(onRun).toHaveBeenCalledOnce()
  })

  it('calls onRefresh when researchedAt is set and button is clicked', async () => {
    const onRefresh = vi.fn()
    render(
      <Header onRun={vi.fn()} onRefresh={onRefresh} loading={false} researchedAt="2024-01-15T10:00:00Z" />
    )
    await userEvent.click(screen.getByRole('button'))
    expect(onRefresh).toHaveBeenCalledOnce()
  })

  it('displays the last researched timestamp', () => {
    render(
      <Header onRun={vi.fn()} onRefresh={vi.fn()} loading={false} researchedAt="2024-01-15T10:00:00Z" />
    )
    expect(screen.getByText(/Last researched:/)).toBeInTheDocument()
  })

  it('does not display timestamp when researchedAt is absent', () => {
    render(<Header onRun={vi.fn()} onRefresh={vi.fn()} loading={false} />)
    expect(screen.queryByText(/Last researched:/)).not.toBeInTheDocument()
  })
})
