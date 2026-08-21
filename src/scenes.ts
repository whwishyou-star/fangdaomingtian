import type { SceneId } from './types'

export type Scene = {
  id: SceneId
  label: string
  text: string
}

export const SCENES: Scene[] = [
  {
    id: 'chat',
    label: '群还在聊',
    text: '宿舍群还在跳，有人在约明天，我不回又觉得怪，回了又停不下来。',
  },
  {
    id: 'tomorrow',
    label: '明天有事没准备完',
    text: '明天上午要答辩，PPT 还差两页，现在躺着也睡不着，总想再改一点。',
  },
  {
    id: 'scroll',
    label: '停不下来',
    text: '已经刷了很久短视频，明明困了还是想再看一条，手机放下又拿起来。',
  },
]
