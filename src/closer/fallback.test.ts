import { describe, expect, it } from 'vitest'
import { extractJson, parseCloseResult } from './schema'
import { fallbackCloser } from './fallback'
import { SCENES } from '../scenes'

describe('fallbackCloser', () => {
  it('空输入不崩溃，且今晚没有必须做的事', () => {
    const result = fallbackCloser({ text: '', remainingMin: 30 })
    expect(result.tonight).toBeNull()
    expect(result.tomorrow.length).toBeGreaterThan(0)
    expect(result.closingLine.length).toBeGreaterThan(0)
  })

  it('超长输入被截断后仍能出结果', () => {
    const text = '群还在聊，'.repeat(400)
    const result = fallbackCloser({ text, remainingMin: 30 })
    expect(result.tonight?.draftMessage).toBeTruthy()
    expect(result.offlineReply).toContain('我先睡了')
  })

  it('群还在聊：给下线回复，其余放到明天', () => {
    const scene = SCENES.find((s) => s.id === 'chat')!
    const result = fallbackCloser({
      text: scene.text,
      sceneId: 'chat',
      remainingMin: 30,
    })
    expect(result.tonight).not.toBeNull()
    expect(result.offlineReply).toBe('我先睡了，明天再说。')
    expect(result.tomorrow.length).toBeGreaterThan(0)
  })

  it('明天有事：全部落袋，今晚不加塞任务', () => {
    const scene = SCENES.find((s) => s.id === 'tomorrow')!
    const result = fallbackCloser({
      text: scene.text,
      sceneId: 'tomorrow',
      remainingMin: 30,
    })
    expect(result.tonight).toBeNull()
    expect(result.tomorrow.length).toBeGreaterThanOrEqual(1)
    expect(result.closingLine).toMatch(/明天|今晚/)
  })

  it('停不下来：没有今晚必须做的事，直接收口', () => {
    const scene = SCENES.find((s) => s.id === 'scroll')!
    const result = fallbackCloser({
      text: scene.text,
      sceneId: 'scroll',
      remainingMin: 30,
    })
    expect(result.tonight).toBeNull()
    expect(result.offlineReply).toBeUndefined()
    expect(result.closingLine.length).toBeGreaterThan(0)
  })

  it('只剩 3 分钟时，今晚不再留任务', () => {
    const result = fallbackCloser({
      text: '宿舍群还在跳，我不回又觉得怪',
      sceneId: 'chat',
      remainingMin: 3,
    })
    expect(result.tonight).toBeNull()
    expect(result.closingLine).toContain('今晚就到这')
  })
})

describe('parseCloseResult', () => {
  it('能从 markdown 围栏里抽出 JSON', () => {
    const raw = extractJson('```json\n{"tonight":null,"tomorrow":[{"title":"a","note":"b","whyItCanWait":"c"}],"closingLine":"停"}\n```')
    const result = parseCloseResult(raw)
    expect(result.tonight).toBeNull()
    expect(result.tomorrow[0]?.title).toBe('a')
    expect(result.closingLine).toBe('停')
  })

  it('缺少结束语时失败', () => {
    expect(() => parseCloseResult({ tonight: null, tomorrow: [] })).toThrow()
  })
})
