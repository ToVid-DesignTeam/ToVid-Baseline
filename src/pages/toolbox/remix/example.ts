import type { Clip } from '../hd/store'
import { segment } from './plan'

const names = ['海岸公路', '沿海自驾', '棕榈大道', '浪花航拍', '乘风破浪', '海浪特写', '落日归途', '海上日落', '暮色椰林']

export function example() {
  const clips = [3, 4, 5, 2.5, 3.5, 4, 3, 4, 4.5].map((duration, i): Clip => ({
    id: `sample-${i}`,
    name: `${names[i]}.mp4`,
    duration,
    file: new URL(`./media/shot${i}.mp4`, import.meta.url).href,
    poster: new URL(`./media/shot${i}.webp`, import.meta.url).href,
    w: 640,
    h: 360,
    fps: 24,
    sizeMB: 0,
  }))
  return [
    segment(3000, 6000, clips.slice(0, 3), '海岸开场'),
    segment(5000, 8000, clips.slice(3, 6), '冲浪瞬间'),
    segment(3000, 6000, clips.slice(6), '落日收尾'),
  ]
}
