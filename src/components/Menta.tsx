'use client'

import { useEffect, useRef, useState } from 'react'
import { loadHistory, saveRound } from '@/lib/storage'
import { isCorrect, localDay, type Answer, type Result } from '@/lib/training'
import TrainingProgress from './TrainingProgress'

type IconName =
  | 'grid'
  | 'chart'
  | 'book'
  | 'arrow'
  | 'chevron'
  | 'bolt'
  | 'clock'
  | 'target'
  | 'check'
  | 'close'
  | 'volume'
  | 'sun'
function Icon({
  name,
  size = 20,
  ...props
}: {
  name: IconName
  size?: number
  className?: string
}) {
  const paths: Record<IconName, React.ReactNode> = {
    grid: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </>
    ),
    chart: (
      <>
        <path d="M4 4v16h17M8 15l4-5 4 3 5-7" />
      </>
    ),
    book: (
      <>
        <path d="M12 5c-3-2-6-2-9-1v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1v15" />
      </>
    ),
    arrow: <path d="M4 12h15m-6-6 6 6-6 6" />,
    chevron: <path d="m9 5 7 7-7 7" />,
    bolt: <path d="m13 2-9 12h7l-1 8L21 9h-8l1-7Z" />,
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    target: (
      <>
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="5" />
        <circle cx="12" cy="12" r="1" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    close: <path d="m6 6 12 12M6 18 18 6" />,
    volume: (
      <>
        <path d="m11 4-6 5H2v6h3l6 5V4Zm4 4c3 2 3 6 0 8m3-11c5 4 5 10 0 14" />
      </>
    ),
    sun: (
      <>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
      </>
    ),
  }
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      {paths[name]}
    </svg>
  )
}

const modes = [
  {
    name: 'Quick fire',
    tag: 'A little of everything',
    description: 'Mix it up. Keep your mind on its toes.',
    symbol: '↗',
    color: 'purple',
    operation: 'mixed',
  },
  {
    name: 'Addition',
    tag: 'BUILD YOUR FOUNDATION',
    description: 'Small sums. Big brain energy.',
    symbol: '+',
    color: 'green',
    operation: '+',
  },
  {
    name: 'Subtraction',
    tag: 'MAKE EVERY NUMBER COUNT',
    description: 'Take a little. Sharpen a lot.',
    symbol: '−',
    color: 'peach',
    operation: '−',
  },
  {
    name: 'Multiplication',
    tag: 'FIND YOUR MULTIPLIER',
    description: 'Turn your times tables into a superpower.',
    symbol: '×',
    color: 'yellow',
    operation: '×',
  },
  {
    name: 'Division',
    tag: 'BREAK IT DOWN',
    description: 'Find your focus, one division at a time.',
    symbol: '÷',
    color: 'blue',
    operation: '÷',
  },
]
type Mode = (typeof modes)[number]
function makeQuestion(operation: string, difficulty: string, seed?: number) {
  let state = seed ?? 0
  const random =
    seed === undefined
      ? Math.random
      : () => {
          state = (Math.imul(state, 1664525) + 1013904223) >>> 0
          return state / 4294967296
        }
  const op = operation === 'mixed' ? ['+', '−', '×', '÷'][Math.floor(random() * 4)] : operation
  const max = difficulty === 'Easy' ? 10 : difficulty === 'Medium' ? 25 : 75
  let a = Math.max(1, Math.ceil(random() * (op === '×' || op === '÷' ? Math.min(max, 15) : max)))
  let b = Math.max(1, Math.ceil(random() * (op === '×' || op === '÷' ? Math.min(max, 12) : max)))
  if (op === '−' && a < b) [a, b] = [b, a]
  if (op === '÷') a *= b
  const answer = op === '+' ? a + b : op === '−' ? a - b : op === '×' ? a * b : a / b
  return { a, b, op, answer }
}

