import type { ChannelId, SectionId } from './types'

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

/** Um canal da mesa de som por grupo de competências do CV. */
export const CHANNELS: readonly { id: ChannelId; technologies: readonly string[] }[] = [
  { id: 'linguagens', technologies: ['Python', 'SQL', 'HTML', 'CSS', 'JavaScript', 'TypeScript', 'PHP'] },
  { id: 'frameworks', technologies: ['Bootstrap', 'React', 'Laravel'] },
  { id: 'testes', technologies: ['Selenium', 'TIR (Protheus)', 'Botmaker'] },
  { id: 'ferramentas', technologies: ['Git', 'Power BI', 'Figma'] },
]

/** O botão de download aparece sozinho quando houver um PDF em src/assets/cv. */
const cvFiles = import.meta.glob<string>('../assets/cv/*.pdf', { eager: true, query: '?url', import: 'default' })
export const CV_URL: string | undefined = Object.values(cvFiles)[0]
