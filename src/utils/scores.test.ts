import { describe, it, expect } from 'vitest'
import {
  PRIORITY_WEIGHTS,
  scoreColorClass,
  scoreBorderClass,
  confidenceDotClass,
  priorityTextClass,
  CONFIDENCE_BADGE_STYLES,
  EVIDENCE_STATUS_STYLES,
} from './scores'

describe('PRIORITY_WEIGHTS', () => {
  it('assigns correct weights', () => {
    expect(PRIORITY_WEIGHTS.high).toBe(3)
    expect(PRIORITY_WEIGHTS.medium).toBe(2)
    expect(PRIORITY_WEIGHTS.low).toBe(1)
  })
})

describe('scoreColorClass', () => {
  it('returns gray for null score', () => {
    expect(scoreColorClass(null)).toContain('bg-gray-800')
  })

  it('returns emerald for score >= 8', () => {
    expect(scoreColorClass(8)).toContain('bg-emerald-900')
    expect(scoreColorClass(10)).toContain('bg-emerald-900')
  })

  it('returns yellow for score 5-7', () => {
    expect(scoreColorClass(5)).toContain('bg-yellow-900')
    expect(scoreColorClass(7)).toContain('bg-yellow-900')
  })

  it('returns red for score 1-4', () => {
    expect(scoreColorClass(1)).toContain('bg-red-900')
    expect(scoreColorClass(4)).toContain('bg-red-900')
  })

  it('returns gray for score 0', () => {
    expect(scoreColorClass(0)).toContain('bg-gray-800')
  })
})

describe('scoreBorderClass', () => {
  it('returns gray border for null', () => {
    expect(scoreBorderClass(null)).toBe('border-gray-700')
  })

  it('returns emerald border for score >= 8', () => {
    expect(scoreBorderClass(8)).toBe('border-emerald-700')
    expect(scoreBorderClass(10)).toBe('border-emerald-700')
  })

  it('returns yellow border for score 5-7', () => {
    expect(scoreBorderClass(5)).toBe('border-yellow-700')
    expect(scoreBorderClass(7)).toBe('border-yellow-700')
  })

  it('returns red border for score < 5', () => {
    expect(scoreBorderClass(4)).toBe('border-red-700')
    expect(scoreBorderClass(0)).toBe('border-red-700')
  })
})

describe('confidenceDotClass', () => {
  it('returns emerald for high confidence', () => {
    expect(confidenceDotClass('high')).toBe('bg-emerald-400')
  })

  it('returns yellow for medium confidence', () => {
    expect(confidenceDotClass('medium')).toBe('bg-yellow-400')
  })

  it('returns red for low confidence', () => {
    expect(confidenceDotClass('low')).toBe('bg-red-400')
  })
})

describe('priorityTextClass', () => {
  it('returns red for high priority', () => {
    expect(priorityTextClass('high')).toBe('text-red-400')
  })

  it('returns yellow for medium priority', () => {
    expect(priorityTextClass('medium')).toBe('text-yellow-400')
  })

  it('returns gray for low priority', () => {
    expect(priorityTextClass('low')).toBe('text-gray-400')
  })
})

describe('CONFIDENCE_BADGE_STYLES', () => {
  it('contains styles for all confidence levels', () => {
    expect(CONFIDENCE_BADGE_STYLES.high).toContain('emerald')
    expect(CONFIDENCE_BADGE_STYLES.medium).toContain('yellow')
    expect(CONFIDENCE_BADGE_STYLES.low).toContain('red')
  })
})

describe('EVIDENCE_STATUS_STYLES', () => {
  it('has correct labels', () => {
    expect(EVIDENCE_STATUS_STYLES.supported.label).toBe('Supported')
    expect(EVIDENCE_STATUS_STYLES.partial.label).toBe('Partial')
    expect(EVIDENCE_STATUS_STYLES.not_supported.label).toBe('Not supported')
    expect(EVIDENCE_STATUS_STYLES.unknown.label).toBe('Unknown — no evidence')
  })

  it('has correct styles for each status', () => {
    expect(EVIDENCE_STATUS_STYLES.supported.style).toContain('emerald')
    expect(EVIDENCE_STATUS_STYLES.partial.style).toContain('yellow')
    expect(EVIDENCE_STATUS_STYLES.not_supported.style).toContain('red')
    expect(EVIDENCE_STATUS_STYLES.unknown.style).toContain('gray')
  })
})