export default function App() {
  const [page, setPage] = useState('Overview')
  const [difficulty, setDifficulty] = useState('Medium')
  const [duration, setDuration] = useState(60)
  const [selected, setSelected] = useState<Mode | null>(null)
  const [playing, setPlaying] = useState(false)
  const [remaining, setRemaining] = useState(60)
  const [question, setQuestion] = useState({ a: 1, b: 1, op: '+', answer: 2 })
  const [answer, setAnswer] = useState('')
  const [correct, setCorrect] = useState(0)
  const [total, setTotal] = useState(0)
  const [feedback, setFeedback] = useState('')
  const [results, setResults] = useState<Result[]>([])
  const [finished, setFinished] = useState<Result | null>(null)
  const [tip, setTip] = useState(false)
  const [sound, setSound] = useState(false)
  const [daily, setDaily] = useState(false)
  const [paused, setPaused] = useState(false)
  const [streak, setStreak] = useState(0)
  const [lastRight, setLastRight] = useState<boolean | null>(null)
  const [loading, setLoading] = useState(true)
  const [saveState, setSaveState] = useState('')
  const [loadError, setLoadError] = useState('')
  const [today, setToday] = useState('')
  const run = useRef<{ key: string; answers: Answer[]; day: string; done: boolean }>({
    key: '',
    answers: [],
    day: '',
    done: false,
  })
  const questionStarted = useRef(0)
  const deadline = useRef(0)
  const remainingMs = useRef(0)
  const pausedAt = useRef(0)
  const input = useRef<HTMLInputElement>(null)
  const stats = useRef({ correct, total })
  stats.current = { correct, total }
  async function reloadHistory() {
    setLoading(true)
    setLoadError('')
    try {
      const response = await loadHistory()
      if (response.ok) setResults(response.results)
      else setLoadError(response.error)
    } catch {
      setLoadError('Your saved progress could not be loaded. Check your connection and try again.')
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => {
    setToday(localDay())
    void reloadHistory()
  }, [])
  async function persist(result: Result) {
    setSaveState('Saving your round…')
    try {
      const response = await saveRound(result)
      if (response.ok) {
        setResults(response.results)
        setSaveState('Saved privately for this browser.')
      } else setSaveState(response.error)
    } catch {
      setSaveState('This round hasn’t been saved yet. Check your connection and retry below.')
    }
  }
  useEffect(() => {
    if (!playing || paused) return
    const timer = window.setInterval(
      () => setRemaining(Math.max(0, Math.ceil((deadline.current - performance.now()) / 1000))),
      100,
    )
    return () => window.clearInterval(timer)
  }, [playing, paused])
  useEffect(() => {
    if (!playing || run.current.done || (remaining !== 0 && !(daily && total >= 20))) return
    run.current.done = true
    const result: Result = {
      ...stats.current,
      seconds: duration,
      mode: selected?.name || 'Quick fire',
      difficulty,
      daily,
      day: run.current.day,
      runKey: run.current.key,
      answers: [...run.current.answers],
      createdAt: new Date().toISOString(),
    }
    setFinished(result)
    setPlaying(false)
    void persist(result)
  }, [remaining, playing, duration, selected, daily, total, difficulty])
  useEffect(() => {
    if (playing && !paused) input.current?.focus()
  }, [playing, paused])
  useEffect(() => {
    if (!selected && !tip) return
    const previous = document.activeElement as HTMLElement | null
    const modal = document.querySelector<HTMLElement>('[role="dialog"]')
    const first = modal?.querySelector<HTMLElement>('button, input')
    if (playing && !paused) input.current?.focus()
    else first?.focus()
    function keydown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        if (playing) togglePause()
        else {
          setSelected(null)
          setTip(false)
        }
      }
      if (event.key !== 'Tab') return
      const elements = Array.from(
        modal?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled)') ?? [],
      )
      const first = elements[0],
        last = elements[elements.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last?.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first?.focus()
      }
    }
    document.addEventListener('keydown', keydown)
    const old = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', keydown)
      document.body.style.overflow = old
      previous?.focus()
    }
  }, [!!selected, tip, playing, paused])
  function nextQuestion(index: number) {
    return makeQuestion(
      selected?.operation || 'mixed',
      difficulty,
      daily ? Number(run.current.day.replaceAll('-', '')) + index * 7919 : undefined,
    )
  }
  function togglePause() {
    if (!paused) {
      pausedAt.current = performance.now()
      remainingMs.current = Math.max(0, deadline.current - performance.now())
    } else {
      deadline.current = performance.now() + remainingMs.current
      questionStarted.current += performance.now() - pausedAt.current
    }
    setPaused(!paused)
  }
  function start() {
    run.current = { key: crypto.randomUUID(), answers: [], day: localDay(), done: false }
    setQuestion(nextQuestion(0))
    setCorrect(0)
    setTotal(0)
    setAnswer('')
    setFeedback('')
    setRemaining(duration)
    deadline.current = performance.now() + duration * 1000
    questionStarted.current = performance.now()
    setPaused(false)
    setStreak(0)
    setLastRight(null)
    setSaveState('')
    setFinished(null)
    setPlaying(true)
  }
  function submit(event: React.FormEvent) {
    event.preventDefault()
    if (
      !answer.trim() ||
      !Number.isFinite(Number(answer)) ||
      paused ||
      performance.now() >= deadline.current ||
      (daily && run.current.answers.length >= 20)
    )
      return
    const right = Number(answer) === question.answer
    run.current.answers.push({
      a: question.a,
      b: question.b,
      op: question.op,
      answer: Number(answer),
      ms: performance.now() - questionStarted.current,
    })
    questionStarted.current = performance.now()
    const nextStreak = right ? streak + 1 : 0
    setStreak(nextStreak)
    setLastRight(right)
    setCorrect((value) => value + (right ? 1 : 0))
    setTotal((value) => value + 1)
    setFeedback(
      right
        ? nextStreak >= 5 && nextStreak % 5 === 0
          ? `${nextStreak} correct in a row. You’re finding your flow!`
          : 'Nice one. Keep going!'
        : `Not quite — ${question.a} ${question.op} ${question.b} = ${question.answer}`,
    )
    if (sound && right && typeof AudioContext !== 'undefined') {
      const context = new AudioContext()
      const oscillator = context.createOscillator()
      const gain = context.createGain()
      oscillator.connect(gain)
      gain.connect(context.destination)
      oscillator.frequency.value = 660
      gain.gain.value = 0.035
      oscillator.start()
      oscillator.stop(context.currentTime + 0.09)
      oscillator.onended = () => {
        void context.close()
      }
    }
    setQuestion(nextQuestion(run.current.answers.length))
    setAnswer('')
    input.current?.focus()
  }
  const attempts = results.reduce((sum, item) => sum + item.total, 0)
  const successes = results.reduce((sum, item) => sum + item.correct, 0)
  const accuracy = attempts ? Math.round((successes / attempts) * 100) : 0
  const seconds = results.reduce((sum, item) => sum + item.seconds, 0)
  function choose(mode: Mode) {
    setDaily(false)
    setSelected(mode)
    setFinished(null)
    setPlaying(false)
  }
  function chooseDaily() {
    choose(modes[0])
    setDaily(true)
    setDuration(120)
    setDifficulty('Medium')
  }
  const dailyResult = results.find((item) => item.daily && item.day === today)
  const comparable = results.filter(
    (item) =>
      !item.daily &&
      item.mode === (finished?.mode || selected?.name) &&
      item.difficulty === (finished?.difficulty || difficulty) &&
      item.seconds === (finished?.seconds || duration) &&
      item.runKey !== finished?.runKey,
  )
  const personalBest = comparable.reduce((best, item) => Math.max(best, item.correct), 0)
  const weakOp = finished
    ? [...new Set(finished.answers.map((item) => item.op))]
        .map((op) => {
          const items = finished.answers.filter((item) => item.op === op)
          return {
            op,
            accuracy: items.filter(isCorrect).length / items.length,
            ms: items.reduce((sum, item) => sum + item.ms, 0) / items.length,
          }
        })
        .sort((a, b) => a.accuracy - b.accuracy || b.ms - a.ms)[0]
    : undefined
  const weakMode = modes.find((mode) => mode.operation === weakOp?.op) || modes[0]
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a
          href="#"
          className="brand"
          onClick={(e) => {
            e.preventDefault()
            setPage('Overview')
          }}
        >
          <span className="brand-mark">
            m<span>↗</span>
          </span>
          menta<span className="brand-period">.</span>
        </a>
        <div className="workspace-label">YOUR DAILY HEADSPACE</div>
        <nav>
          {(['Overview', 'Practice', 'Your progress'] as const).map((item, i) => (
            <button
              key={item}
              className={`nav-item ${page === item ? 'active' : ''}`}
              onClick={() => setPage(item)}
            >
              <Icon name={(['grid', 'bolt', 'chart'] as const)[i]} />
              {item}
              {item === 'Practice' && <span className="nav-count">5</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-note">
          <div className="little-spark">✳</div>
          <h3>A little, every day.</h3>
          <p>A sharper mind starts with a small habit. You’ve got this.</p>
          <div className="note-line" />
        </div>
        <div className="sidebar-bottom">
          <span className="avatar">Y</span>
          <div>
            <strong>Your space</strong>
            <span>Make room for a sharper you</span>
          </div>
          <span className="online-dot" />
        </div>
      </aside>

      <div className="main-shell">
        <header className="topbar">
          <div className="breadcrumb">
            Your workspace <span>/</span> <strong>{page}</strong>
          </div>
          <div className="topbar-right">
            <span className="today">
              <Icon name="sun" size={16} /> A good day to get sharper
            </span>
            <span className="header-avatar">Y</span>
          </div>
        </header>
        <main>
          <section className="page-heading">
            <div>
              <div className="eyebrow">A LITTLE PRACTICE. A SHARPER YOU.</div>
              <h1>
                {page === 'Your progress'
                  ? 'Small steps. Real progress.'
                  : page === 'Practice'
                    ? 'Find your mental groove.'
                    : 'Give your mind a little momentum.'}
              </h1>
              <p>
                {page === 'Your progress'
                  ? 'Every round is a step forward. Here’s how your practice is adding up.'
                  : 'Build confidence with numbers. One satisfying session at a time.'}
              </p>
            </div>
            <div className="live-tag">
              <span /> YOUR MIND, IN MOTION
            </div>
          </section>

          {page !== 'Your progress' && (
            <section className="hero">
              <div className="hero-content">
                <div className="hero-label">
                  <span className="tiny-star">✳</span>{' '}
                  {dailyResult ? 'TODAY’S CHALLENGE · COMPLETE' : 'A FRESH CHALLENGE, EVERY DAY'}
                </div>
                <h2>
                  A small challenge.
                  <br />A <span>sharper kind of day.</span>
                </h2>
                <p>
                  {dailyResult ? (
                    `You answered ${dailyResult.correct} of ${dailyResult.total} correctly. A little practice, a real step forward.`
                  ) : (
                    <>
                      20 questions. 2 minutes. A fresh daily mix to
                      <br className="desktop-break" /> clear the fog and find your focus.
                    </>
                  )}
                </p>
                <button className="primary-button" onClick={chooseDaily}>
                  {dailyResult ? 'Give it another go' : 'Take today’s challenge'}{' '}
                  <Icon name="arrow" size={18} />
                </button>
                <div className="hero-caption">
                  <Icon name={dailyResult ? 'check' : 'clock'} size={13} />{' '}
                  {dailyResult
                    ? 'You made a little room for your mind today.'
                    : 'Medium difficulty · All four operations · All you.'}
                </div>
              </div>
              <div className="math-art" aria-hidden="true">
                <span className="art-spark spark-one">✳</span>
                <span className="art-spark spark-two">✧</span>
                <div className="art-orbit" />
                <div className="math-tile tile-back">÷</div>
                <div className="math-tile tile-green">+</div>
                <div className="math-tile tile-purple">×</div>
                <div className="art-dot" />
                <span className="art-caption">GOOD THINGS ADD UP.</span>
                <svg className="art-scribble" viewBox="0 0 80 45">
                  <path d="M4 32Q35 55 65 11M46 14l21-7-2 22" />
                </svg>
              </div>
            </section>
          )}

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#e5e8df] bg-white px-5 py-3.5">
            <div className="flex items-center gap-2.5 text-[11px] text-[#7c8271]">
              <Icon name="clock" size={17} />
              <span>
                A little time for yourself?
                <strong className="ml-1 font-medium text-[#404438]">Make it count.</strong>
              </span>
            </div>
            <div className="flex gap-2">
              {[30, 60, 180].map((time) => (
                <button
                  key={time}
                  className="rounded-md border border-[#e4e5db] px-3 py-2 text-[10px] text-[#777c6c] hover:border-[#bdacd0] hover:bg-[#f1edf6]"
                  onClick={() => {
                    choose(modes[0])
                    setDuration(time)
                  }}
                >
                  {time === 30 ? '30 seconds' : `${time / 60} minute${time > 60 ? 's' : ''}`}
                  <span className="ml-3 text-[#a599b1]">↗</span>
                </button>
              ))}
            </div>
          </div>
          {loading && (
            <p className="mt-3 text-[10px] text-[#8f9585]" role="status">
              Finding your saved progress…
            </p>
          )}
          {loadError && (
            <div
              role="alert"
              className="mt-3 flex items-center justify-between gap-3 rounded-md bg-[#f7eee4] p-3 text-[11px] text-[#96764e]"
            >
              {loadError}
              <button className="underline" onClick={() => void reloadHistory()}>
                Retry
              </button>
            </div>
          )}

          <section className="stats-grid" aria-label="Session statistics">
            <div className="stat-card">
              <div className="stat-icon lavender">
                <Icon name="bolt" />
              </div>
              <div>
                <span className="stat-label">Sessions completed</span>
                <div className="stat-value">
                  {results.length}
                  <span>all your little wins</span>
                </div>
              </div>
              <span className="stat-decoration">↗</span>
            </div>
            <div className="stat-card">
              <div className="stat-icon pale-green">
                <Icon name="target" />
              </div>
              <div>
                <span className="stat-label">Overall accuracy</span>
                <div className="stat-value">
                  {attempts ? `${accuracy}%` : '—'}
                  <span>{attempts ? 'keep it going' : 'your potential awaits'}</span>
                </div>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon pale-peach">
                <Icon name="clock" />
              </div>
              <div>
                <span className="stat-label">Time well spent</span>
                <div className="stat-value">
                  {Math.floor(seconds / 60)}
                  <span className="minute-unit">min</span>
                  <span>invested in you</span>
                </div>
              </div>
            </div>
          </section>

          <TrainingProgress
            results={results}
            today={today}
            showSkills={page !== 'Practice'}
            onPractice={(operation) =>
              choose(modes.find((mode) => mode.operation === operation) || modes[0])
            }
          />

          {page === 'Your progress' ? (
            <section className="progress-panel">
              <div className="section-heading">
                <div>
                  <h2>Your session history</h2>
                  <p>A little evidence that showing up adds up.</p>
                </div>
                <Icon name="chart" />
              </div>
              {results.length ? (
                <div className="history-list">
                  {results.map((result, index) => (
                    <div className="history-row" key={index}>
                      <span className="history-check">
                        <Icon name="check" />
                      </span>
                      <div>
                        <strong>{result.mode}</strong>
                        <p>
                          {result.daily ? 'Daily challenge · ' : ''}
                          {result.difficulty} · {result.seconds}s · {result.day}
                        </p>
                      </div>
                      <span>
                        {result.correct} / {result.total} correct
                      </span>
                      <strong>
                        {result.total ? Math.round((result.correct / result.total) * 100) : 0}%
                        accuracy
                      </strong>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  <Icon name="chart" size={40} />
                  <h3>Your next chapter starts with one round.</h3>
                  <p>Complete a practice session and your results will appear here.</p>
                  <button className="primary-button" onClick={() => choose(modes[0])}>
                    Start your first session <Icon name="arrow" size={17} />
                  </button>
                </div>
              )}
            </section>
          ) : (
            <section className="practice-section">
              <div className="section-heading">
                <div>
                  <h2>
                    Find your focus <span className="heading-dot">.</span>
                  </h2>
                  <p>Pick a practice. Make a little progress.</p>
                </div>
                <span className="section-aside">
                  A DIFFERENT WAY TO FLEX YOUR MIND <Icon name="arrow" size={15} />
                </span>
              </div>
              <div className="mode-grid">
                {modes.map((mode, index) => (
                  <button
                    key={mode.name}
                    className={`mode-card ${mode.color} ${index === 0 ? 'featured-mode' : ''}`}
                    onClick={() => choose(mode)}
                  >
                    <div className="mode-top">
                      <span className="mode-symbol">{mode.symbol}</span>
                      {index === 0 ? (
                        <span className="mix-badge">THE DAILY MIX</span>
                      ) : (
                        <Icon name="arrow" size={18} />
                      )}
                    </div>
                    <div>
                      <h3>{mode.name}</h3>
                      <p>{mode.description}</p>
                    </div>
                    <div className="mode-bottom">
                      <span>{index === 0 ? 'ALL OPERATIONS' : mode.tag}</span>
                      <span>
                        {index === 0 ? (
                          <Icon name="arrow" size={17} />
                        ) : (
                          '01—05'.replace('01', `0${index + 1}`)
                        )}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          <section className="bottom-strip">
            <div className="tip-icon">
              <Icon name="book" size={20} />
            </div>
            <div>
              <strong>A small trick for a quicker mind</strong>
              <p>Try rounding first: 49 + 36 is just 50 + 35. Less effort, same answer.</p>
            </div>
            <button onClick={() => setTip(true)}>
              Aha, tell me more <Icon name="arrow" size={16} />
            </button>
          </section>
          <footer>
            <span>Saved for this browser. No account, no pressure.</span>
            <span>
              Small steps. Sharper thinking. <span className="footer-spark">✳</span>
            </span>
          </footer>
        </main>
      </div>

      {selected && (
        <div
          className="modal-backdrop"
          onClick={() => {
            if (!playing) setSelected(null)
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="session-title"
            className="session-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="close-button"
              aria-label="Close session"
              onClick={() => {
                setPlaying(false)
                setSelected(null)
              }}
            >
              <Icon name="close" />
            </button>
            {finished ? (
              <div className="results-view">
                <span className="completion-icon">
                  <Icon name="check" size={32} />
                </span>
                <div className="eyebrow">
                  {finished.daily
                    ? 'YOUR DAILY MOMENT, COMPLETE'
                    : comparable.length && finished.correct > personalBest
                      ? 'A NEW PERSONAL BEST'
                      : 'A LITTLE SHARPER THAN BEFORE'}
                </div>
                <h2 id="session-title">That’s time well spent.</h2>
                <p>
                  {finished.total
                    ? `${Math.round((finished.correct / finished.total) * 100)}% accuracy. ${finished.total === finished.correct ? 'Steady, focused, and right on the numbers.' : 'Every answer is a little more experience.'}`
                    : 'You showed up. Take a breath and try another round when you’re ready.'}
                </p>
                <div className="result-numbers">
                  <div>
                    <strong>
                      {finished.correct}
                      <small>/{finished.total}</small>
                    </strong>
                    <span>correct answers</span>
                  </div>
                  <div>
                    <strong>
                      {finished.total ? Math.round((finished.correct / finished.total) * 100) : 0}
                      <small>%</small>
                    </strong>
                    <span>accuracy</span>
                  </div>
                </div>
                <div className="mb-5 rounded-xl border border-[#e2e6d8] bg-[#f1f4ea] p-4 text-left">
                  <div className="mb-1.5 text-[9px] font-semibold tracking-[1.3px] text-[#8b9677]">
                    YOUR NEXT SMALL STEP
                  </div>
                  <p className="text-[12px] leading-6 text-[#737d61]">
                    {weakOp
                      ? `${weakMode.name} ${weakOp.accuracy < 1 ? 'has a little room to grow' : 'was your slowest operation'} (${(weakOp.ms / 1000).toFixed(1)}s per answer). Try a focused one-minute round.`
                      : 'Try a focused one-minute round to find your rhythm.'}
                  </p>
                  {!finished.daily && comparable.length > 0 && (
                    <p className="mt-2 border-t border-[#dce2cf] pt-2 text-[10px] text-[#8e987c]">
                      {finished.correct > personalBest
                        ? `A new best: ${finished.correct} correct, up from ${personalBest}.`
                        : `Your best at ${finished.difficulty.toLowerCase()}, ${finished.seconds}s: ${personalBest} correct. You’re building consistency.`}
                    </p>
                  )}
                </div>
                <button className="primary-button" onClick={start}>
                  {finished.daily
                    ? 'Try the challenge again'
                    : comparable.length
                      ? 'Beat your best'
                      : 'One more round'}{' '}
                  <Icon name="arrow" size={18} />
                </button>
                <button
                  className="mt-2.5 w-full rounded-md border border-[#ded6e8] px-4 py-3 text-[11px] text-[#8a73a0] hover:bg-[#f0ebf5]"
                  onClick={() => {
                    choose(weakMode)
                    setDuration(60)
                  }}
                >
                  Practice {weakMode.name.toLowerCase()} · 60 seconds
                </button>
                <p aria-live="polite" className="mt-4 text-[10px] text-[#969b8a]">
                  {saveState}
                </p>
                {saveState.includes('retry') && (
                  <button className="text-button" onClick={() => void persist(finished)}>
                    Retry saving this round
                  </button>
                )}
                <button
                  className="text-button"
                  onClick={() => {
                    setSelected(null)
                    setPage('Your progress')
                  }}
                >
                  See your progress
                </button>
              </div>
            ) : playing ? (
              <>
                <div className="session-top">
                  <span>
                    {daily ? `Daily challenge · ${Math.min(total + 1, 20)} / 20` : selected.name}
                  </span>
                  <div className="relative grid h-12 w-12 place-items-center">
                    <svg
                      className="absolute inset-0 -rotate-90"
                      width="48"
                      height="48"
                      viewBox="0 0 48 48"
                      aria-hidden="true"
                    >
                      <circle cx="24" cy="24" r="21" fill="none" stroke="#e7e4ed" strokeWidth="3" />
                      <circle
                        cx="24"
                        cy="24"
                        r="21"
                        fill="none"
                        stroke={remaining <= 10 ? '#c29470' : '#aa93c1'}
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeDasharray={132}
                        strokeDashoffset={132 * (1 - remaining / duration)}
                        className="transition-[stroke-dashoffset] duration-300"
                      />
                    </svg>
                    <span className="text-[11px] tabular-nums text-[#897298]">{remaining}s</span>
                  </div>
                </div>
                <div className="timer-track">
                  <div style={{ width: `${(remaining / duration) * 100}%` }} />
                </div>
                <div className="flex items-center justify-between pt-4 text-[10px] text-[#9c92a6]">
                  <span>
                    {streak >= 3
                      ? `${streak} in a row · Finding your flow`
                      : 'ONE NUMBER AT A TIME'}
                  </span>
                  <button
                    className="rounded border border-[#e3deea] px-2 py-1 hover:bg-[#efeaf5]"
                    onClick={togglePause}
                  >
                    {paused ? 'Resume' : 'Pause'} <span className="ml-1 opacity-60">Esc</span>
                  </button>
                </div>
                <div className="question-area !pt-6">
                  {paused ? (
                    <div className="py-10">
                      <Icon name="sun" size={36} className="mx-auto mb-4 text-[#a28ab9]" />
                      <h2 id="session-title" className="!text-[28px]">
                        Take a little breath.
                      </h2>
                      <p className="mb-6 text-[12px] text-[#949a85]">
                        Your time is on hold. Come back when you’re ready.
                      </p>
                      <button className="primary-button" onClick={togglePause}>
                        Back to my round <Icon name="arrow" size={17} />
                      </button>
                    </div>
                  ) : (
                    <>
                      <h2 id="session-title">
                        {question.a} <span>{question.op}</span> {question.b}
                      </h2>
                      <form onSubmit={submit}>
                        <input
                          className={
                            lastRight === true
                              ? '!border-[#b3c29a] !bg-[#f9fcf4]'
                              : lastRight === false
                                ? '!border-[#d7bca4] !bg-[#fdf9f4]'
                                : ''
                          }
                          ref={input}
                          type="text"
                          inputMode="numeric"
                          autoComplete="off"
                          aria-label="Your answer"
                          placeholder="?"
                          value={answer}
                          onChange={(event) =>
                            setAnswer(event.target.value.replace(/[^0-9-]/g, ''))
                          }
                        />
                        <button type="submit" className="primary-button">
                          Check answer <Icon name="arrow" size={18} />
                        </button>
                      </form>
                      <p
                        className={`answer-feedback ${lastRight === false ? '!text-[#b28b6c]' : ''}`}
                        aria-live="polite"
                      >
                        {feedback || 'Type your answer and press Enter.'}
                      </p>
                    </>
                  )}
                </div>
                <div className="session-footer">
                  <span>
                    {correct} correct <span className="muted">/ {total} answered</span>
                  </span>
                  <span>{difficulty}</span>
                </div>
              </>
            ) : (
              <>
                <span className={`setup-symbol ${selected.color}`}>{selected.symbol}</span>
                <div className="eyebrow">MAKE A LITTLE ROOM FOR FOCUS</div>
                <h2 id="session-title">{daily ? 'Today’s little challenge.' : selected.name}</h2>
                <p className="setup-description">
                  {daily
                    ? 'A fresh set of 20 mixed questions. You have 2 minutes, on medium difficulty. Finish the set or see how far you get. No pressure.'
                    : `${selected.description} Choose your pace and let’s go.`}
                </p>
                {!daily && (
                  <>
                    <fieldset>
                      <legend>Difficulty</legend>
                      <div className="segmented-control">
                        {['Easy', 'Medium', 'Hard'].map((level) => (
                          <button
                            key={level}
                            className={difficulty === level ? 'chosen' : ''}
                            onClick={() => setDifficulty(level)}
                          >
                            {level}
                          </button>
                        ))}
                      </div>
                    </fieldset>
                    <fieldset>
                      <legend>Session length</legend>
                      <div className="segmented-control">
                        {[30, 60, 120, 180].map((time) => (
                          <button
                            key={time}
                            className={duration === time ? 'chosen' : ''}
                            onClick={() => setDuration(time)}
                          >
                            {time < 60
                              ? '30 seconds'
                              : `${time / 60} minute${time > 60 ? 's' : ''}`}
                          </button>
                        ))}
                      </div>
                    </fieldset>
                  </>
                )}
                {!daily && personalBest > 0 && (
                  <p className="rounded-lg bg-[#f0edf5] px-3 py-2.5 text-[10px] text-[#9480a6]">
                    Your best at this pace:{' '}
                    <strong className="font-medium">{personalBest} correct.</strong> Just a little
                    friendly motivation.
                  </p>
                )}
                <button className="sound-toggle" onClick={() => setSound(!sound)}>
                  <span>
                    <Icon name="volume" size={17} /> Sound effects
                  </span>
                  <span className={`toggle ${sound ? 'on' : ''}`} />
                </button>
                <button className="primary-button start-button" onClick={start}>
                  Let’s do this <Icon name="arrow" size={18} />
                </button>
                <p className="setup-footnote">No pressure. Just practice.</p>
              </>
            )}
          </section>
        </div>
      )}
      {tip && (
        <div className="modal-backdrop" onClick={() => setTip(false)}>
          <section
            className="session-modal tip-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="tip-title"
            onClick={(e) => e.stopPropagation()}
          >
            <button className="close-button" aria-label="Close tip" onClick={() => setTip(false)}>
              <Icon name="close" />
            </button>
            <div className="tip-icon">
              <Icon name="book" size={24} />
            </div>
            <div className="eyebrow">THE SMARTER WAY, NOT THE HARDER WAY</div>
            <h2 id="tip-title">Round it. Balance it.</h2>
            <p>Make one number friendlier by borrowing from the other. The total stays the same.</p>
            <div className="example-equation">
              49 + 36 <span>→</span> 50 + 35 <span>=</span> 85
            </div>
            <p>
              For subtraction, shift both numbers by the same amount:{' '}
              <strong>83 − 29 = 84 − 30 = 54.</strong>
            </p>
            <button
              className="primary-button"
              onClick={() => {
                setTip(false)
                choose(modes[1])
              }}
            >
              Put it into practice <Icon name="arrow" size={18} />
            </button>
          </section>
        </div>
      )}
    </div>
  )
}
