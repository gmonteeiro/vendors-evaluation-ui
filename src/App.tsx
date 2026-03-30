import { useState } from 'react'
import { Header } from './components/Header'
import { ScoreMatrix } from './components/ScoreMatrix'
import { DetailDrawer } from './components/DetailDrawer'
import { useResearch } from './hooks/useResearch'
import type { EvidenceCell, Requirement, Vendor } from './types'

interface SelectedCell {
  vendor: Vendor
  requirement: Requirement
  cell: EvidenceCell
}

export default function App() {
  const {
    vendors,
    requirements,
    result,
    streamingCells,
    streamingVendors,
    loading,
    initializing,
    error,
    clearError,
    addVendorLoading,
    addVendorError,
    runResearch,
    recalculateVendor,
    removeVendor,
    addVendor,
  } = useResearch()

  const [selected, setSelected] = useState<SelectedCell | null>(null)

  const isStreaming = loading && Object.keys(streamingCells).length > 0
  const streamProgress = `${Object.keys(streamingCells).length}/${vendors.length * requirements.length}`

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      <Header
        onRun={() => runResearch(false)}
        onRefresh={() => runResearch(true)}
        loading={loading}
        researchedAt={result?.researched_at}
      />

      {error && (
        <div className="fixed bottom-6 right-6 z-50 max-w-sm rounded-lg border border-red-700 bg-red-950 px-4 py-3 text-red-300 text-sm shadow-xl flex items-start gap-3">
          <span className="mt-0.5">⚠</span>
          <div className="flex-1">
            <p className="font-medium">Research failed</p>
            <p className="text-red-400 text-xs mt-0.5 wrap-break-word">{error}</p>
          </div>
          <button onClick={clearError} className="text-red-500 hover:text-red-300 cursor-pointer shrink-0">✕</button>
        </div>
      )}

      <main className="max-w-7xl mx-auto px-6 py-8">
        {(loading && !isStreaming) || initializing ? (
          <div className="flex flex-col items-center justify-center py-24 gap-4">
            <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-gray-400 text-sm">
              {initializing ? 'Loading…' : 'Starting research…'}
            </p>
          </div>
        ) : null}

        {!loading && !initializing && !result && !isStreaming && (
          <div className="flex flex-col items-center justify-center py-24 gap-4">
            <p className="text-gray-300 text-lg font-medium">No research data yet</p>
            <p className="text-gray-500 text-sm">The following vendors will be evaluated:</p>
            {vendors.length > 0 && (
              <div className="flex gap-2 flex-wrap justify-center">
                {vendors.map((v) => (
                  <span key={v.id} className="px-3 py-1 rounded-full border border-gray-700 text-gray-300 text-sm">
                    {v.name}
                  </span>
                ))}
              </div>
            )}
            <button
              onClick={() => runResearch(false)}
              className="mt-2 px-5 py-2 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition-colors cursor-pointer"
            >
              Run research
            </button>
          </div>
        )}

        {(isStreaming || result) && requirements.length > 0 && vendors.length > 0 && (
          <>
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-white">Vendor Comparison</h2>
                {isStreaming ? (
                  <p className="text-xs text-indigo-400 mt-0.5">
                    Researching… {streamProgress} cells complete
                  </p>
                ) : (
                  <p className="text-xs text-gray-500 mt-0.5">{result?.methodology}</p>
                )}
              </div>
              <div className="flex gap-4 text-xs text-gray-500">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-emerald-900 inline-block" /> 8–10
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-yellow-900 inline-block" /> 5–7
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-red-900 inline-block" /> 0–4
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" /> confidence
                </span>
              </div>
            </div>

            <div className="rounded-lg border border-gray-800 overflow-hidden">
              <ScoreMatrix
                data={result}
                vendors={vendors}
                requirements={requirements}
                streamingCells={streamingCells}
                streamingVendors={streamingVendors}
                onCellClick={(vendor, requirement, cell) => setSelected({ vendor, requirement, cell })}
                onAddVendor={addVendor}
                addVendorLoading={addVendorLoading}
                addVendorError={addVendorError}
                onRecalculate={recalculateVendor}
                onRemove={removeVendor}
              />
            </div>
          </>
        )}
      </main>

      <DetailDrawer
        vendor={selected?.vendor}
        requirement={selected?.requirement}
        cell={selected?.cell}
        onClose={() => setSelected(null)}
      />
    </div>
  )
}
