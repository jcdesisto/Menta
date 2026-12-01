import { isCorrect, validateRound, type Result } from '@/lib/training'

// Session history is stored in this browser only (localStorage). No account, no server.
const KEY = 'menta-history-v1'

type Response = { ok: true; results: Result[] } | { ok: false; error: string }

function read(): Result[] {
  const raw = window.localStorage.getItem(KEY)
  if (!raw) return []
  const parsed: unknown = JSON.parse(raw)
  return Array.isArray(parsed) ? (parsed as Result[]) : []
}

function sorted(results: Result[]) {
  return [...results].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export async function loadHistory(): Promise<Response> {
  try {
    return { ok: true, results: sorted(read()) }
  } catch {
    return { ok: false, error: 'Your saved progress could not be loaded. Please try again.' }
  }
}

export async function saveRound(value: unknown): Promise<Response> {
  let round
  try {
    round = validateRound(value)
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Invalid round.' }
  }
  try {
    const results = read()
    if (!results.some((item) => item.runKey === round.runKey)) {
      results.push({
        ...round,
        correct: round.answers.filter(isCorrect).length,
        total: round.answers.length,
        createdAt: new Date().toISOString(),
      })
      window.localStorage.setItem(KEY, JSON.stringify(results))
    }
    return { ok: true, results: sorted(results) }
  } catch {
    return {
      ok: false,
      error: 'This round hasn’t been saved yet. Check your browser storage settings and retry below.',
    }
  }
}
