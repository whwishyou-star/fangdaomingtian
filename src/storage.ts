import type { CloseResult, LlmSettings } from './types'

const NOTES_KEY = 'park-till-tomorrow:session'
const LLM_KEY = 'park-till-tomorrow:llm'

export type SavedSession = {
  date: string
  result: CloseResult
  closed: boolean
}

function todayKey(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function loadSession(): SavedSession | null {
  try {
    const raw = localStorage.getItem(NOTES_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as SavedSession
    if (parsed.date !== todayKey()) return null
    return parsed
  } catch {
    return null
  }
}

export function saveSession(result: CloseResult, closed: boolean): void {
  const payload: SavedSession = {
    date: todayKey(),
    result,
    closed,
  }
  localStorage.setItem(NOTES_KEY, JSON.stringify(payload))
}

export function clearSession(): void {
  localStorage.removeItem(NOTES_KEY)
}

export const DEFAULT_LLM: LlmSettings = {
  apiKey: '',
  baseUrl: 'https://api.deepseek.com/v1',
  model: 'deepseek-chat',
}

export function loadLlmSettings(): LlmSettings {
  try {
    const raw = localStorage.getItem(LLM_KEY)
    if (!raw) return { ...DEFAULT_LLM }
    const parsed = JSON.parse(raw) as Partial<LlmSettings>
    return {
      apiKey: parsed.apiKey ?? '',
      baseUrl: parsed.baseUrl || DEFAULT_LLM.baseUrl,
      model: parsed.model || DEFAULT_LLM.model,
    }
  } catch {
    return { ...DEFAULT_LLM }
  }
}

export function saveLlmSettings(settings: LlmSettings): void {
  localStorage.setItem(LLM_KEY, JSON.stringify(settings))
}
