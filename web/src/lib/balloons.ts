const EMOJI = ['🎈', '🧡', '🎈', '🎉', '🎈']

export interface Balloon {
  id: number
  left: number
  delay: number
  dur: number
  scale: number
  drift: number
  emoji: string
}

/**
 * 풍선 배치를 만든다. Math.random 은 렌더 중에 부르면 안 되므로
 * 발행 이벤트 핸들러에서 호출해 결과를 prop 으로 넘긴다.
 */
export const makeBalloons = (): Balloon[] =>
  Array.from({ length: 28 }, (_, i) => ({
    id: i,
    left: Math.random() * 96,
    delay: Math.random() * 0.9,
    dur: 2.2 + Math.random() * 1.1,
    scale: 0.8 + Math.random() * 0.9,
    drift: (Math.random() - 0.5) * 160,
    emoji: EMOJI[i % EMOJI.length],
  }))
