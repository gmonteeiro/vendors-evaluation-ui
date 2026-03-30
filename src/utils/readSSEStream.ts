/**
 * Reads an SSE (Server-Sent Events) response body and yields parsed event data objects.
 * Expects lines in the format `data: <json>`.
 */
export async function* readSSEStream<T>(response: Response): AsyncGenerator<T> {
  if (!response.body) throw new Error('Response has no body')

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? ''

      for (const line of lines) {
        if (!line.startsWith('data: ')) continue
        yield JSON.parse(line.slice(6)) as T
      }
    }
  } finally {
    reader.releaseLock()
  }
}
