import { useEffect, useMemo, useState } from 'react'
import { closeTonight } from './closer'
import { SCENES } from './scenes'
import {
  clearSession,
  DEFAULT_LLM,
  loadLlmSettings,
  loadSession,
  saveLlmSettings,
  saveSession,
} from './storage'
import type { CloseResult, LlmSettings, SceneId } from './types'

type Screen = 'landing' | 'dump' | 'working' | 'result' | 'lights'

const SESSION_MS = 30 * 60 * 1000

function formatTime(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export function App() {
  const [screen, setScreen] = useState<Screen>('landing')
  const [text, setText] = useState('')
  const [sceneId, setSceneId] = useState<SceneId | undefined>()
  const [remaining, setRemaining] = useState(SESSION_MS)
  const [result, setResult] = useState<CloseResult | null>(null)
  const [source, setSource] = useState<'llm' | 'local'>('local')
  const [hint, setHint] = useState('')
  const [copied, setCopied] = useState(false)
  const [refuse, setRefuse] = useState('')
  const [showSettings, setShowSettings] = useState(false)
  const [llm, setLlm] = useState<LlmSettings>(DEFAULT_LLM)
  const [alreadyClosed, setAlreadyClosed] = useState(false)

  useEffect(() => {
    setLlm(loadLlmSettings())
    const saved = loadSession()
    if (saved?.closed) {
      setResult(saved.result)
      setAlreadyClosed(true)
    }
  }, [])

  useEffect(() => {
    if (screen === 'landing' || screen === 'lights') return
    const id = window.setInterval(() => {
      setRemaining((ms) => {
        const next = Math.max(0, ms - 1000)
        if (next === 0 && screen !== 'working') {
          setScreen('lights')
        }
        return next
      })
    }, 1000)
    return () => window.clearInterval(id)
  }, [screen])

  const remainingMin = useMemo(() => Math.max(1, Math.ceil(remaining / 60000)), [remaining])

  function startTonight() {
    setScreen('dump')
    setRemaining(SESSION_MS)
    setHint('')
    setRefuse('')
  }

  function pickScene(id: SceneId) {
    const scene = SCENES.find((s) => s.id === id)
    if (!scene) return
    setSceneId(id)
    setText(scene.text)
    setHint('')
  }

  async function submit() {
    const trimmed = text.trim()
    if (!trimmed) {
      setHint('先倒一点出来。空着也可以，但今晚就没有可收的口。')
      return
    }
    setScreen('working')
    setHint('')
    const { result: next, source: used } = await closeTonight(
      { text: trimmed, sceneId, remainingMin },
      llm,
    )
    setResult(next)
    setSource(used)
    saveSession(next, false)
    setScreen('result')
  }

  async function copyReply(value: string) {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      setHint('复制失败，请长按选中那句话。')
    }
  }

  function finish() {
    if (result) saveSession(result, true)
    setScreen('lights')
    setRefuse('')
  }

  function tryChatAgain() {
    setRefuse('今晚就到这。')
  }

  function replay() {
    clearSession()
    setResult(null)
    setText('')
    setSceneId(undefined)
    setAlreadyClosed(false)
    setRefuse('')
    setCopied(false)
    setScreen('landing')
    setRemaining(SESSION_MS)
  }

  function persistLlm(next: LlmSettings) {
    setLlm(next)
    saveLlmSettings(next)
  }

  return (
    <div className="shell">
      <main className={`phone${screen === 'lights' ? ' lights' : ''}`}>
        <section className="screen">
          <header className="topbar">
            <span className="moon" aria-hidden="true" />
            {screen === 'landing' ? (
              <button className="linkish" onClick={() => setShowSettings((v) => !v)}>
                {showSettings ? '收起' : '模型'}
              </button>
            ) : screen === 'lights' ? (
              <span>已结束</span>
            ) : (
              <span className="timer">{formatTime(remaining)}</span>
            )}
          </header>

          {screen === 'landing' && (
            <>
              <div className="grow">
                <p className="kicker">Last 30 min</p>
                <h1>放到明天</h1>
                <p className="lead">帮你把今天真正结束。</p>
                <p className="hint">
                  不是催你睡。是群还在跳、事还没着落、屏幕还亮着的时候，把还挂着的事放下。
                </p>
                {alreadyClosed && (
                  <p className="meta">今晚已经收过一次口。演示可以再走一遍。</p>
                )}
              </div>
              {showSettings && (
                <div className="settings">
                  <p className="meta">没有 Key 也能用。填了才走真实模型，Key 只存在这台设备。</p>
                  <input
                    type="password"
                    placeholder="API Key（可选）"
                    value={llm.apiKey}
                    onChange={(e) => persistLlm({ ...llm, apiKey: e.target.value })}
                    autoComplete="off"
                  />
                  <input
                    type="text"
                    placeholder="Base URL"
                    value={llm.baseUrl}
                    onChange={(e) => persistLlm({ ...llm, baseUrl: e.target.value })}
                  />
                  <input
                    type="text"
                    placeholder="Model"
                    value={llm.model}
                    onChange={(e) => persistLlm({ ...llm, model: e.target.value })}
                  />
                </div>
              )}
              <button className="primary" onClick={startTonight}>
                今晚就到这
              </button>
            </>
          )}

          {screen === 'dump' && (
            <>
              <div>
                <p className="kicker">还在线</p>
                <h2>还挂着什么？</h2>
                <p className="hint">倒出来就行，不用整理。</p>
              </div>
              <textarea
                value={text}
                onChange={(e) => {
                  setText(e.target.value)
                  setSceneId(undefined)
                }}
                placeholder="比如：群还在跳、明天的 PPT 没做完、想再刷一会…"
              />
              <div className="chips">
                {SCENES.map((scene) => (
                  <button
                    key={scene.id}
                    className={`chip${sceneId === scene.id ? ' active' : ''}`}
                    onClick={() => pickScene(scene.id)}
                  >
                    {scene.label}
                  </button>
                ))}
              </div>
              {hint && <p className="err">{hint}</p>}
              <button className="linkish" onClick={() => setRemaining(3 * 60 * 1000)}>
                快进到还剩 3 分钟
              </button>
              <button className="primary" onClick={() => void submit()}>
                帮我放下
              </button>
            </>
          )}

          {screen === 'working' && (
            <div className="grow">
              <p className="kicker">收口中</p>
              <h2>先把必须今晚做的，和可以等的分开。</h2>
              <p className="hint">不陪你聊。只帮你关门。</p>
            </div>
          )}

          {screen === 'result' && result && (
            <>
              <div>
                <p className="kicker">{source === 'llm' ? '模型收口' : '本地收口'}</p>
                <h2>今天这样关。</h2>
              </div>
              <div className="stack grow">
                {result.tonight ? (
                  <article className="card">
                    <span className="label">今晚 · 1 分钟</span>
                    <strong>{result.tonight.title}</strong>
                    <p>{result.tonight.action}</p>
                    {result.tonight.draftMessage && (
                      <div className="draft">「{result.tonight.draftMessage}」</div>
                    )}
                    {result.offlineReply && (
                      <button className="copy-btn" onClick={() => void copyReply(result.offlineReply!)}>
                        {copied ? '已复制' : '复制下线回复'}
                      </button>
                    )}
                  </article>
                ) : (
                  <article className="card">
                    <span className="label">今晚</span>
                    <strong>没有必须做完的事</strong>
                    <p>剩下的都不必再打开。</p>
                  </article>
                )}
                {result.tomorrow.map((note) => (
                  <article className="card" key={note.title}>
                    <span className="label">放到明天</span>
                    <strong>{note.title}</strong>
                    <p>{note.note}</p>
                    <p className="meta">{note.whyItCanWait}</p>
                  </article>
                ))}
                <p className="lead">{result.closingLine}</p>
              </div>
              {hint && <p className="err">{hint}</p>}
              <button className="primary" onClick={finish}>
                就这样，今晚到此
              </button>
            </>
          )}

          {screen === 'lights' && (
            <>
              <div className="grow lights-copy">
                <p className="kicker">Closed</p>
                <h1>今天到此结束。</h1>
                <p className="lead">已放到明天的，早上再说。</p>
                <p className="hint">把手机扣下吧。</p>
                {result?.tomorrow.length ? (
                  <p className="meta dim">
                    已收起 {result.tomorrow.length} 张便签
                  </p>
                ) : null}
                <p className="refuse">{refuse}</p>
              </div>
              <button className="ghost" onClick={tryChatAgain}>
                我还想再说一句
              </button>
              <button className="linkish" onClick={replay}>
                演示：再走一遍
              </button>
            </>
          )}
        </section>
      </main>
    </div>
  )
}
