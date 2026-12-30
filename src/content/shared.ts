import type { GroupId, SectionId } from './types'

export const NAME = ['Arthur', 'Jardim'] as const
export const EMAIL = 'arthurjaf@gmail.com'

export const LINKS = [
  { name: 'LinkedIn', url: 'https://www.linkedin.com/in/arthur-jaf' },
  { name: 'GitHub', url: 'https://github.com/ArthurJAF' },
  { name: 'Instagram', url: 'https://www.instagram.com/arthur_jaf' },
] as const

export const SECTION_IDS: readonly SectionId[] = [
  'inicio',
  'sobre',
  'experiencia',
  'competencias',
  'formacao',
  'contato',
]

/** Grupos de competências do CV, na ordem em que as frases aparecem. */
export const GROUP_IDS: readonly GroupId[] = ['linguagens', 'frameworks', 'testes', 'ferramentas']

/** O botão de download aparece sozinho quando houver um PDF em src/assets/cv. */
const cvFiles = import.meta.glob<string>('../assets/cv/*.pdf', { eager: true, query: '?url', import: 'default' })
export const CV_URL: string | undefined = Object.values(cvFiles)[0]
