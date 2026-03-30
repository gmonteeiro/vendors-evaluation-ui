interface HeaderProps {
  onRun: () => void
  onRefresh: () => void
  loading: boolean
  researchedAt?: string
}

export function Header({ onRun, onRefresh, loading, researchedAt }: HeaderProps) {
  return (
    <header className="bg-gray-900 border-b border-gray-800 px-6 py-4">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-white">
            LLM Observability — Vendor Evaluation
          </h1>
          {researchedAt && (
            <p className="text-xs text-gray-400 mt-0.5">
              Last researched:{" "}
              {new Date(researchedAt).toLocaleString()}
            </p>
          )}
        </div>

        <div className="flex gap-2">
          <button
            onClick={researchedAt ? onRefresh : onRun}
            disabled={loading}
            className="px-4 py-1.5 text-sm rounded bg-indigo-600 hover:bg-indigo-500 text-white font-medium disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed transition-colors"
          >
            {loading ? "Researching…" : researchedAt ? "Recalculate" : "Run research"}
          </button>
        </div>
      </div>
    </header>
  )
}
