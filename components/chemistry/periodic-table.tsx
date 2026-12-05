'use client'

import { useState, useMemo, useEffect, useRef } from 'react'
import {
  ELEMENTS,
  FIRST_20_ELEMENTS,
  CATEGORY_LABELS,
  CATEGORY_COLORS,
  type ChemicalElement,
  type ElementCategory,
} from '@/lib/chemistry/periodic-table-data'
import { Search, X, Atom, HelpCircle, CheckCircle2, RotateCcw, Flame } from 'lucide-react'

interface PeriodicTableProps {
  initialFocus?: 'first-20' | 'all'
  highlightElements?: string[]
  caption?: string
  className?: string
}

// Interactive Bohr Atom SVG Visualizer
function BohrAtomModel({ element }: { element: ChemicalElement }) {
  const shells = element.shells
  const valenceCount = shells[shells.length - 1] ?? 1
  const periodCount = shells.length
  // Fit every orbit inside the 200x200 viewBox: with a fixed 17px step, the
  // 5th-7th shells were drawn outside it and got clipped.
  const innerRadius = 26
  const outerRadius = 82
  const shellStep = shells.length > 1 ? (outerRadius - innerRadius) / (shells.length - 1) : 0

  // Generate plain English explanation based on valence electrons
  const getValenceNote = () => {
    if (valenceCount === 8 || (element.z === 2 && valenceCount === 2)) {
      return 'Complete, stable outer shell (Octet/Duet). Chemically unreactive.'
    }
    if (valenceCount <= 3) {
      return `Easily loses ${valenceCount} outer electron${valenceCount > 1 ? 's' : ''} to form a +${valenceCount} cation (${element.s}${valenceCount > 1 ? `^${valenceCount}+` : '+'}).`
    }
    if (valenceCount >= 5) {
      const gain = 8 - valenceCount
      return `Needs to gain ${gain} electron${gain > 1 ? 's' : ''} to complete its octet, forming a -${gain} anion (${element.s}${gain > 1 ? `^${gain}-` : '-'}).`
    }
    return 'Shares 4 electrons through covalent bonding (forms 4 bonds).'
  }

  return (
    <div className="flex flex-col items-center sm:flex-row sm:items-center sm:gap-6 bg-white p-3.5 rounded-xl border border-slate-200/80">
      {/* SVG Bohr Atom */}
      <div className="relative flex shrink-0 items-center justify-center">
        <svg viewBox="0 0 200 200" className="h-44 w-44">
          {/* Central Nucleus */}
          <circle cx="100" cy="100" r="18" className="fill-blue-600 shadow-sm" />
          <text
            x="100"
            y="97"
            textAnchor="middle"
            className="fill-white font-heading text-xs font-bold"
          >
            {element.s}
          </text>
          <text
            x="100"
            y="109"
            textAnchor="middle"
            className="fill-blue-100 font-mono text-[9px] font-semibold"
          >
            {element.z}p⁺
          </text>

          {/* Concentric Shells & Orbiting Electrons */}
          {shells.map((count, sIdx) => {
            const radius = innerRadius + sIdx * shellStep
            const isValence = sIdx === shells.length - 1

            return (
              <g key={sIdx}>
                {/* Orbit Path */}
                <circle
                  cx="100"
                  cy="100"
                  r={radius}
                  fill="none"
                  stroke={isValence ? '#3B82F6' : '#CBD5E1'}
                  strokeWidth={isValence ? '1.5' : '1'}
                  strokeDasharray={isValence ? 'none' : '3 3'}
                  opacity={isValence ? 1 : 0.75}
                />

                {/* Electrons on this orbit */}
                {Array.from({ length: count }, (_, eIdx) => {
                  const angle = (2 * Math.PI * eIdx) / count - Math.PI / 2
                  const ex = 100 + radius * Math.cos(angle)
                  const ey = 100 + radius * Math.sin(angle)

                  return (
                    <circle
                      key={eIdx}
                      cx={ex}
                      cy={ey}
                      r={isValence ? 3.5 : 2.5}
                      className={isValence ? 'fill-blue-600 stroke-white stroke-1' : 'fill-slate-500'}
                    />
                  )
                })}
              </g>
            )
          })}
        </svg>
      </div>

      {/* The Plain-English "Aha!" Rule Box */}
      <div className="mt-2 sm:mt-0 flex flex-col gap-1.5 text-xs text-slate-700">
        <div className="rounded-lg bg-blue-50/70 border border-blue-200/60 p-2 text-blue-950 font-medium">
          <span className="block font-bold text-blue-700 mb-0.5">
            💡 How to read this atom:
          </span>
          <div className="space-y-1 text-[11px] leading-tight">
            <p>
              • <strong>{periodCount} Ring{periodCount === 1 ? '' : 's'}</strong>{' '}
              {periodCount === element.p
                ? <> = Period {element.p} (number of electron shells)</>
                : <> (Period {element.p} has {periodCount} drawn electron shells)</>}
            </p>
            <p>
              • <strong>{valenceCount} Outer Dot{valenceCount > 1 ? 's' : ''} = Group {element.g}</strong> (valence electrons)
            </p>
            <p className="text-blue-900 font-semibold pt-0.5">
              • {getValenceNote()}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

// One cell of the compact 118-element table. Shared by the main grid and the
// f-block rows so the two always look identical.
function CompactElementButton({
  element,
  isHighlighted,
  isSelected,
  onSelect,
  className = '',
}: {
  element: ChemicalElement
  isHighlighted: boolean
  isSelected: boolean
  onSelect: (el: ChemicalElement) => void
  className?: string
}) {
  const colors = CATEGORY_COLORS[element.c]
  return (
    <button
      type="button"
      onClick={() => onSelect(element)}
      title={`${element.n} (${element.s})`}
      className={`flex h-12 flex-col justify-between rounded-md border p-1 text-left transition-all active:scale-95 hover:scale-110 hover:z-20 hover:shadow-md ${colors.bg} ${colors.border} ${
        isHighlighted ? 'ring-2 ring-blue-500 ring-offset-1 z-10' : ''
      } ${isSelected ? 'ring-2 ring-slate-900 z-10' : ''} ${className}`}
    >
      <span className="font-mono text-[8px] font-bold text-slate-500 leading-none">
        {element.z}
      </span>
      <span className={`text-center font-heading text-xs font-bold leading-none ${colors.text}`}>
        {element.s}
      </span>
      <span className="text-center font-mono text-[7px] text-slate-400 truncate leading-none">
        {Math.round(element.m)}
      </span>
    </button>
  )
}

// Curated JAMB/WAEC active recall questions
const QUIZ_QUESTIONS = [
  {
    q: 'Which element has 3 electron shells and 2 valence electrons [2, 8, 2]?',
    targetZ: 12, // Mg
    hint: 'Burns with a dazzling white flame; in Period 3, Group 2.',
  },
  {
    q: 'Which element is an Alkali Metal in Period 3 with configuration [2, 8, 1]?',
    targetZ: 11, // Na
    hint: 'Kept under paraffin oil; Group 1 metal.',
  },
  {
    q: 'Which Halogen gas has 7 valence electrons in Period 3 [2, 8, 7]?',
    targetZ: 17, // Cl
    hint: 'Used as a disinfectant and water sterilizer.',
  },
  {
    q: 'Which Noble Gas has only 2 electrons in its single complete shell [2]?',
    targetZ: 2, // He
    hint: 'Used in weather balloons; lighter than air.',
  },
  {
    q: 'Which element in Period 2 has 4 valence electrons [2, 4] and forms endless chains?',
    targetZ: 6, // C
    hint: 'The basis of all organic chemistry.',
  },
  {
    q: 'Which element has atomic number 8 and needs 2 electrons to complete its octet [2, 6]?',
    targetZ: 8, // O
    hint: 'Essential for respiration; valency is -2.',
  },
  {
    q: 'Which element in Period 4, Group 2 has configuration [2, 8, 8, 2] and is vital for bones?',
    targetZ: 20, // Ca
    hint: 'Forms quicklime (CaO) and limestone (CaCO₃).',
  },
  {
    q: 'Which element has the highest electronegativity (3.98) in Group 7 [2, 7]?',
    targetZ: 9, // F
    hint: 'Most reactive non-metal, always -1 oxidation state.',
  },
  {
    q: 'Which element has atomic number 13 and is extracted by electrolysis of Bauxite?',
    targetZ: 13, // Al
    hint: 'Lightweight metal with 3 valence electrons [2, 8, 3].',
  },
  {
    q: 'Which Noble Gas in Period 3 has configuration [2, 8, 8] and fills light bulbs?',
    targetZ: 18, // Ar
    hint: 'Most abundant noble gas in Earth atmosphere.',
  },
]

export default function PeriodicTable({
  initialFocus = 'first-20',
  highlightElements = [],
  caption,
  className = '',
}: PeriodicTableProps) {
  const [viewMode, setViewMode] = useState<'first-20' | 'all'>(initialFocus)
  const [selectedCategory, setSelectedCategory] = useState<ElementCategory | 'all'>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [activeElement, setActiveElement] = useState<ChemicalElement | null>(null)

  // Quiz Mode State
  const [isQuizMode, setIsQuizMode] = useState(false)
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0)
  const [quizScore, setQuizScore] = useState(0)
  const [quizFeedback, setQuizFeedback] = useState<{ correct: boolean; msg: string } | null>(null)
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Normalize highlight set
  const highlightSet = useMemo(() => {
    return new Set(highlightElements.map((s) => s.trim().toUpperCase()))
  }, [highlightElements])

  // Current quiz question (safe fallback)
  const currentQ = (QUIZ_QUESTIONS[currentQuestionIdx] ?? QUIZ_QUESTIONS[0])!

  // Filter elements
  const displayedElements = useMemo(() => {
    const baseList = viewMode === 'first-20' ? FIRST_20_ELEMENTS : ELEMENTS
    // Quiz mode hides the filter controls, so it must not honour their state:
    // a leftover search would hide the element the question asks for.
    if (isQuizMode) return baseList
    const query = searchQuery.trim().toLowerCase()

    return baseList.filter((el) => {
      if (selectedCategory !== 'all' && el.c !== selectedCategory) return false
      if (query) {
        const matchesSymbol = el.s.toLowerCase() === query
        const matchesName = el.n.toLowerCase().includes(query)
        const matchesZ = String(el.z) === query
        return matchesSymbol || matchesName || matchesZ
      }
      return true
    })
  }, [viewMode, selectedCategory, searchQuery, isQuizMode])

  // Handle element click in normal mode vs quiz mode
  const handleElementClick = (el: ChemicalElement) => {
    if (isQuizMode) {
      if (el.z === currentQ.targetZ) {
        setQuizScore((s) => s + 1)
        setQuizFeedback({
          correct: true,
          msg: `🎉 Correct! ${el.n} (${el.s}) has atomic number ${el.z} and configuration [${el.shells.join(', ')}].`,
        })
        // One pending advance at a time: a second correct tap must not queue
        // a second jump.
        if (advanceTimer.current) clearTimeout(advanceTimer.current)
        advanceTimer.current = setTimeout(() => {
          setQuizFeedback(null)
          setCurrentQuestionIdx((i) => (i + 1) % QUIZ_QUESTIONS.length)
        }, 1600)
      } else {
        setQuizFeedback({
          correct: false,
          msg: `❌ Not quite. That was ${el.n} (${el.s}) with configuration [${el.shells.join(', ')}]. Try again. Hint: ${currentQ.hint}`,
        })
      }
      return
    }

    setActiveElement(el)
  }

  // Never leave a timer running after the component unmounts.
  useEffect(() => () => {
    if (advanceTimer.current) clearTimeout(advanceTimer.current)
  }, [])

  // Auto-close detail drawer on escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveElement(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className={`w-full rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-sm sm:p-5 ${className}`}>
      {/* Header & Controls */}
      <div className="flex flex-col gap-3 pb-3 border-b border-slate-100 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <Atom className="h-4 w-4" />
            </span>
            <h3 className="font-heading text-lg font-bold text-slate-900">
              Interactive Periodic Table
            </h3>
          </div>
          {caption && <p className="mt-0.5 text-xs text-slate-500">{caption}</p>}
        </div>

        {/* View Mode & Quiz Mode Buttons */}
        <div className="flex flex-wrap items-center gap-1.5">
          {/* Quiz Mode Button */}
          <button
            type="button"
            onClick={() => {
              if (advanceTimer.current) clearTimeout(advanceTimer.current)
              setIsQuizMode(!isQuizMode)
              setQuizFeedback(null)
              setActiveElement(null)
            }}
            className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-all shadow-xs ${
              isQuizMode
                ? 'bg-amber-500 text-white'
                : 'bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200/70'
            }`}
          >
            <HelpCircle className="h-3.5 w-3.5" />
            <span>{isQuizMode ? 'Exit Quiz Mode' : '🎮 Quiz Drill'}</span>
          </button>

          {/* First 20 vs 118 Toggle */}
          {!isQuizMode && (
            <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setViewMode('first-20')}
                className={`rounded-lg px-2.5 py-1 transition-all ${
                  viewMode === 'first-20'
                    ? 'bg-white text-blue-600 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                First 20 Elements
              </button>
              <button
                type="button"
                onClick={() => setViewMode('all')}
                className={`rounded-lg px-2.5 py-1 transition-all ${
                  viewMode === 'all'
                    ? 'bg-white text-blue-600 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All 118
              </button>
            </div>
          )}
        </div>
      </div>

      {/* QUIZ MODE BANNER */}
      {isQuizMode && (
        <div className="mt-3.5 rounded-xl border border-amber-300 bg-amber-50/80 p-3.5 text-amber-950">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="flex items-center gap-1 text-xs font-bold text-amber-800 uppercase tracking-wider">
              <Flame className="h-3.5 w-3.5 text-amber-600" />
              <span>Question {currentQuestionIdx + 1} of {QUIZ_QUESTIONS.length}</span>
            </span>
            <span className="font-mono text-xs font-bold bg-white/90 px-2 py-0.5 rounded-md border border-amber-200">
              Score: {quizScore}
            </span>
          </div>
          <p className="font-heading text-sm sm:text-base font-bold text-slate-900">
            {currentQ.q}
          </p>
          <p className="mt-1 text-[11px] text-amber-800/80 italic">
            Tap the matching element on the grid below.
          </p>

          {quizFeedback && (
            <div
              role="status"
              aria-live="polite"
              className={`mt-2.5 flex items-center gap-2 rounded-lg p-2.5 text-xs font-semibold animate-in fade-in ${
                quizFeedback.correct
                  ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                  : 'bg-rose-100 text-rose-900 border border-rose-300'
              }`}
            >
              {quizFeedback.correct ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
              ) : (
                <RotateCcw className="h-4 w-4 shrink-0 text-rose-700" />
              )}
              <span>{quizFeedback.msg}</span>
            </div>
          )}
        </div>
      )}

      {/* Search and Category Filter Toolbar (Normal Mode) */}
      {!isQuizMode && (
        <div className="mt-3 flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search elements by name, symbol or atomic number"
              placeholder="Search by name, symbol (e.g. Na, Fe), or atomic #..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-1.5 pl-8 pr-8 text-xs font-medium text-slate-800 placeholder-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs no-scrollbar">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`shrink-0 rounded-lg px-2.5 py-1 font-semibold transition-all ${
                selectedCategory === 'all'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              All
            </button>
            {(Object.keys(CATEGORY_LABELS) as ElementCategory[]).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`shrink-0 rounded-lg px-2.5 py-1 font-semibold transition-all ${
                  selectedCategory === cat
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Grid View: FIRST 20 MODE (Mobile Friendly Responsive Grid) */}
      {viewMode === 'first-20' ? (
        <div className="mt-4">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-5">
            {displayedElements.map((el) => {
              const colors = CATEGORY_COLORS[el.c]
              const isHighlighted = highlightSet.has(el.s.toUpperCase())
              const isSelected = activeElement?.z === el.z

              return (
                <button
                  key={el.z}
                  type="button"
                  onClick={() => handleElementClick(el)}
                  className={`group relative flex min-h-[76px] flex-col justify-between rounded-xl border p-2.5 text-left transition-all active:scale-95 hover:scale-[1.02] hover:shadow-md ${
                    colors.bg
                  } ${colors.border} ${
                    isHighlighted ? 'ring-2 ring-blue-500 ring-offset-1' : ''
                  } ${isSelected ? 'ring-2 ring-slate-900 shadow-md' : ''}`}
                >
                  <div className="flex items-start justify-between">
                    <span className="font-mono text-[11px] font-bold text-slate-500">
                      {el.z}
                    </span>
                    <span className="font-mono text-[10px] font-semibold text-slate-400">
                      {el.m.toFixed(2)}
                    </span>
                  </div>

                  <div className="my-1 text-center">
                    <span className={`block font-heading text-2xl font-bold tracking-tight ${colors.text}`}>
                      {el.s}
                    </span>
                    <span className="block truncate text-xs font-semibold text-slate-700">
                      {el.n}
                    </span>
                  </div>

                  <div className="mt-0.5 flex items-center justify-between border-t border-slate-200/60 pt-1 text-[10px]">
                    <span className="font-mono font-bold text-slate-600">
                      [{el.shells.join(', ')}]
                    </span>
                    <span className="truncate font-semibold text-slate-500">
                      Val: {el.val}
                    </span>
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      ) : (
        /* Grid View: FULL 118 ELEMENTS IUPAC TABLE */
        <div className="mt-4 overflow-x-auto pb-2">
          <div className="min-w-[760px]">
            <div className="grid grid-cols-18 gap-1 text-center font-mono">
              {Array.from({ length: 18 }, (_, i) => (
                <div key={i} className="py-1 text-[10px] font-bold text-slate-400">
                  {i + 1}
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-1">
              {Array.from({ length: 7 }, (_, pIdx) => {
                const period = pIdx + 1
                return (
                  <div key={period} className="flex gap-1">
                    {Array.from({ length: 18 }, (_, gIdx) => {
                      const group = gIdx + 1
                      // Lanthanides and actinides live in their own rows below,
                      // so this cell is a marker instead of a 15-element pile-up.
                      const isFBlockSlot = (period === 6 || period === 7) && group === 3
                      if (isFBlockSlot) {
                        return (
                          <div
                            key={group}
                            className="flex h-12 w-[calc((100%-17*4px)/18)] items-center justify-center rounded-md border border-dashed border-slate-200 text-[8px] font-bold text-slate-400"
                          >
                            {period === 6 ? '57–71' : '89–103'}
                          </div>
                        )
                      }
                      const el = ELEMENTS.find((e) => e.p === period && e.g === group)
                      if (!el) {
                        return <div key={group} className="h-12 w-[calc((100%-17*4px)/18)]" />
                      }
                      return (
                        <CompactElementButton
                          key={el.z}
                          element={el}
                          isHighlighted={highlightSet.has(el.s.toUpperCase())}
                          isSelected={activeElement?.z === el.z}
                          onSelect={handleElementClick}
                          className="w-[calc((100%-17*4px)/18)]"
                        />
                      )
                    })}
                  </div>
                )
              })}
            </div>

            {/* f-block rows: the 28 elements the main grid used to hide */}
            <div className="mt-2 flex flex-col gap-1 border-t border-dashed border-slate-200 pt-2">
              {[
                { label: 'La–Lu', elements: ELEMENTS.filter((e) => e.z >= 57 && e.z <= 71) },
                { label: 'Ac–Lr', elements: ELEMENTS.filter((e) => e.z >= 89 && e.z <= 103) },
              ].map(({ label, elements }) => (
                <div key={label} className="grid grid-cols-18 items-center gap-1">
                  <span className="col-span-3 pr-1 text-right font-mono text-[8px] font-bold text-slate-400">
                    {label}
                  </span>
                  {elements.map((el) => (
                    <CompactElementButton
                      key={el.z}
                      element={el}
                      isHighlighted={highlightSet.has(el.s.toUpperCase())}
                      isSelected={activeElement?.z === el.z}
                      onSelect={handleElementClick}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ELEMENT INSPECTOR (Responsive: Mobile Bottom Sheet + Desktop Card) */}
      {activeElement && !isQuizMode && (
        <>
          {/* Backdrop on mobile */}
          <div
            className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-xs md:hidden"
            onClick={() => setActiveElement(null)}
          />

          {/* Drawer Sheet on Mobile / Inline Card on Desktop */}
          <div className="fixed inset-x-0 bottom-0 z-50 max-h-[85vh] overflow-y-auto rounded-t-3xl border-t border-slate-200 bg-slate-50 p-5 shadow-2xl animate-in slide-in-from-bottom duration-300 md:static md:mt-5 md:max-h-none md:rounded-2xl md:border md:border-slate-200 md:p-5 md:shadow-xs">
            {/* Mobile Drag Indicator */}
            <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-slate-300 md:hidden" />

            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-14 w-14 flex-col items-center justify-center rounded-2xl border font-heading shadow-xs ${
                    CATEGORY_COLORS[activeElement.c].bg
                  } ${CATEGORY_COLORS[activeElement.c].border}`}
                >
                  <span className="font-mono text-[10px] font-bold text-slate-500 leading-none">
                    {activeElement.z}
                  </span>
                  <span className="text-xl font-bold text-slate-900 leading-none mt-0.5">
                    {activeElement.s}
                  </span>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-heading text-lg font-bold text-slate-900">
                      {activeElement.n}
                    </h4>
                    <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-[10px] font-bold text-slate-700">
                      {CATEGORY_LABELS[activeElement.c]}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Relative Atomic Mass: <strong className="text-slate-800">{activeElement.m}</strong> &bull; Period {activeElement.p}, Group {activeElement.g}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveElement(null)}
                aria-label="Close element details"
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* BOHR ATOM MODEL: Visualizing Concentric Rings & Plain English Rule */}
            <div className="mt-4">
              <BohrAtomModel element={activeElement} />
            </div>

            {/* HIGH YIELD JAMB EXAM SECRET TIP */}
            {activeElement.tip && (
              <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-900">
                <span className="font-bold text-amber-950 block mb-0.5">
                  📌 Direct Exam Takeaway:
                </span>
                <span>{activeElement.tip}</span>
              </div>
            )}

            {/* Chemistry Specs Grid */}
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
              <div className="rounded-xl bg-white p-2.5 border border-slate-200/70">
                <span className="block text-[10px] font-bold text-slate-400 uppercase">Shell Structure (K, L, M, N)</span>
                <span className="font-mono font-bold text-slate-800">
                  {activeElement.shells.join(' : ')}
                </span>
              </div>
              <div className="rounded-xl bg-white p-2.5 border border-slate-200/70">
                <span className="block text-[10px] font-bold text-slate-400 uppercase">spdf Configuration</span>
                <span className="font-mono font-bold text-slate-800 truncate block">
                  {activeElement.cfg}
                </span>
              </div>
              <div className="rounded-xl bg-white p-2.5 border border-slate-200/70">
                <span className="block text-[10px] font-bold text-slate-400 uppercase">Valency / Oxidation</span>
                <span className="font-mono font-bold text-slate-800">
                  {activeElement.val}
                </span>
              </div>
              <div className="rounded-xl bg-white p-2.5 border border-slate-200/70">
                <span className="block text-[10px] font-bold text-slate-400 uppercase">State & Electronegativity</span>
                <span className="font-semibold text-slate-800 capitalize">
                  {activeElement.st} {activeElement.en !== null ? `(${activeElement.en} Pauling)` : ''}
                </span>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
