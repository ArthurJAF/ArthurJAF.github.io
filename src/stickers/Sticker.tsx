import { EMAIL, LINKS } from '../content/shared'
import type { NetworkName } from '../content/types'
import { useLanguage } from '../i18n/context'
import { StickerArt } from './StickerArt'

/** O endereço, como a maior peça da seção. */
export function EmailSticker() {
  return (
    <div className="sticker-holder" data-sticker="email">
      <a className="sticker" href={`mailto:${EMAIL}`} draggable={false}>
        <span className="sr-only">{EMAIL}</span>
        <StickerArt id="email" />
      </a>
    </div>
  )
}

function NetworkSticker({ name, url }: { name: NetworkName; url: string }) {
  const { t } = useLanguage()
  const phrase = t.contact.networks[name]
  return (
    <li className="sticker-holder" data-sticker={name}>
      <a className="sticker" href={url} target="_blank" rel="noreferrer" draggable={false}>
        <span className="sr-only">
          {name}: {phrase} ({t.contact.newTab})
        </span>
        <StickerArt id={name} phrase={phrase} />
      </a>
    </li>
  )
}

export function NetworkStickers() {
  return (
    <ul className="stickers">
      {LINKS.map((link) => (
        <NetworkSticker key={link.name} {...link} />
      ))}
    </ul>
  )
}
