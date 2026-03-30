import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { DetailDrawer } from './DetailDrawer'
import type { EvidenceCell, Requirement, Vendor } from '../types'

const vendor: Vendor = { id: 'v1', name: 'Acme Corp' }

const requirement: Requirement = {
  id: 'r1',
  title: 'Tracing',
  description: 'Distributed tracing support',
  priority: 'high',
}

const cell: EvidenceCell = {
  vendor_id: 'v1',
  requirement_id: 'r1',
  score: 8,
  confidence: 'high',
  evidence_status: 'supported',
  summary: 'Full OpenTelemetry support with automatic instrumentation.',
  sources: [
    {
      url: 'https://example.com/docs',
      title: 'Docs',
      snippet: 'Supports OTEL.',
      retrieved_at: '2024-01-10T00:00:00Z',
    },
  ],
}

describe('DetailDrawer', () => {
  it('renders nothing when cell is missing', () => {
    const { container } = render(
      <DetailDrawer vendor={vendor} requirement={requirement} onClose={vi.fn()} />
    )
    expect(container.firstChild).toBeNull()
  })

  it('renders nothing when vendor is missing', () => {
    const { container } = render(
      <DetailDrawer requirement={requirement} cell={cell} onClose={vi.fn()} />
    )
    expect(container.firstChild).toBeNull()
  })

  it('renders nothing when requirement is missing', () => {
    const { container } = render(
      <DetailDrawer vendor={vendor} cell={cell} onClose={vi.fn()} />
    )
    expect(container.firstChild).toBeNull()
  })

  it('shows vendor name and requirement title', () => {
    render(
      <DetailDrawer vendor={vendor} requirement={requirement} cell={cell} onClose={vi.fn()} />
    )
    expect(screen.getByText('Acme Corp')).toBeInTheDocument()
    expect(screen.getByText('Tracing')).toBeInTheDocument()
  })

  it('displays the score and /10', () => {
    render(
      <DetailDrawer vendor={vendor} requirement={requirement} cell={cell} onClose={vi.fn()} />
    )
    expect(screen.getByText('8')).toBeInTheDocument()
    expect(screen.getByText('/10')).toBeInTheDocument()
  })

  it('shows "?" for unknown evidence status', () => {
    const unknownCell: EvidenceCell = { ...cell, score: null, evidence_status: 'unknown' }
    render(
      <DetailDrawer vendor={vendor} requirement={requirement} cell={unknownCell} onClose={vi.fn()} />
    )
    expect(screen.getByText('?')).toBeInTheDocument()
    expect(screen.queryByText('/10')).not.toBeInTheDocument()
  })

  it('displays the assessment summary', () => {
    render(
      <DetailDrawer vendor={vendor} requirement={requirement} cell={cell} onClose={vi.fn()} />
    )
    expect(screen.getByText('Full OpenTelemetry support with automatic instrumentation.')).toBeInTheDocument()
  })

  it('renders source links', () => {
    render(
      <DetailDrawer vendor={vendor} requirement={requirement} cell={cell} onClose={vi.fn()} />
    )
    expect(screen.getByRole('link', { name: /Docs/ })).toHaveAttribute('href', 'https://example.com/docs')
  })

  it('shows source count', () => {
    render(
      <DetailDrawer vendor={vendor} requirement={requirement} cell={cell} onClose={vi.fn()} />
    )
    expect(screen.getByText('Sources (1)')).toBeInTheDocument()
  })

  it('shows "No sources found." when sources is empty', () => {
    const noSources: EvidenceCell = { ...cell, sources: [] }
    render(
      <DetailDrawer vendor={vendor} requirement={requirement} cell={noSources} onClose={vi.fn()} />
    )
    expect(screen.getByText('No sources found.')).toBeInTheDocument()
  })

  it('calls onClose when close button is clicked', async () => {
    const onClose = vi.fn()
    render(
      <DetailDrawer vendor={vendor} requirement={requirement} cell={cell} onClose={onClose} />
    )
    await userEvent.click(screen.getByRole('button'))
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('calls onClose when overlay is clicked', async () => {
    const onClose = vi.fn()
    render(
      <DetailDrawer vendor={vendor} requirement={requirement} cell={cell} onClose={onClose} />
    )
    // The overlay is the first fixed div (bg-black/50)
    const overlay = document.querySelector('.bg-black\\/50') as HTMLElement
    await userEvent.click(overlay)
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('shows confidence badge', () => {
    render(
      <DetailDrawer vendor={vendor} requirement={requirement} cell={cell} onClose={vi.fn()} />
    )
    expect(screen.getByText('high confidence')).toBeInTheDocument()
  })
})
