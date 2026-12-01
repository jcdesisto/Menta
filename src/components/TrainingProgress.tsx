import { isCorrect, localDay, type Result } from '@/lib/training'

const skills = [
  { name: 'Addition', op: '+', color: 'bg-[#aabd8c]', tile: 'bg-[#eef2e4] text-[#8c9d68]' },
  { name: 'Subtraction', op: '−', color: 'bg-[#cda78b]', tile: 'bg-[#f9eee5] text-[#c69c7a]' },
  { name: 'Multiplication', op: '×', color: 'bg-[#c6b979]', tile: 'bg-[#f7f2de] text-[#b8a66b]' },
  { name: 'Division', op: '÷', color: 'bg-[#9cafc0]', tile: 'bg-[#eaf0f5] text-[#8aa1b6]' },
]

export default function TrainingProgress({
  results,
  today,
  showSkills,
  onPractice,
}: {
  results: Result[]
  today: string
  showSkills: boolean
  onPractice: (operation: string) => void
}) {
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(`${today || '2026-01-01'}T12:00:00`)
    date.setDate(date.getDate() - 6 + index)
    const key = localDay(date)
    return {
      key,
      label: date.toLocaleDateString('en', { weekday: 'short' }),
      active: results.some((item) => item.day === key),
      date: date.getDate(),
    }
  })
  const activeDays = days.filter((item) => item.active).length
  const answers = results.flatMap((item) => item.answers)
  return (
    <section className="mt-6">
      <div className="flex flex-wrap items-center justify-between gap-5 rounded-xl border border-[#e4e7db] bg-[#f3f5ed] px-5 py-5 md:px-6">
        <div className="max-w-[280px]">
          <div className="mb-2 text-[8px] font-semibold tracking-[1.6px] text-[#8c9679]">
            YOUR WEEK, A LITTLE SHARPER
          </div>
          <h2 className="!text-[16px] font-semibold tracking-[-0.5px]">
            {activeDays
              ? `${activeDays} moment${activeDays > 1 ? 's' : ''} for your mind.`
              : 'A good habit starts with today.'}
          </h2>
          <p className="mt-1.5 text-[10px] leading-5 text-[#959d87]">
            No streaks to protect. Just small moments that add up.
          </p>
        </div>
        <div
          className="flex flex-1 justify-between gap-2 sm:max-w-[350px]"
          aria-label={`${activeDays} active days in the last seven days`}
        >
          {days.map((day) => (
            <div
              key={day.key}
              className="flex flex-col items-center gap-2"
              title={`${day.key}: ${day.active ? 'Practice complete' : 'Room for a little practice'}`}
            >
              <span className="text-[8px] text-[#929b83]">{today ? day.label : '—'}</span>
              <span
                className={`grid h-8 w-8 place-items-center rounded-full border text-[10px] sm:h-9 sm:w-9 ${day.active ? 'border-[#b2bf95] bg-[#dfe8cd] text-[#78855f]' : day.key === today ? 'border-dashed border-[#b2a0c9] bg-[#eee9f5] text-[#947ba9]' : 'border-[#e0e5d5] bg-[#fafbf6] text-[#b1b8a5]'}`}
              >
                {day.active ? (
                  <svg
                    width="13"
                    height="13"
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                  >
                    <path d="m4 10 4 4 8-8" />
                  </svg>
                ) : today ? (
                  day.date
                ) : (
                  '·'
                )}
              </span>
              <span className="text-[6px] tracking-wide text-[#a18aaf]">
                {day.key === today ? 'TODAY' : ' '}
              </span>
            </div>
          ))}
        </div>
      </div>
      {showSkills && (
        <div className="mt-6 rounded-xl border border-[#e5e8df] bg-white px-5 py-5 md:px-6">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="!text-[16px] font-semibold tracking-[-0.5px]">
                Your mental toolkit<span className="text-[#a28cb7]">.</span>
              </h2>
              <p className="mt-1.5 text-[10px] text-[#999f8e]">
                A little stronger with every answer.
              </p>
            </div>
            <span className="hidden text-[7px] tracking-[1.2px] text-[#a5aa9c] sm:block">
              ACCURACY · AVERAGE ANSWER TIME
            </span>
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4 xl:gap-6">
            {skills.map((skill) => {
              const items = answers.filter((item) => item.op === skill.op)
              const accuracy = items.length
                ? Math.round((items.filter(isCorrect).length / items.length) * 100)
                : 0
              const speed = items.length
                ? (items.reduce((sum, item) => sum + item.ms, 0) / items.length / 1000).toFixed(1)
                : '—'
              return (
                <button
                  onClick={() => onPractice(skill.op)}
                  key={skill.op}
                  className="group text-left"
                >
                  <div className="mb-3 flex items-center gap-2">
                    <span
                      className={`grid h-7 w-7 place-items-center rounded-lg text-[21px] ${skill.tile}`}
                    >
                      {skill.op}
                    </span>
                    <strong className="text-[10px] font-medium text-[#6d7463]">{skill.name}</strong>
                    <span className="ml-auto text-[12px] text-[#bdc3b2] transition-transform group-hover:translate-x-1">
                      ↗
                    </span>
                  </div>
                  <div className="mb-2 flex justify-between text-[9px]">
                    <span className="text-[#7e8971]">
                      {items.length ? `${accuracy}% accuracy` : 'Ready to discover'}
                    </span>
                    <span className="text-[#a0a694]">
                      {speed}
                      {items.length ? 's / answer' : ''}
                    </span>
                  </div>
                  <div
                    className="h-1.5 overflow-hidden rounded-full bg-[#f0f2eb]"
                    role="progressbar"
                    aria-label={`${skill.name} accuracy`}
                    aria-valuenow={accuracy}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div
                      className={`h-full rounded-full ${skill.color}`}
                      style={{ width: `${accuracy}%` }}
                    />
                  </div>
                  <p className="mt-2 text-[8px] text-[#b0b5a7]">
                    {items.length
                      ? `${items.length} answers practiced`
                      : 'Your first round is a great start'}
                  </p>
                </button>
              )
            })}
          </div>
        </div>
      )}
    </section>
  )
}
