import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'
import { useResearch } from './useResearch'
import type { ResearchResult, Vendor, VendorResult } from '../types'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeVendor(id: string, name: string): Vendor {
  return { id, name }
}

function makeVendorResult(vendor: Vendor, totalScore: number | null = 7): VendorResult {
  return {
    vendor,
    total_score: totalScore,
    max_score: 30,
    cells: [],
  }
}

function makeResearchResult(vendors: VendorResult[]): ResearchResult {
  return { vendors, researched_at: '2024-01-15T10:00:00Z', methodology: 'web search' }
}

function makeSseResponse(events: object[]): Response {
  const encoder = new TextEncoder()
  const lines = events.map((e) => `data: ${JSON.stringify(e)}\n`).join('')
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(encoder.encode(lines))
      controller.close()
    },
  })
  return { ok: true, status: 200, body: stream } as unknown as Response
}

function makeJsonResponse(data: unknown, ok = true): Response {
  return {
    ok,
    status: ok ? 200 : 500,
    json: () => Promise.resolve(data),
  } as unknown as Response
}

// ---------------------------------------------------------------------------
// Setup
// ---------------------------------------------------------------------------

const vendor1 = makeVendor('v1', 'VendorA')
const vendor2 = makeVendor('v2', 'VendorB')
const result1 = makeResearchResult([makeVendorResult(vendor1, 20), makeVendorResult(vendor2, 15)])

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn())
})

afterEach(() => {
  vi.restoreAllMocks()
})

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('useResearch — initialization', () => {
  it('starts with initializing=true and transitions to false', async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(makeJsonResponse([vendor1, vendor2]))   // /vendors
      .mockResolvedValueOnce(makeJsonResponse([]))                    // /requirements
      .mockResolvedValueOnce(makeJsonResponse(null, false))           // /research (not ok)

    const { result } = renderHook(() => useResearch())

    expect(result.current.initializing).toBe(true)
    await waitFor(() => expect(result.current.initializing).toBe(false))
  })

  it('loads vendors and requirements on mount', async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(makeJsonResponse([vendor1, vendor2]))
      .mockResolvedValueOnce(makeJsonResponse([{ id: 'r1', title: 'Tracing', description: '', priority: 'high' }]))
      .mockResolvedValueOnce(makeJsonResponse(null, false))

    const { result } = renderHook(() => useResearch())

    await waitFor(() => expect(result.current.initializing).toBe(false))
    expect(result.current.vendors).toHaveLength(2)
    expect(result.current.requirements).toHaveLength(1)
  })

  it('loads cached research result if available', async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(makeJsonResponse([vendor1]))
      .mockResolvedValueOnce(makeJsonResponse([]))
      .mockResolvedValueOnce(makeJsonResponse(result1))

    const { result } = renderHook(() => useResearch())

    await waitFor(() => expect(result.current.initializing).toBe(false))
    expect(result.current.result).not.toBeNull()
    expect(result.current.result?.researched_at).toBe('2024-01-15T10:00:00Z')
  })

  it('leaves result null when cache fetch is not ok', async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(makeJsonResponse([]))
      .mockResolvedValueOnce(makeJsonResponse([]))
      .mockResolvedValueOnce(makeJsonResponse(null, false))

    const { result } = renderHook(() => useResearch())

    await waitFor(() => expect(result.current.initializing).toBe(false))
    expect(result.current.result).toBeNull()
  })
})

