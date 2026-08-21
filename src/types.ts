export type SceneId = 'chat' | 'tomorrow' | 'scroll'

export type TonightAction = {
  title: string
  action: string
  draftMessage?: string
}

export type TomorrowNote = {
  title: string
  note: string
  whyItCanWait: string
}

export type CloseResult = {
  tonight: TonightAction | null
  tomorrow: TomorrowNote[]
  closingLine: string
  offlineReply?: string
}

export type CloseInput = {
  text: string
  sceneId?: SceneId
  remainingMin: number
}

export type LlmSettings = {
  apiKey: string
  baseUrl: string
  model: string
}
