import type { CloseResult, TonightAction, TomorrowNote } from '../types'

const MAX_TEXT = 80
const MAX_NOTES = 4

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value.trim() : fallback
}

function clip(text: string, max = MAX_TEXT): string {
  const t = text.replace(/\s+/g, ' ').trim()
  if (t.length <= max) return t
  return `${t.slice(0, max).trim()}…`
}

function parseTonight(raw: unknown): TonightAction | null {
  if (!raw || typeof raw !== 'object') return null
  const obj = raw as Record<string, unknown>
  const title = clip(asString(obj.title))
  const action = clip(asString(obj.action), 120)
  if (!title || !action) return null
  const draftMessage = clip(asString(obj.draftMessage), 60)
  return draftMessage ? { title, action, draftMessage } : { title, action }
}

function parseNote(raw: unknown): TomorrowNote | null {
  if (!raw || typeof raw !== 'object') return null
  const obj = raw as Record<string, unknown>
  const title = clip(asString(obj.title))
  const note = clip(asString(obj.note), 120)
  const whyItCanWait = clip(asString(obj.whyItCanWait), 120)
  if (!title || !note || !whyItCanWait) return null
  return { title, note, whyItCanWait }
}

export function parseCloseResult(raw: unknown): CloseResult {
  if (!raw || typeof raw !== 'object') {
    throw new Error('收口结果不是对象')
  }
  const obj = raw as Record<string, unknown>
  const tonight = parseTonight(obj.tonight)
  const list = Array.isArray(obj.tomorrow) ? obj.tomorrow : []
  const tomorrow = list
    .map(parseNote)
    .filter((n): n is TomorrowNote => n !== null)
    .slice(0, MAX_NOTES)
  const closingLine = clip(asString(obj.closingLine), 60)
  const offlineReply = clip(asString(obj.offlineReply), 40)

  if (!closingLine) {
    throw new Error('缺少结束语')
  }

  return {
    tonight,
    tomorrow,
    closingLine,
    ...(offlineReply ? { offlineReply } : {}),
  }
}

export function extractJson(text: string): unknown {
  const trimmed = text.trim()
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/)
  const raw = fenced ? fenced[1].trim() : trimmed
  const start = raw.indexOf('{')
  const end = raw.lastIndexOf('}')
  if (start < 0 || end < 0) {
    throw new Error('模型没有返回 JSON')
  }
  return JSON.parse(raw.slice(start, end + 1))
}
