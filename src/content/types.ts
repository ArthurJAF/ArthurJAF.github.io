/** Estrutura única dos textos. Falta de tradução em qualquer idioma é erro de tipo. */
export type Lang = 'pt' | 'en'

export type SectionId = 'inicio' | 'sobre' | 'experiencia' | 'competencias' | 'formacao' | 'contato'

export type ChannelId = 'linguagens' | 'frameworks' | 'testes' | 'ferramentas'

interface Job {
  company: string
  role: string
  period: string
  place: string
  context?: string
  /** Resultado em destaque. Só existe quando há um número no CV. */
  highlight?: string
  items: string[]
}

interface Course {
  school: string
  course: string
  period: string
  place: string
  detail?: string
}

export interface Content {
  htmlLang: string
  title: string
  skipLink: string
  nav: {
    label: string
    open: string
    close: string
    sections: Record<SectionId, string>
  }
  language: { label: string; pt: string; en: string }
  hero: { lead: string; support: string; contact: string; downloadCv: string }
  about: { heading: string; paragraphs: string[]; photoAlt: string }
  experience: { heading: string; jobs: Job[] }
  skills: {
    heading: string
    hint: string
    emptyDisplay: string
    /** Visor com o som ligado e nenhum canal: explica o silêncio. */
    emptyDisplaySound: string
    sound: string
    displayLabel: string
    on: string
    off: string
    groups: Record<ChannelId, string>
    languagesLabel: string
    languages: string[]
    mixerAlt: string
  }
  education: { heading: string; courses: Course[] }
  contact: {
    heading: string
    text: string
    copyEmail: string
    copied: string
    copyFailed: string
    newTab: string
  }
}
