import type { EvidenceCell, Requirement, Vendor } from '../types'
import { CONFIDENCE_BADGE_STYLES, EVIDENCE_STATUS_STYLES } from '../utils/scores'

interface ConfidenceBadgeProps {
  confidence: EvidenceCell['confidence']
}

function ConfidenceBadge({ confidence }: ConfidenceBadgeProps) {
  const style = CONFIDENCE_BADGE_STYLES[confidence] ?? CONFIDENCE_BADGE_STYLES.low
  return (
    <span className={`text-xs px-2 py-0.5 rounded font-medium ${style}`}>
      {confidence} confidence
    </span>
  )
}

interface EvidenceStatusBadgeProps {
  status: EvidenceCell['evidence_status']
}

function EvidenceStatusBadge({ status }: EvidenceStatusBadgeProps) {
  const { style, label } = EVIDENCE_STATUS_STYLES[status] ?? EVIDENCE_STATUS_STYLES.unknown
  return (
    <span className={`text-xs px-2 py-0.5 rounded font-medium ${style}`}>
      {label}
    </span>
  )
}

interface DetailDrawerProps {
  vendor?: Vendor
  requirement?: Requirement
  cell?: EvidenceCell
  onClose: () => void
}

export function DetailDrawer({ vendor, requirement, cell, onClose }: DetailDrawerProps) {
  if (!cell || !vendor || !requirement) return null

  const isUnknown = cell.evidence_status === 'unknown'

  return (
    <>
      <div className="fixed inset-0 bg-black/50 z-40" onClick={onClose} />
      <div className="fixed right-0 top-0 h-full w-full max-w-lg bg-gray-900 border-l border-gray-700 z-50 flex flex-col shadow-2xl">
        <div className="flex items-start justify-between p-5 border-b border-gray-800">
          <div>
            <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">{vendor.name}</p>
            <h2 className="text-base font-semibold text-white">{requirement.title}</h2>
            <p className="text-xs text-gray-500 mt-1">{requirement.description}</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-white transition-colors ml-4 mt-0.5 cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div className="p-5 border-b border-gray-800 flex items-center gap-3 flex-wrap">
          {isUnknown ? (
            <span className="text-2xl font-mono font-bold text-gray-500">?</span>
          ) : (
            <>
              <span className="text-4xl font-mono font-bold text-white">{cell.score}</span>
              <span className="text-gray-500 text-lg">/10</span>
            </>
          )}
          <EvidenceStatusBadge status={cell.evidence_status} />
          <ConfidenceBadge confidence={cell.confidence} />
        </div>

        <div className="p-5 border-b border-gray-800">
          <h3 className="text-xs text-gray-400 uppercase tracking-wide mb-2">Assessment</h3>
          <p className="text-gray-200 text-sm leading-relaxed">{cell.summary}</p>
        </div>

        <div className="p-5 flex-1 overflow-y-auto">
          <h3 className="text-xs text-gray-400 uppercase tracking-wide mb-3">
            Sources ({cell.sources.length})
          </h3>
          {cell.sources.length === 0 && (
            <p className="text-gray-500 text-sm">No sources found.</p>
          )}
          <div className="flex flex-col gap-3">
            {cell.sources.map((src) => (
              <a
                key={src.url}
                href={src.url}
                target="_blank"
                rel="noopener noreferrer"
                className="block rounded border border-gray-700 p-3 hover:border-indigo-500 transition-colors group"
              >
                <p className="text-sm font-medium text-indigo-400 group-hover:text-indigo-300 truncate">
                  {src.title || src.url}
                </p>
                <p className="text-xs text-gray-400 mt-1 truncate">{src.url}</p>
                {src.snippet && (
                  <p className="text-xs text-gray-500 mt-2 line-clamp-3">{src.snippet}</p>
                )}
                <p className="text-xs text-gray-600 mt-2">
                  Retrieved {new Date(src.retrieved_at).toLocaleDateString()}
                </p>
              </a>
            ))}
          </div>
        </div>
      </div>
    </>
  )
}