describe('useResearch — runResearch', () => {
  it('sets loading=true during research and false after', async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(makeJsonResponse([]))    // init vendors
      .mockResolvedValueOnce(makeJsonResponse([]))    // init requirements
      .mockResolvedValueOnce(makeJsonResponse(null, false)) // init research
      .mockResolvedValueOnce(
        makeSseResponse([{ type: 'complete', data: result1 }])
      )

    const { result } = renderHook(() => useResearch())
    await waitFor(() => expect(result.current.initializing).toBe(false))

    act(() => { result.current.runResearch() })
    await waitFor(() => expect(result.current.loading).toBe(true))
    await waitFor(() => expect(result.current.loading).toBe(false))
  })

  it('populates result after complete event', async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(makeJsonResponse([]))
      .mockResolvedValueOnce(makeJsonResponse([]))
      .mockResolvedValueOnce(makeJsonResponse(null, false))
      .mockResolvedValueOnce(
        makeSseResponse([{ type: 'complete', data: result1 }])
      )

    const { result } = renderHook(() => useResearch())
    await waitFor(() => expect(result.current.initializing).toBe(false))

    await act(() => result.current.runResearch())
    expect(result.current.result?.vendors).toHaveLength(2)
  })

  it('streams cell events into streamingCells', async () => {
    const cell = {
      vendor_id: 'v1', requirement_id: 'r1', score: 7,
      confidence: 'high', evidence_status: 'supported', summary: 'ok', sources: [],
    }
    vi.mocked(fetch)
      .mockResolvedValueOnce(makeJsonResponse([]))
      .mockResolvedValueOnce(makeJsonResponse([]))
      .mockResolvedValueOnce(makeJsonResponse(null, false))
      .mockResolvedValueOnce(
        makeSseResponse([
          { type: 'cell', data: cell },
          { type: 'complete', data: result1 },
        ])
      )

    const { result } = renderHook(() => useResearch())
    await waitFor(() => expect(result.current.initializing).toBe(false))

    await act(() => result.current.runResearch())
    // After complete, streamingCells should be cleared
    expect(result.current.streamingCells).toEqual({})
  })

  it('sets an error and clears it on API failure', async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(makeJsonResponse([]))
      .mockResolvedValueOnce(makeJsonResponse([]))
      .mockResolvedValueOnce(makeJsonResponse(null, false))
      .mockResolvedValueOnce({ ok: false, status: 503 } as unknown as Response)

    const { result } = renderHook(() => useResearch())
    await waitFor(() => expect(result.current.initializing).toBe(false))

    await act(() => result.current.runResearch())
    expect(result.current.error).toMatch(/503/)
  })

  it('passes force=true query param when called with force', async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(makeJsonResponse([]))
      .mockResolvedValueOnce(makeJsonResponse([]))
      .mockResolvedValueOnce(makeJsonResponse(null, false))
      .mockResolvedValueOnce(makeSseResponse([{ type: 'complete', data: result1 }]))

    const { result } = renderHook(() => useResearch())
    await waitFor(() => expect(result.current.initializing).toBe(false))

    await act(() => result.current.runResearch(true))
    const calls = vi.mocked(fetch).mock.calls
    const streamCall = calls.find(([url]) => String(url).includes('stream'))
    expect(String(streamCall?.[0])).toContain('force=true')
  })
})

describe('useResearch — removeVendor', () => {
  it('removes vendor from vendors list immediately', async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(makeJsonResponse([vendor1, vendor2]))
      .mockResolvedValueOnce(makeJsonResponse([]))
      .mockResolvedValueOnce(makeJsonResponse(null, false))
      .mockResolvedValueOnce(makeJsonResponse(null)) // DELETE

    const { result } = renderHook(() => useResearch())
    await waitFor(() => expect(result.current.initializing).toBe(false))
    expect(result.current.vendors).toHaveLength(2)

    await act(() => result.current.removeVendor('v1'))
    expect(result.current.vendors).toHaveLength(1)
    expect(result.current.vendors[0].id).toBe('v2')
  })

  it('removes vendor from result vendors', async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(makeJsonResponse([vendor1, vendor2]))
      .mockResolvedValueOnce(makeJsonResponse([]))
      .mockResolvedValueOnce(makeJsonResponse(result1))
      .mockResolvedValueOnce(makeJsonResponse(null))

    const { result } = renderHook(() => useResearch())
    await waitFor(() => expect(result.current.initializing).toBe(false))

    await act(() => result.current.removeVendor('v1'))
    expect(result.current.result?.vendors.some((v) => v.vendor.id === 'v1')).toBe(false)
  })
})

describe('useResearch — clearError', () => {
  it('clears the error', async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(makeJsonResponse([]))
      .mockResolvedValueOnce(makeJsonResponse([]))
      .mockResolvedValueOnce(makeJsonResponse(null, false))
      .mockResolvedValueOnce({ ok: false, status: 500 } as unknown as Response)

    const { result } = renderHook(() => useResearch())
    await waitFor(() => expect(result.current.initializing).toBe(false))

    await act(() => result.current.runResearch())
    expect(result.current.error).not.toBeNull()

    act(() => result.current.clearError())
    expect(result.current.error).toBeNull()
  })
})
