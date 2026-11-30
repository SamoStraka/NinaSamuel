import { useEffect, useState, type CSSProperties } from 'react'
import { scheduleStickers, type StickerAppearance } from '@/lib/stickers'

export default function FloatingSticker() {
  const [sticker, setSticker] = useState<StickerAppearance | null>(null)

  useEffect(() => scheduleStickers(setSticker, () => setSticker(null)), [])

  if (!sticker) return null

  const style: CSSProperties & {
    '--end-x'?: string
    '--end-y'?: string
    '--end-translate'?: string
  } = {
    left: `${sticker.x}%`,
    top: `${sticker.y}%`,
    width: `min(${sticker.size}px, 30vw)`,
    transform: `translate(-${sticker.x}%, -${sticker.y}%)`,
  }
  if (sticker.destination) {
    style.animationDuration = `${sticker.duration}ms`
    style['--end-x'] = `${sticker.destination.x}%`
    style['--end-y'] = `${sticker.destination.y}%`
    style['--end-translate'] = `translate(-${sticker.destination.x}%, -${sticker.destination.y}%)`
  }

  return (
    <div className="sticker-layer" aria-hidden="true">
      <img
        className={`floating-sticker${sticker.destination ? ' is-moving' : ''}`}
        src={`${import.meta.env.BASE_URL}stickers/${sticker.image}`}
        alt=""
        style={style}
      />
    </div>
  )
}
