import { describe, it, expect } from 'vitest'
import { readSSEStream } from './readSSEStream'

function makeResponse(chunks: string[]): Response {
  const encoder = new TextEncoder()
  const stream = new ReadableStream({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(encoder.encode(chunk))
      }
      controller.close()
    },
  })
  return { body: stream } as unknown as Response
}

async function collect<T>(gen: AsyncGenerator<T>): Promise<T[]> {
  const results: T[] = []
  for await (const item of gen) results.push(item)
  return results
}

describe('readSSEStream', () => {
  it('throws when response has no body', async () => {
    const res = { body: null } as unknown as Response
    await expect(collect(readSSEStream(res))).rejects.toThrow('Response has no body')
  })

  it('parses a single data line', async () => {
    const res = makeResponse(['data: {"type":"complete"}\n'])
    const events = await collect(readSSEStream<{ type: string }>(res))
    expect(events).toEqual([{ type: 'complete' }])
  })

  it('parses multiple data lines from one chunk', async () => {
    const res = makeResponse(['data: {"n":1}\ndata: {"n":2}\ndata: {"n":3}\n'])
    const events = await collect(readSSEStream<{ n: number }>(res))
    expect(events).toEqual([{ n: 1 }, { n: 2 }, { n: 3 }])
  })

  it('ignores non-data lines', async () => {
    const res = makeResponse(['event: ping\ndata: {"x":1}\n: comment\n'])
    const events = await collect(readSSEStream<{ x: number }>(res))
    expect(events).toEqual([{ x: 1 }])
  })

  it('handles data split across multiple chunks', async () => {
    const res = makeResponse(['data: {"v":', '"hello"}\n'])
    const events = await collect(readSSEStream<{ v: string }>(res))
    expect(events).toEqual([{ v: 'hello' }])
  })

  it('returns empty array for stream with no data lines', async () => {
    const res = makeResponse(['event: ping\n\n'])
    const events = await collect(readSSEStream(res))
    expect(events).toEqual([])
  })

  it('handles empty stream', async () => {
    const res = makeResponse([])
    const events = await collect(readSSEStream(res))
    expect(events).toEqual([])
  })
})
