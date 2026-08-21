import type { CloseInput, CloseResult, LlmSettings } from '../types'
import { fallbackCloser } from './fallback'
import { llmCloser } from './llm'

export async function closeTonight(
  input: CloseInput,
  settings: LlmSettings,
): Promise<{ result: CloseResult; source: 'llm' | 'local' }> {
  const prepared: CloseInput = {
    ...input,
    text: input.text.replace(/\s+/g, ' ').trim().slice(0, 800),
  }

  if (settings.apiKey.trim()) {
    try {
      const result = await llmCloser(prepared, settings)
      return { result, source: 'llm' }
    } catch {
      return { result: fallbackCloser(prepared), source: 'local' }
    }
  }

  return { result: fallbackCloser(prepared), source: 'local' }
}

export { fallbackCloser }
