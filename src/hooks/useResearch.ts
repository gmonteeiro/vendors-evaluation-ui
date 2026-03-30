import { useState, useEffect } from 'react'
import type { EvidenceCell, ResearchResult, Vendor, VendorResult } from '../types'
import { readSSEStream } from '../utils/readSSEStream'

const API = '/api'

type RunSSEEvent =
  | { type: 'cell'; data: EvidenceCell }
  | { type: 'vendor_complete'; data: VendorResult }
  | { type: 'complete'; data: ResearchResult }
  | { type: 'error'; message: string }

type VendorSSEEvent =
  | { type: 'cell'; data: EvidenceCell }
  | { type: 'vendor_complete'; data: VendorResult }
  | { type: 'complete'; data: VendorResult }
  | { type: 'vendor_added'; data: Vendor }
  | { type: 'error'; message: string }

export function useResearch() {
  const [vendors, setVendors] = useState<Vendor[]>([])
  const [requirements, setRequirements] = useState([])
  const [result, setResult] = useState<ResearchResult | null>(null)
  const [streamingCells, setStreamingCells] = useState<Record<string, EvidenceCell>>({})
  const [streamingVendors, setStreamingVendors] = useState<Record<string, VendorResult>>({})
  const [loading, setLoading] = useState(false)
  const [initializing, setInitializing] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [addVendorLoading, setAddVendorLoading] = useState(false)
  const [addVendorError, setAddVendorError] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([
      fetch(`${API}/vendors`).then((r) => r.json()).then(setVendors),
      fetch(`${API}/requirements`).then((r) => r.json()).then(setRequirements),
      fetch(`${API}/research`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data: ResearchResult | null) => { if (data) setResult(data) }),
    ]).finally(() => setInitializing(false))
  }, [])

  function clearStreamingForVendor(vendorId: string) {
    setStreamingCells((prev) => {
      const next = { ...prev }
      Object.keys(next).forEach((k) => { if (k.startsWith(`${vendorId}:`)) delete next[k] })
      return next
    })
    setStreamingVendors((prev) => { const next = { ...prev }; delete next[vendorId]; return next })
  }

  function setErrorWithTimeout(message: string) {
    setError(message)
    setTimeout(() => setError(null), 6000)
  }

  async function runResearch(force = false) {
    setLoading(true)
    setError(null)
    setResult(null)
    setStreamingCells({})
    setStreamingVendors({})

    try {
      const res = await fetch(`${API}/research/stream${force ? '?force=true' : ''}`, { method: 'POST' })
      if (!res.ok) throw new Error(`API error ${res.status}`)

      for await (const event of readSSEStream<RunSSEEvent>(res)) {
        if (event.type === 'cell') {
          const cell = event.data
          setStreamingCells((prev) => ({ ...prev, [`${cell.vendor_id}:${cell.requirement_id}`]: cell }))
        } else if (event.type === 'vendor_complete') {
          setStreamingVendors((prev) => ({ ...prev, [event.data.vendor.id]: event.data }))
        } else if (event.type === 'complete') {
          setResult(event.data)
          setStreamingCells({})
          setStreamingVendors({})
        } else if (event.type === 'error') {
          throw new Error(event.message)
        }
      }
    } catch (e) {
      setStreamingCells({})
      setStreamingVendors({})
      setErrorWithTimeout(e instanceof Error ? e.message : String(e))
    } finally {
      setLoading(false)
    }
  }

  async function recalculateVendor(vendorId: string) {
    setResult((prev) => {
      if (!prev) return prev
      return {
        ...prev,
        vendors: prev.vendors.map((v) =>
          v.vendor.id === vendorId ? { ...v, cells: [], total_score: null, max_score: null } : v
        ),
      }
    })
    clearStreamingForVendor(vendorId)

    try {
      const res = await fetch(`${API}/research/vendor/${vendorId}/stream`, { method: 'POST' })
      if (!res.ok) throw new Error(`API error ${res.status}`)

      for await (const event of readSSEStream<VendorSSEEvent>(res)) {
        if (event.type === 'cell') {
          const cell = event.data
          setStreamingCells((prev) => ({ ...prev, [`${cell.vendor_id}:${cell.requirement_id}`]: cell }))
        } else if (event.type === 'vendor_complete') {
          setStreamingVendors((prev) => ({ ...prev, [event.data.vendor.id]: event.data }))
        } else if (event.type === 'complete') {
          const vr = event.data
          setResult((prev) => {
            if (!prev) return prev
            const updated = [...prev.vendors.filter((v) => v.vendor.id !== vr.vendor.id), vr]
              .sort((a, b) => (b.total_score ?? 0) - (a.total_score ?? 0))
            return { ...prev, vendors: updated }
          })
          clearStreamingForVendor(vr.vendor.id)
        } else if (event.type === 'error') {
          throw new Error(event.message)
        }
      }
    } catch (e) {
      setErrorWithTimeout(e instanceof Error ? e.message : String(e))
    }
  }

  async function removeVendor(vendorId: string) {
    setVendors((prev) => prev.filter((v) => v.id !== vendorId))
    setResult((prev) => {
      if (!prev) return prev
      return { ...prev, vendors: prev.vendors.filter((v) => v.vendor.id !== vendorId) }
    })
    clearStreamingForVendor(vendorId)
    await fetch(`${API}/research/vendor/${vendorId}`, { method: 'DELETE' })
  }

  async function addVendor(name: string) {
    setAddVendorLoading(true)
    setAddVendorError(null)

    try {
      const res = await fetch(`${API}/research/vendor/add/stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      })
      if (!res.ok) throw new Error(`API error ${res.status}`)

      for await (const event of readSSEStream<VendorSSEEvent>(res)) {
        if (event.type === 'vendor_added') {
          setVendors((prev) => {
            if (prev.some((v) => v.id === event.data.id)) return prev
            return [...prev, event.data]
          })
        } else if (event.type === 'cell') {
          const cell = event.data
          setStreamingCells((prev) => ({ ...prev, [`${cell.vendor_id}:${cell.requirement_id}`]: cell }))
        } else if (event.type === 'vendor_complete') {
          setStreamingVendors((prev) => ({ ...prev, [event.data.vendor.id]: event.data }))
        } else if (event.type === 'complete') {
          const vr = event.data
          setResult((prev) => {
            if (!prev) return prev
            const existing = prev.vendors.filter((v) => v.vendor.id !== vr.vendor.id)
            const updated = [...existing, vr].sort((a, b) => (b.total_score ?? 0) - (a.total_score ?? 0))
            return { ...prev, vendors: updated }
          })
          clearStreamingForVendor(vr.vendor.id)
        } else if (event.type === 'error') {
          throw new Error(event.message)
        }
      }
    } catch (e) {
      setAddVendorError(e instanceof Error ? e.message : String(e))
      setTimeout(() => setAddVendorError(null), 6000)
    } finally {
      setAddVendorLoading(false)
    }
  }

  return {
    vendors,
    requirements,
    result,
    streamingCells,
    streamingVendors,
    loading,
    initializing,
    error,
    clearError: () => setError(null),
    addVendorLoading,
    addVendorError,
    runResearch,
    recalculateVendor,
    removeVendor,
    addVendor,
  }
}
