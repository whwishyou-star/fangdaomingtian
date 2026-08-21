import type { CloseInput, CloseResult, LlmSettings } from '../types'
import { buildSystemPrompt, buildUserPrompt } from './prompt'
import { extractJson, parseCloseResult } from './schema'

export async function llmCloser(
  input: CloseInput,
  settings: LlmSettings,
  signal?: AbortSignal,
): Promise<CloseResult> {
  const base = settings.baseUrl.replace(/\/$/, '')
  const url = `${base}/chat/completions`
  const res = await fetch(url, {
    method: 'POST',
    signal,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${settings.apiKey}`,
    },
    body: JSON.stringify({
      model: settings.model,
      temperature: 0.3,
      messages: [
        { role: 'system', content: buildSystemPrompt(input.remainingMin) },
        { role: 'user', content: buildUserPrompt(input.text, input.remainingMin) },
      ],
    }),
  })

  if (!res.ok) {
    const errText = await res.text().catch(() => '')
    throw new Error(`模型请求失败 ${res.status} ${errText.slice(0, 80)}`)
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>
  }
  const content = data.choices?.[0]?.message?.content
  if (!content) {
    throw new Error('模型没有返回内容')
  }
  return parseCloseResult(extractJson(content))
}
