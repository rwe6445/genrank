'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import { PASSAGE, PASSAGE_SOURCE } from '@/lib/passage'
import { MINUTES, PRESETS, countChars, speedText } from '@/lib/reading'
import { useReader } from '@/lib/store'

const SECONDS = 30
const sentences = PASSAGE.map((p) => p.split(/(?<=[.!?])\s+/))
const ends: number[][] = (() => { let n = 0; return sentences.map((ss) => ss.map((s) => (n += countChars(s)))) })()
const TOTAL = ends.at(-1)!.at(-1)!

export function SpeedPanel({ compact = false }: { compact?: boolean }) {
  const { speed, minutes, setSpeed, setMinutes } = useReader()
  const [mode, setMode] = useState<null | 'screen' | 'page'>(null)
  const [open, setOpen] = useState(!compact)
  if (!open) return (
    <section className="speed slim" aria-label="내 읽기 속도">
      <p className="speed-now"><span className="label">내 속도</span><strong>{speedText(speed)}</strong><span className="muted">자기 전 {minutes}분</span>
        <button className="link" onClick={() => setOpen(true)}>바꾸기</button></p>
    </section>
  )
  return (
    <section className="speed" aria-label="내 읽기 속도">
      <p className="speed-now">
        <span className="label">내 속도</span>
        <strong>{speedText(speed)}</strong>
        <span className="muted">{speed.kind === 'preset' ? `어림값(${PRESETS[speed.id].label})` : speed.kind === 'screen' ? '화면에서 잰 값' : '내 책으로 잰 값'}</span>
      </p>
      {mode === null && (
        <div className="speed-actions">
          <button className="btn primary" onClick={() => setMode('screen')}>30초 읽고 내 속도 재기</button>
          <button className="btn" onClick={() => setMode('page')}>들고 있는 책 한 쪽으로 재기</button>
        </div>
      )}
      {mode === 'screen' && <ScreenTest onDone={(cpm) => { setSpeed({ kind: 'screen', cpm, at: new Date().toISOString() }); setMode(null) }} onCancel={() => setMode(null)} />}
      {mode === 'page' && <PageTest onDone={(sec) => { setSpeed({ kind: 'page', secPerPage: sec, at: new Date().toISOString() }); setMode(null) }} onCancel={() => setMode(null)} />}
      {mode === null && (
        <div className="chips" role="group" aria-label="재지 않고 고르기">
          <span className="label">재지 않고 고르기</span>
          {(Object.keys(PRESETS) as (keyof typeof PRESETS)[]).map((id) => (
            <button key={id} className="chip" aria-pressed={speed.kind === 'preset' && speed.id === id} onClick={() => setSpeed({ kind: 'preset', id, cpm: PRESETS[id].cpm })}>{PRESETS[id].label}</button>
          ))}
        </div>
      )}
      <div className="chips" role="group" aria-label="하루에 읽는 시간">
        <span className="label">자기 전에</span>
        {MINUTES.map((m) => <button key={m} className="chip" aria-pressed={minutes === m} onClick={() => setMinutes(m)}>{m}분</button>)}
      </div>
    </section>
  )
}

function ScreenTest({ onDone, onCancel }: { onDone: (cpm: number) => void; onCancel: () => void }) {
  const [phase, setPhase] = useState<'ready' | 'run' | 'pick'>('ready')
  const [left, setLeft] = useState(SECONDS)
  const [err, setErr] = useState('')
  const t0 = useRef(0)
  useEffect(() => {
    if (phase !== 'run') return
    const id = setInterval(() => {
      const l = SECONDS - (performance.now() - t0.current) / 1000
      if (l <= 0) { setLeft(0); setPhase('pick'); clearInterval(id) } else setLeft(l)
    }, 100)
    return () => clearInterval(id)
  }, [phase])
  const finish = (chars: number, seconds: number) => {
    const cpm = Math.round((chars / seconds) * 60)
    if (cpm < 100 || cpm > 3000) { setErr('값이 너무 낮거나 높게 나왔습니다. 평소 속도로 한 번 더 재 보세요.'); setPhase('ready'); setLeft(SECONDS); return }
    onDone(cpm)
  }
  return (
    <div className="test">
      {phase === 'ready' && (
        <>
          <p>시작을 누르면 글이 나옵니다. 평소 책 읽듯 속으로 읽으세요. 30초 뒤에 어디까지 읽었는지 묻습니다.</p>
          {err && <p className="warn" role="alert">{err}</p>}
          <div className="speed-actions">
            <button className="btn primary" onClick={() => { t0.current = performance.now(); setErr(''); setPhase('run') }}>시작</button>
            <button className="btn" onClick={onCancel}>그만두기</button>
          </div>
        </>
      )}
      {phase !== 'ready' && (
        <>
          <div className="timer" aria-live="polite">
            <div className="timer-bar"><i style={{ width: `${(left / SECONDS) * 100}%` }} /></div>
            <span>{phase === 'run' ? `${Math.ceil(left)}초` : '30초가 지났습니다. 마지막으로 읽은 문장을 누르세요.'}</span>
          </div>
          <div className={`passage ${phase}`}>
            {sentences.map((ss, i) => (
              <p key={i}>
                {ss.map((s, j) => phase === 'pick'
                  ? <span key={j} role="button" tabIndex={0} className="sent" onClick={() => finish(ends[i][j], SECONDS)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && finish(ends[i][j], SECONDS)}>{s} </span>
                  : <span key={j}>{s} </span>)}
              </p>
            ))}
            <p className="cite">{PASSAGE_SOURCE.author}, 「{PASSAGE_SOURCE.title}」({PASSAGE_SOURCE.year}) 첫머리 · <a href={PASSAGE_SOURCE.url} rel="noopener">위키문헌</a></p>
          </div>
          {phase === 'run' && <button className="btn" onClick={() => finish(TOTAL, (performance.now() - t0.current) / 1000)}>끝까지 다 읽었어요</button>}
        </>
      )}
    </div>
  )
}

function PageTest({ onDone, onCancel }: { onDone: (sec: number) => void; onCancel: () => void }) {
  const [t0, setT0] = useState<number | null>(null)
  const [now, setNow] = useState(0)
  const [err, setErr] = useState('')
  useEffect(() => { if (t0 == null) return; const id = setInterval(() => setNow(performance.now()), 200); return () => clearInterval(id) }, [t0])
  const sec = useMemo(() => (t0 == null ? 0 : Math.max(0, (now - t0) / 1000)), [now, t0])
  return (
    <div className="test">
      <p>책을 펴고, 글이 꽉 찬 쪽의 첫 줄에서 시작을 누르세요. 그 쪽을 다 읽으면 멈춤을 누릅니다. 책마다 다른 한 쪽 글자 수를 따로 어림하지 않아도 됩니다.</p>
      {err && <p className="warn" role="alert">{err}</p>}
      {t0 != null && <p className="stopwatch" aria-live="off">{Math.floor(sec / 60)}:{String(Math.floor(sec % 60)).padStart(2, '0')}</p>}
      <div className="speed-actions">
        {t0 == null
          ? <button className="btn primary" onClick={() => { setErr(''); const t = performance.now(); setT0(t); setNow(t) }}>시작</button>
          : <button className="btn primary" onClick={() => { const s = (performance.now() - t0) / 1000; if (s < 5 || s > 900) { setErr('5초보다 짧거나 15분보다 길면 저장하지 않습니다. 다시 재 보세요.'); setT0(null); return } onDone(s) }}>한 쪽 다 읽었어요</button>}
        <button className="btn" onClick={onCancel}>그만두기</button>
      </div>
    </div>
  )
}
