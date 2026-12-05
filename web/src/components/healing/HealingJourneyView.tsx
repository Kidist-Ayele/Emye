'use client'

import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { useRouter } from 'next/navigation'
import { ROUTES } from '@/constants/routes'
import { emit } from '@/lib/events'
import { secureGet, secureSet } from '@/lib/secure-storage'
import './HealingJourney.css'

type JourneyLesson = {
  id: string
  step: number
  title: string
  intro: string
  objectives: string[]
  durationSec: number
  initialSec?: number
}

const COURSE_TITLE = 'Healing Path: Understanding Trauma'

const LESSONS: JourneyLesson[] = [
  {
    id: 'step-1',
    step: 1,
    title: 'You Are Safe Here',
    intro:
      'Welcome to a calm space designed around your pace. Nothing is rushed here, and you are always in control of what you read or listen to.',
    objectives: [
      'Set your own pace and pause whenever you need a break',
      'Recognize that what happened was never your fault',
      'Practice one simple slow-breathing reset for steady focus',
    ],
    durationSec: 215,
  },
  {
    id: 'step-2',
    step: 2,
    title: 'Understanding Trauma',
    intro:
      'Trauma can affect your thoughts, emotions and body. You are not alone, and your reactions are valid.',
    objectives: [
      'Understand what trauma is and how it affects the nervous system',
      'Learn common emotional and physical reactions',
      'Discover healthy, grounding coping strategies',
    ],
    durationSec: 272,
    initialSec: 8,
  },
  {
    id: 'step-3',
    step: 3,
    title: 'Your Body Remembers',
    intro:
      'Tension, sudden startle responses, or exhaustion are normal ways the body tries to protect you after overwhelming stress.',
    objectives: [
      'Notice physical signals of stress without self-judgment',
      'Understand the fight, flight, and freeze responses',
      'Use gentle movement to release stored physical tension',
    ],
    durationSec: 248,
  },
  {
    id: 'step-4',
    step: 4,
    title: 'Grounding in the Present',
    intro:
      'When difficult memories feel close, grounding helps remind your mind and body that you are here in the present moment.',
    objectives: [
      'Practice the 5-4-3-2-1 sensory grounding exercise',
      'Identify calm anchors in your everyday surroundings',
      'Create a short personal plan for overwhelming moments',
    ],
    durationSec: 260,
  },
  {
    id: 'step-5',
    step: 5,
    title: 'Gentle Self-Compassion',
    intro:
      'Healing takes patience. Speaking to yourself with the kindness you would offer a close friend helps quiet self-blame.',
    objectives: [
      'Recognize unhelpful self-critical thoughts gently',
      'Replace harsh inner pressure with supportive language',
      'Build small daily moments of rest and care',
    ],
    durationSec: 235,
  },
  {
    id: 'step-6',
    step: 6,
    title: 'Rest and Sleep Support',
    intro:
      'Restless nights are very common during recovery. A quiet evening routine can signal safety to your nervous system.',
    objectives: [
      'Understand why sleep can feel difficult after trauma',
      'Try a soothing 3-minute wind-down breathing rhythm',
      'Prepare a simple comforting cue before bedtime',
    ],
    durationSec: 290,
  },
  {
    id: 'step-7',
    step: 7,
    title: 'Safe Boundaries & Trust',
    intro:
      'You decide what you share, when you share it, and who earns your trust. Clear boundaries protect your peace.',
    objectives: [
      'Identify what feels safe and respectful in daily interactions',
      'Practice simple phrases for saying no or pausing a conversation',
      'Recognize supportive people and verified care resources',
    ],
    durationSec: 255,
  },
  {
    id: 'step-8',
    step: 8,
    title: 'Hope, Step by Step',
    intro:
      'Recovery is not a straight line, and every small step counts. Look back at the care you have given yourself so far.',
    objectives: [
      'Reflect on the strengths and tools you now carry',
      'Choose one gentle practice to keep in your weekly routine',
      'Explore next steps in journaling, support, or future skills',
    ],
    durationSec: 240,
  },
]

type SavedProgress = {
  currentStep: number
  completedSteps: number[]
}

function formatTime(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds))
  const mins = Math.floor(s / 60)
  const secs = s % 60
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

function ArrowLeftIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M19 12H5" />
      <path d="m11 6-6 6 6 6" />
    </svg>
  )
}

function ArrowRightIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  )
}

function CheckCircleIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="m8.8 12.3 2.2 2.2 4.4-4.6" />
    </svg>
  )
}

function PlayIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style={{ marginLeft: 2 }}>
      <path d="M7.5 5.2v13.6a1 1 0 0 0 1.52.85l10.6-6.8a1 1 0 0 0 0-1.7L9.02 4.35a1 1 0 0 0-1.52.85Z" />
    </svg>
  )
}

function PauseIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <rect x="6.5" y="5" width="4" height="14" rx="1.2" />
      <rect x="13.5" y="5" width="4" height="14" rx="1.2" />
    </svg>
  )
}

function VolumeIcon({ muted }: { muted: boolean }) {
  return muted ? (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M11 5 6 9H3v6h3l5 4V5Z" />
      <path d="m22 9-6 6" />
      <path d="m16 9 6 6" />
    </svg>
  ) : (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M11 5 6 9H3v6h3l5 4V5Z" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7" />
      <path d="M18.5 6a8.5 8.5 0 0 1 0 12" />
    </svg>
  )
}

export function HealingJourneyView({ initialLessonId }: { initialLessonId?: string; pathId?: string }) {
  const router = useRouter()
  const [step, setStep] = useState<number>(() => {
    if (initialLessonId) {
      const found = LESSONS.find((l) => l.id === initialLessonId || String(l.step) === initialLessonId)
      if (found) return found.step
    }
    return 2
  })
  const [completed, setCompleted] = useState<number[]>([1])
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(false)
  const [elapsedSec, setElapsedSec] = useState<number>(8)
  const timerRef = useRef<number | null>(null)

  const lesson = LESSONS[step - 1] ?? LESSONS[1]
  const totalSteps = LESSONS.length
  const coursePct = Math.min(100, Math.round((lesson.step / totalSteps) * 100))
  const audioPct = Math.min(100, Math.round((elapsedSec / lesson.durationSec) * 100))

  useEffect(() => {
    if (initialLessonId) {
      const found = LESSONS.find((l) => l.id === initialLessonId || String(l.step) === initialLessonId)
      if (found) {
        setStep(found.step)
        setElapsedSec(found.initialSec ?? 0)
        setPlaying(false)
      }
      return
    }
    let mounted = true
    secureGet<SavedProgress>('course:progress')
      .then((saved) => {
        if (!mounted || !saved) return
        if (saved.currentStep >= 1 && saved.currentStep <= LESSONS.length) {
          setStep(saved.currentStep)
          const target = LESSONS[saved.currentStep - 1]
          setElapsedSec(target?.initialSec ?? 0)
        }
        if (Array.isArray(saved.completedSteps)) {
          setCompleted(saved.completedSteps)
        }
      })
      .catch(() => {})
    return () => {
      mounted = false
    }
  }, [initialLessonId])

  useEffect(() => {
    if (!playing) {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current)
        timerRef.current = null
      }
      return
    }
    timerRef.current = window.setInterval(() => {
      setElapsedSec((prev) => {
        if (prev + 1 >= lesson.durationSec) {
          setPlaying(false)
          return lesson.durationSec
        }
        return prev + 1
      })
    }, 1000)
    return () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current)
        timerRef.current = null
      }
    }
  }, [playing, lesson.durationSec])

  async function goToStep(nextStep: number, markCurrentComplete: boolean) {
    const nextCompleted =
      markCurrentComplete && !completed.includes(lesson.step)
        ? [...completed, lesson.step]
        : completed

    if (markCurrentComplete) {
      setCompleted(nextCompleted)
      emit('lesson.completed', { lessonId: lesson.id, step: lesson.step })
    }

    if (nextStep > totalSteps) {
      await secureSet('course:progress', { currentStep: totalSteps, completedSteps: nextCompleted }).catch(() => {})
      router.push(ROUTES.DASHBOARD)
      return
    }

    const clamped = Math.max(1, Math.min(totalSteps, nextStep))
    setStep(clamped)
    setPlaying(false)
    setElapsedSec(LESSONS[clamped - 1]?.initialSec ?? 0)
    await secureSet('course:progress', { currentStep: clamped, completedSteps: nextCompleted }).catch(() => {})
  }

  function handleScrub(e: MouseEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect()
    if (rect.width <= 0) return
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
    setElapsedSec(Math.round(ratio * lesson.durationSec))
  }

  return (
    <main id="main-content" className="sb-healing" aria-label={lesson.title}>
      <div className="hj-course-bar">
        <span className="hj-course-name">{COURSE_TITLE}</span>
        <div className="hj-course-progress">
          <div
            className="hj-course-track"
            role="progressbar"
            aria-valuenow={lesson.step}
            aria-valuemin={1}
            aria-valuemax={totalSteps}
            aria-label={`Lesson ${lesson.step} of ${totalSteps}`}
          >
            <div className="hj-course-fill" style={{ width: `${coursePct}%` }} />
          </div>
          <span className="hj-course-count">
            {lesson.step} / {totalSteps}
          </span>
        </div>
      </div>

      <div className="hj-grid">
        <div>
          <h1 className="hj-title">{lesson.title}</h1>
          <p className="hj-intro">{lesson.intro}</p>

          <section className="hj-objectives-card" aria-labelledby="objectives-heading">
            <h2 id="objectives-heading" className="hj-objectives-title">
              Learning objectives:
            </h2>
            <ul className="hj-objectives-list">
              {lesson.objectives.map((obj) => (
                <li key={obj} className="hj-objective-item">
                  <span className="hj-objective-check">
                    <CheckCircleIcon />
                  </span>
                  <span>{obj}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="hj-audio-card" aria-label={`Audio Guide — Lesson ${lesson.step}`}>
            <button
              type="button"
              className="hj-play-btn"
              aria-label={playing ? `Pause Audio Guide Lesson ${lesson.step}` : `Play Audio Guide Lesson ${lesson.step}`}
              onClick={() => setPlaying((p) => !p)}
            >
              {playing ? <PauseIcon /> : <PlayIcon />}
            </button>

            <div className="hj-audio-middle">
              <p className="hj-audio-title">Audio Guide — Lesson {lesson.step}</p>
              <div className="hj-audio-bar-row">
                <span className="hj-time">{formatTime(elapsedSec)}</span>
                <div
                  className="hj-scrubber"
                  role="slider"
                  tabIndex={0}
                  aria-label="Audio progress"
                  aria-valuemin={0}
                  aria-valuemax={lesson.durationSec}
                  aria-valuenow={elapsedSec}
                  onClick={handleScrub}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowRight') setElapsedSec((s) => Math.min(lesson.durationSec, s + 10))
                    if (e.key === 'ArrowLeft') setElapsedSec((s) => Math.max(0, s - 10))
                  }}
                >
                  <div className="hj-scrubber-fill" style={{ width: `${audioPct}%` }} />
                </div>
                <span className="hj-time">{formatTime(lesson.durationSec)}</span>
              </div>
            </div>

            <button
              type="button"
              className="hj-mute-btn"
              aria-label={muted ? 'Unmute audio guide' : 'Mute audio guide'}
              onClick={() => setMuted((m) => !m)}
            >
              <VolumeIcon muted={muted} />
            </button>
          </section>

          <div className="hj-pager">
            <button
              type="button"
              className="hj-prev-btn"
              disabled={lesson.step <= 1}
              onClick={() => void goToStep(lesson.step - 1, false)}
            >
              <ArrowLeftIcon />
              <span>Previous</span>
            </button>

            <button
              type="button"
              className="hj-next-btn"
              onClick={() => void goToStep(lesson.step + 1, true)}
            >
              <span>{lesson.step >= totalSteps ? 'Finish' : 'Next'}</span>
              <ArrowRightIcon />
            </button>
          </div>
        </div>

        <div className="hj-media-card">
          <img
            src="/images/healing/healing-journey.jpg"
            alt="Calm illustration of a woman in an ivory shawl wrapping her arms in a supportive embrace, surrounded by olive branches"
            className="hj-media-img"
          />
        </div>
      </div>
    </main>
  )
}
