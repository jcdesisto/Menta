export const operations = ['+', '−', '×', '÷'] as const
export type Answer = { a: number; b: number; op: string; answer: number; ms: number }
export type Round = {
  runKey: string
  mode: string
  difficulty: string
  seconds: number
  daily: boolean
  day: string
  answers: Answer[]
}
export type Result = Round & { correct: number; total: number; createdAt: string }
export function isCorrect(item: Answer) {
  const expected =
    item.op === '+'
      ? item.a + item.b
      : item.op === '−'
        ? item.a - item.b
        : item.op === '×'
          ? item.a * item.b
          : item.a / item.b
  return item.answer === expected
}
export function validateRound(value: unknown): Round {
  if (!value || typeof value !== 'object') throw new Error('Invalid round.')
  const data = value as Round
  if (
    !/^[a-f0-9-]{36}$/.test(data.runKey) ||
    !['Quick fire', 'Addition', 'Subtraction', 'Multiplication', 'Division'].includes(data.mode) ||
    !['Easy', 'Medium', 'Hard'].includes(data.difficulty) ||
    ![30, 60, 120, 180].includes(data.seconds) ||
    typeof data.daily !== 'boolean' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(data.day) ||
    !Array.isArray(data.answers) ||
    data.answers.length > 1000
  )
    throw new Error('Please check your round settings.')
  const day = new Date(`${data.day}T12:00:00Z`).getTime()
  if (!Number.isFinite(day) || Math.abs(Date.now() - day) > 3 * 86400000)
    throw new Error('This round is out of date. Please start again.')
  const allowedOp = (
    { Addition: '+', Subtraction: '−', Multiplication: '×', Division: '÷' } as Record<
      string,
      string
    >
  )[data.mode]
  const answers = data.answers.map((item) => {
    if (
      !item ||
      !operations.includes(item.op as (typeof operations)[number]) ||
      (allowedOp && allowedOp !== item.op) ||
      ![item.a, item.b, item.answer, item.ms].every(Number.isFinite) ||
      !Number.isInteger(item.a) ||
      !Number.isInteger(item.b) ||
      item.a < 1 ||
      item.a > 1000 ||
      item.b < 1 ||
      item.b > 1000 ||
      Math.abs(item.answer) > 1000000 ||
      item.ms < 0 ||
      item.ms > data.seconds * 1000
    )
      throw new Error('One of the answers is invalid.')
    return { a: item.a, b: item.b, op: item.op, answer: item.answer, ms: Math.round(item.ms) }
  })
  if (answers.reduce((sum, item) => sum + item.ms, 0) > data.seconds * 1000 + 2000)
    throw new Error('The round timing is invalid.')
  if (
    data.daily &&
    (data.mode !== 'Quick fire' ||
      data.difficulty !== 'Medium' ||
      data.seconds !== 120 ||
      answers.length > 20)
  )
    throw new Error('The daily challenge settings are invalid.')
  return {
    runKey: data.runKey,
    mode: data.mode,
    difficulty: data.difficulty,
    seconds: data.seconds,
    daily: data.daily,
    day: data.day,
    answers,
  }
}
export function localDay(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}
