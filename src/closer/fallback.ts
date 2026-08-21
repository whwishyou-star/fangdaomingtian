import type { CloseInput, CloseResult, SceneId } from '../types'

const MAX_INPUT = 800

const CHAT_RE = /群|微信|消息|不回|还在聊|回复|聊天|钉钉|qq|宿舍群|约/
const WORK_RE = /明天|答辩|考试|作业|汇报|准备|没做完|没准备|ddl|deadline|焦虑|开会|面试|ppt|两页/
const SCROLL_RE = /刷|视频|抖音|小红书|b站|游戏|一局|停不下来|再看|再刷|短视频|困了/

function detectScene(text: string, sceneId?: SceneId): SceneId | 'mixed' | 'other' {
  if (sceneId) return sceneId
  const chat = CHAT_RE.test(text)
  const work = WORK_RE.test(text)
  const scroll = SCROLL_RE.test(text)
  const hits = [chat, work, scroll].filter(Boolean).length
  if (hits > 1) return 'mixed'
  if (chat) return 'chat'
  if (work) return 'tomorrow'
  if (scroll) return 'scroll'
  return 'other'
}

function shorten(result: CloseResult, remainingMin: number): CloseResult {
  if (remainingMin > 3) return result
  return {
    tonight: null,
    tomorrow: result.tomorrow.slice(0, 2),
    closingLine: '时间到了。今晚就到这。',
    ...(result.offlineReply ? { offlineReply: '我先睡了，明天说。' } : {}),
  }
}

export function fallbackCloser(input: CloseInput): CloseResult {
  const text = input.text.replace(/\s+/g, ' ').trim().slice(0, MAX_INPUT)
  if (!text) {
    return {
      tonight: null,
      tomorrow: [
        {
          title: '没说出口的那点事',
          note: '明早如果还惦记，再写下来。今晚不必硬挤。',
          whyItCanWait: '说不清的事，更不该在睡前展开。',
        },
      ],
      closingLine: '今晚没有必须做完的事。',
    }
  }

  const kind = detectScene(text, input.sceneId)
  let result: CloseResult

  if (kind === 'chat') {
    result = {
      tonight: {
        title: '回一句就放下',
        action: '把下面这句发出去，然后把对话静音。',
        draftMessage: '我先睡了，明天再说。',
      },
      tomorrow: [
        {
          title: '群里没回完的话',
          note: '早上再看未读。今晚不必把每条都回完。',
          whyItCanWait: '没有人需要你在凌晨把群聊收干净。',
        },
      ],
      closingLine: '这句话发出去，今天就结束了。',
      offlineReply: '我先睡了，明天再说。',
    }
  } else if (kind === 'tomorrow') {
    result = {
      tonight: null,
      tomorrow: [
        {
          title: '明早第一件',
          note: '醒来先看还差什么，用一段完整时间做，不在被窝里改。',
          whyItCanWait: '现在改一点，既睡不好，也做不完。',
        },
        {
          title: '今晚的焦虑',
          note: '它提醒你明天有事。事已经被记下了。',
          whyItCanWait: '焦虑不是今晚能做完的任务。',
        },
      ],
      closingLine: '这件事已经放到明天。今晚不用再改。',
    }
  } else if (kind === 'scroll') {
    result = {
      tonight: null,
      tomorrow: [
        {
          title: '没刷完的内容',
          note: '信息流不会因为你今晚停下来而消失。',
          whyItCanWait: '再看一条，不会让今天更完整。',
        },
      ],
      closingLine: '没有必须做完的事。把屏幕扣下去。',
    }
  } else if (kind === 'mixed') {
    result = {
      tonight: CHAT_RE.test(text)
        ? {
            title: '回一句就放下',
            action: '只发这一句，别把对话重新打开。',
            draftMessage: '我先睡了，明天再说。',
          }
        : null,
      tomorrow: [
        {
          title: '还挂着的几件事',
          note: '明早按出现的顺序看一遍，再决定先做哪件。',
          whyItCanWait: '睡前同时处理多件事，一件都收不掉。',
        },
      ],
      closingLine: '能收的已经收了。其余放到明天。',
      ...(CHAT_RE.test(text) ? { offlineReply: '我先睡了，明天再说。' } : {}),
    }
  } else {
    result = {
      tonight: null,
      tomorrow: [
        {
          title: '还没放下的事',
          note: text.slice(0, 40),
          whyItCanWait: '它已经有地方放了。今晚不必再展开。',
        },
      ],
      closingLine: '记下了。今晚就到这。',
    }
  }

  return shorten(result, input.remainingMin)
}

export { MAX_INPUT }
