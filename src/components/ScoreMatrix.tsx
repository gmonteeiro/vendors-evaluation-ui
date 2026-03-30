import { useState, useEffect, useRef, Fragment, type KeyboardEvent } from 'react'
import type { EvidenceCell, Requirement, ResearchResult, Vendor, VendorResult } from '../types'
import {
  scoreColorClass,
  scoreBorderClass,
  confidenceDotClass,
  priorityTextClass,
  PRIORITY_WEIGHTS,
} from '../utils/scores'

interface ScoreBarProps {
  score: number
  maxScore: number
}

function ScoreBar({ score, maxScore }: ScoreBarProps) {
  const pct = Math.round((score / maxScore) * 100)
  const color = pct >= 70 ? 'bg-emerald-500' : pct >= 40 ? 'bg-yellow-500' : 'bg-red-500'
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 bg-gray-700 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs text-gray-300 w-10 text-right font-mono">
        {score}/{maxScore}
      </span>
    </div>
  )
}

function CellSkeleton() {
  return (
    <td className="py-3 px-3 text-center">
      <div className="w-full rounded px-2 py-2 bg-gray-800 animate-pulse h-9" />
    </td>
  )
}

interface ExpandedRowProps {
  vr: VendorResult
  requirements: Requirement[]
  onCellClick: (vendor: Vendor, requirement: Requirement, cell: EvidenceCell) => void
  colSpan: number
}

function ExpandedRow({ vr, requirements, onCellClick, colSpan }: ExpandedRowProps) {
  const cellMap = Object.fromEntries(vr.cells.map((c) => [c.requirement_id, c]))

  return (
    <tr className="border-b border-gray-700 bg-gray-900">
      <td colSpan={colSpan} className="px-4 py-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {requirements.map((req) => {
            const cell = cellMap[req.id]
            if (!cell) return null
            return (
              <button
                key={req.id}
                onClick={() => onCellClick(vr.vendor, req, cell)}
                className={`text-left rounded border ${scoreBorderClass(cell.score)} bg-gray-800 hover:bg-gray-700 p-3 transition-colors cursor-pointer`}
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <span className="text-xs font-medium text-gray-200 leading-snug">{req.title}</span>
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="text-sm font-mono font-bold text-white">{cell.score ?? '?'}</span>
                    <span className={`w-1.5 h-1.5 rounded-full ${confidenceDotClass(cell.confidence)}`} />
                  </div>
                </div>
                <p className="text-xs text-gray-400 line-clamp-2">{cell.summary}</p>
                <div className="flex items-center justify-between mt-2">
                  <span className={`text-xs ${priorityTextClass(req.priority)}`}>{req.priority}</span>
                  <span className="text-xs text-gray-500">
                    {cell.sources.length} source{cell.sources.length !== 1 ? 's' : ''}
                  </span>
                </div>
              </button>
            )
          })}
        </div>
      </td>
    </tr>
  )
}

interface ScoreMatrixProps {
  data: ResearchResult | null
  vendors: Vendor[]
  requirements: Requirement[]
  streamingCells?: Record<string, EvidenceCell>
  streamingVendors?: Record<string, VendorResult>
  onCellClick: (vendor: Vendor, requirement: Requirement, cell: EvidenceCell) => void
  onAddVendor: (name: string) => void
  addVendorLoading?: boolean
  addVendorError?: string | null
  onRecalculate: (vendorId: string) => void
  onRemove: (vendorId: string) => void
}

