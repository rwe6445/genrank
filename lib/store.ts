'use client'
import { useSyncExternalStore } from 'react'
import { DEFAULT_SPEED, type Speed } from './reading'

// 기기에만 저장한다(localStorage). 서버로 보내지 않는다.
type State = { speed: Speed; minutes: number; marks: Record<string, { page: number; at: string }>; plan?: string[] | null }
const KEY = 'sulsul.v1'
const DEFAULT: State = { speed: DEFAULT_SPEED, minutes: 20, marks: {} }
let cache: State = DEFAULT
let loaded = false
const subs = new Set<() => void>()
function load() {
  if (loaded) return
  loaded = true
  try { const raw = localStorage.getItem(KEY); if (raw) cache = { ...DEFAULT, ...JSON.parse(raw) } } catch { /* 저장소를 못 쓰는 브라우저에서는 기본값으로 동작 */ }
}
function set(patch: Partial<State>) {
  cache = { ...cache, ...patch }
  try { localStorage.setItem(KEY, JSON.stringify(cache)) } catch { /* 무시: 이번 방문 동안만 유지 */ }
  subs.forEach((f) => f())
}
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
const getSnapshot = () => { load(); return cache }
const getServerSnapshot = () => DEFAULT
export function useReader() {
  const s = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
  return {
    ...s,
    setSpeed: (speed: Speed) => set({ speed }),
    setMinutes: (minutes: number) => set({ minutes }),
    setPlan: (plan: string[] | null) => set({ plan }),
    setMark: (slug: string, page: number | null) => {
      const marks = { ...cache.marks }
      if (page == null) delete marks[slug]; else marks[slug] = { page, at: new Date().toISOString() }
      set({ marks })
    },
  }
}
