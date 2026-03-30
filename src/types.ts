export type Priority = 'high' | 'medium' | 'low'
export type Confidence = 'high' | 'medium' | 'low'
export type EvidenceStatus = 'supported' | 'partial' | 'not_supported' | 'unknown'

export interface Vendor {
  id: string
  name: string
}

export interface Requirement {
  id: string
  title: string
  description: string
  priority: Priority
}

export interface Source {
  url: string
  title?: string
  snippet?: string
  retrieved_at: string
}

export interface EvidenceCell {
  vendor_id: string
  requirement_id: string
  score: number | null
  confidence: Confidence
  evidence_status: EvidenceStatus
  summary: string
  sources: Source[]
}

export interface VendorResult {
  vendor: Vendor
  total_score: number | null
  max_score: number | null
  cells: EvidenceCell[]
}

export interface ResearchResult {
  vendors: VendorResult[]
  researched_at: string
  methodology: string
}
