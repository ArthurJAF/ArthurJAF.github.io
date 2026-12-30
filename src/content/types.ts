/** Estrutura única dos textos. Falta de tradução em qualquer idioma é erro de tipo. */
export type Lang = 'pt' | 'en'

export type SectionId = 'inicio' | 'sobre' | 'experiencia' | 'competencias' | 'formacao' | 'contato'

export type NetworkName = 'LinkedIn' | 'GitHub' | 'Instagram'

export type GroupId = 'linguagens' | 'frameworks' | 'testes' | 'ferramentas'

interface Job {
  company: string
  role: string
  period: string
  place: string
  context?: string
  /** Resultado em destaque. Só existe quando há um número no CV. */
  highlight?: string
  /** Palavras entre ** aparecem em destaque. */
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
  lamp: { label: string; hintOn: string; hintOff: string; unplug: string; plug: string; light: string; dark: string }
  skills: {
    heading: string
    hint: string
    count: (found: number, total: number) => string
    lightOn: string
    lightOff: string
    /** Na frase, cada tecnologia fica entre **. */
    groups: Record<GroupId, { name: string; phrase: string }>
    languagesLabel: string
    languages: string[]
  }
  education: { heading: string; courses: Course[] }
  contact: {
    heading: string
    text: string
    /** O que a pessoa encontra em cada rede. */
    networks: Record<NetworkName, string>
    copyEmail: string
    copied: string
    copyFailed: string
    newTab: string
    tidy: string
  }
}