export function ScoreMatrix({
  data,
  vendors,
  requirements,
  streamingCells = {},
  streamingVendors = {},
  onCellClick,
  onAddVendor,
  addVendorLoading = false,
  addVendorError = null,
  onRecalculate,
  onRemove,
}: ScoreMatrixProps) {
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set())
  const [showInput, setShowInput] = useState(false)
  const [inputValue, setInputValue] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  // Close input on success; re-focus on error
  useEffect(() => {
    if (!addVendorLoading) {
      if (addVendorError) {
        inputRef.current?.focus()
      } else if (showInput) {
        setShowInput(false)
        setInputValue('')
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [addVendorLoading])

  function handleSubmit() {
    const name = inputValue.trim()
    if (!name) return
    onAddVendor(name)
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') handleSubmit()
    if (e.key === 'Escape') { setShowInput(false); setInputValue('') }
  }

  function toggleExpanded(id: string) {
    setExpandedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) { next.delete(id) } else { next.add(id) }
      return next
    })
  }

  function streamingScore(vendorId: string): number {
    if (streamingVendors[vendorId]) return streamingVendors[vendorId].total_score ?? 0
    return requirements.reduce((sum, req) => {
      const cell = streamingCells[`${vendorId}:${req.id}`]
      if (!cell || cell.score === null) return sum
      return sum + PRIORITY_WEIGHTS[req.priority] * cell.score
    }, 0)
  }

  const rows: VendorResult[] = data
    ? [...data.vendors].sort((a, b) => (b.total_score ?? 0) - (a.total_score ?? 0))
    : vendors
      .slice()
      .sort((a, b) => streamingScore(b.id) - streamingScore(a.id))
      .map((v): VendorResult => ({ vendor: v, total_score: null, max_score: null, cells: [] }))

  const colSpan = requirements.length + 3

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm border-collapse">
        <thead>
          <tr className="border-b border-gray-700">
            <th className="text-left py-3 px-4 text-gray-400 font-medium w-40">Vendor</th>
            {requirements.map((req) => (
              <th key={req.id} className="py-3 px-3 text-center text-gray-400 font-medium min-w-32">
                <div className="flex flex-col items-center gap-1">
                  <span>{req.title}</span>
                  <span className={`text-xs font-normal ${priorityTextClass(req.priority)}`}>
                    {req.priority}
                  </span>
                </div>
              </th>
            ))}
            <th className="py-3 px-4 text-center text-gray-400 font-medium w-40">Total</th>
            <th className="py-3 px-4 w-20" />
          </tr>
        </thead>
        <tbody>
          {rows.map((vr, i) => {
            const vendorId = vr.vendor.id
            const cellMap = data
              ? Object.fromEntries(vr.cells.map((c) => [c.requirement_id, c]))
              : {}
            const isExpanded = expandedIds.has(vendorId)
            const sv = streamingVendors[vendorId]
            const totalScore = vr.total_score ?? sv?.total_score ?? null
            const maxScore = vr.max_score ?? sv?.max_score ?? null

            return (
              <Fragment key={vendorId}>
                <tr
                  className={`border-b border-gray-800 hover:bg-gray-800/30 cursor-pointer ${isExpanded ? 'bg-gray-800/50' : ''}`}
                  onClick={() => toggleExpanded(vendorId)}
                >
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <span className="text-gray-600 text-xs w-3">{isExpanded ? '▾' : '▸'}</span>
                      {data && i === 0 && (
                        <span className="text-xs bg-indigo-900 text-indigo-300 px-1.5 py-0.5 rounded font-medium">
                          #1
                        </span>
                      )}
                      <span className="font-medium text-white">{vr.vendor.name}</span>
                    </div>
                  </td>
                  {requirements.map((req) => {
                    const cell = cellMap[req.id] ?? streamingCells[`${vendorId}:${req.id}`]
                    if (!cell) return <CellSkeleton key={req.id} />
                    return (
                      <td key={req.id} className="py-3 px-3 text-center">
                        <button
                          onClick={(e) => { e.stopPropagation(); onCellClick(vr.vendor, req, cell) }}
                          className={`w-full rounded px-2 py-2 font-mono font-semibold text-base transition-colors cursor-pointer ${scoreColorClass(cell.score)}`}
                        >
                          <div className="flex items-center justify-center gap-1.5">
                            <span>{cell.score ?? '?'}</span>
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${confidenceDotClass(cell.confidence)}`}
                              title={`Confidence: ${cell.confidence}`}
                            />
                          </div>
                        </button>
                      </td>
                    )
                  })}
                  <td className="py-3 px-4">
                    {totalScore !== null && maxScore !== null
                      ? <ScoreBar score={totalScore} maxScore={maxScore} />
                      : <div className="h-1.5 bg-gray-800 rounded-full animate-pulse" />
                    }
                  </td>
                  <td className="py-3 px-3">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        onClick={(e) => { e.stopPropagation(); onRecalculate(vendorId) }}
                        title="Recalculate"
                        className="text-gray-500 hover:text-indigo-400 transition-colors cursor-pointer"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M21 2v6h-6" /><path d="M3 12a9 9 0 0 1 15-6.7L21 8" />
                          <path d="M3 22v-6h6" /><path d="M21 12a9 9 0 0 1-15 6.7L3 16" />
                        </svg>
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); onRemove(vendorId) }}
                        title="Remove"
                        className="text-gray-600 hover:text-red-500 transition-colors cursor-pointer"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14H6L5 6" />
                          <path d="M10 11v6" /><path d="M14 11v6" />
                          <path d="M9 6V4h6v2" />
                        </svg>
                      </button>
                    </div>
                  </td>
                </tr>

                {isExpanded && data && (
                  <ExpandedRow
                    key={`${vendorId}-expanded`}
                    vr={vr}
                    requirements={requirements}
                    onCellClick={onCellClick}
                    colSpan={colSpan}
                  />
                )}
              </Fragment>
            )
          })}
          {showInput && (
            <tr className="border-b border-gray-800 bg-gray-900/60">
              <td colSpan={colSpan} className="py-2 px-4">
                {addVendorError && (
                  <p className="text-xs text-red-400 mb-1.5">{addVendorError}</p>
                )}
                <div className="flex items-center gap-2">
                  <input
                    ref={inputRef}
                    autoFocus
                    type="text"
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={handleKeyDown}
                    disabled={addVendorLoading}
                    placeholder="Vendor name (e.g. Arize AI)"
                    className="flex-1 bg-gray-800 border border-gray-600 rounded px-3 py-1.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 disabled:opacity-50"
                  />
                  <button
                    onClick={handleSubmit}
                    disabled={!inputValue.trim() || addVendorLoading}
                    className="px-3 py-1.5 rounded bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-medium transition-colors cursor-pointer"
                  >
                    {addVendorLoading ? 'Searching…' : 'Add'}
                  </button>
                  <button
                    onClick={() => { setShowInput(false); setInputValue('') }}
                    disabled={addVendorLoading}
                    className="px-3 py-1.5 rounded text-gray-400 hover:text-gray-200 disabled:opacity-40 text-xs transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </td>
            </tr>
          )}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={colSpan} className="px-4 py-3">
              {!showInput && (
                <button
                  onClick={() => setShowInput(true)}
                  disabled={addVendorLoading}
                  className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-indigo-400 disabled:opacity-40 transition-colors cursor-pointer"
                >
                  <span className="text-base leading-none">+</span>
                  {addVendorLoading ? 'Researching…' : 'Add vendor'}
                </button>
              )}
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  )
}
