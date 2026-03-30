import type { Confidence, EvidenceStatus, Priority } from '../types'

export const PRIORITY_WEIGHTS: Record<Priority, number> = { high: 3, medium: 2, low: 1 }

export function scoreColorClass(score: number | null): string {
  if (score === null) return 'bg-gray-800 text-gray-500 hover:bg-gray-700'
  if (score >= 8) return 'bg-emerald-900 text-emerald-300 hover:bg-emerald-800'
  if (score >= 5) return 'bg-yellow-900 text-yellow-300 hover:bg-yellow-800'
  if (score >= 1) return 'bg-red-900 text-red-300 hover:bg-red-800'
  return 'bg-gray-800 text-gray-500 hover:bg-gray-700'
}

export function scoreBorderClass(score: number | null): string {
  if (score === null) return 'border-gray-700'
  if (score >= 8) return 'border-emerald-700'
  if (score >= 5) return 'border-yellow-700'
  return 'border-red-700'
}

export function confidenceDotClass(confidence: Confidence): string {
  if (confidence === 'high') return 'bg-emerald-400'
  if (confidence === 'medium') return 'bg-yellow-400'
  return 'bg-red-400'
}

export function priorityTextClass(priority: Priority): string {
  if (priority === 'high') return 'text-red-400'
  if (priority === 'medium') return 'text-yellow-400'
  return 'text-gray-400'
}

export const CONFIDENCE_BADGE_STYLES: Record<Confidence, string> = {
  high:   'bg-emerald-900 text-emerald-300',
  medium: 'bg-yellow-900 text-yellow-300',
  low:    'bg-red-900 text-red-300',
}

export const EVIDENCE_STATUS_STYLES: Record<EvidenceStatus, { style: string; label: string }> = {
  supported:     { style: 'bg-emerald-900 text-emerald-300', label: 'Supported' },
  partial:       { style: 'bg-yellow-900 text-yellow-300',   label: 'Partial' },
  not_supported: { style: 'bg-red-900 text-red-300',         label: 'Not supported' },
  unknown:       { style: 'bg-gray-800 text-gray-400',       label: 'Unknown — no evidence' },
}
