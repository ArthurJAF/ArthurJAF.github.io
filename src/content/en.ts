import type { Content } from './types'

export const en: Content = {
  htmlLang: 'en',
  title: 'Arthur Jardim | Web development and testing',
  skipLink: 'Skip to content',
  nav: {
    label: 'Page sections',
    open: 'Open menu',
    close: 'Close menu',
    sections: {
      inicio: 'Home',
      sobre: 'About',
      experiencia: 'Experience',
      competencias: 'Skills',
      formacao: 'Education',
      contato: 'Contact',
    },
  },
  language: { label: 'Language', pt: 'Portuguese', en: 'English' },
  hero: {
    lead: 'I build for the web and automate tests.',
    support: 'I study Information Systems at UFF, in Niterói, Brazil.',
    contact: 'Get in touch',
    downloadCv: 'Download CV (Portuguese)',
  },
  about: {
    heading: 'About',
    paragraphs: [
      'I work on web development with React, TypeScript and Laravel, and on test automation with Python.',
      'I started my Information Systems degree at CEFET, in Nova Friburgo, and transferred to UFF in 2023. I expect to graduate in December 2027.',
      'I am also a volunteer musician and sound technician at churches, where I run the mixing desk and support events. That is where the desk on this site comes from.',
    ],
    photoAlt: 'Arthur Jardim wearing a black T-shirt in front of a light wall',
  },
  experience: {
    heading: 'Experience',
    jobs: [
      {
        company: 'Grupo Águas do Brasil',
        role: 'IT Intern',
        period: 'Sep 2025 – present',
        place: 'Niterói, Brazil',
        highlight: 'About 50% less time to validate ERP updates.',
        items: [
          'Built an automated regression test suite in Python.',
          'Refactored part of the internal support chatbot, with a new menu and new conversation paths.',
          'Created Power BI reports to track testing during a systems migration.',
          'Handled technical support tickets and helped maintain systems.',
        ],
      },
      {
        company: 'Fortcode',
        role: 'Front-end Intern',
        period: 'Jul 2024 – Sep 2025',
        place: 'Rio de Janeiro, Brazil',
        items: [
          'Redesigned a server room monitoring dashboard in React and TypeScript, with charts and sensor data from an API.',
          'Helped rebuild the Omid Solutions online store in Laravel and TypeScript, fixing legacy code and adding features.',
          'Worked with Git, branches and pull requests in a team of two.',
        ],
      },
      {
        company: 'Universidade Federal Fluminense',
        role: 'Undergraduate Research Fellow',
        period: 'Jan 2024 – Jul 2024',
        place: 'Niterói, Brazil',
        context: 'Project with De Olho no Pé, a health startup that monitors diabetic foot.',
        items: [
          'Prototyped the startup’s website in Figma.',
          'Researched and analyzed competitors to support product positioning.',
        ],
      },
    ],
  },
  skills: {
    heading: 'Skills',
    hint: 'Each channel is a group of technologies. Push a fader up to turn its channel on.',
    emptyDisplay: 'Push a fader up',
    emptyDisplaySound: 'Push a fader up to listen',
    sound: 'Sound',
    displayLabel: 'Channels on',
    on: 'On',
    off: 'Off',
    groups: {
      linguagens: 'Languages and web',
      frameworks: 'Frameworks',
      testes: 'Testing and automation',
      ferramentas: 'Tools',
    },
    languagesLabel: 'Spoken languages',
    languages: ['Portuguese (native)', 'English (advanced, B2/C1, CNA)'],
    mixerAlt: 'Mixing desk with four channels',
  },
  education: {
    heading: 'Education',
    courses: [
      {
        school: 'Universidade Federal Fluminense',
        course: 'Bachelor’s degree in Information Systems',
        period: '2023 – Dec 2027 (expected)',
        place: 'Niterói, Brazil',
        detail:
          'Object-Oriented Programming, Databases, Web Pages, Software Quality and Testing, Project Management and Software Maintenance.',
      },
      {
        school: 'CEFET/RJ',
        course: 'Bachelor’s degree in Information Systems, transferred to UFF',
        period: '2021 – 2023',
        place: 'Nova Friburgo, Brazil',
      },
    ],
  },
  contact: {
    heading: 'Let’s talk',
    text: 'Write to me or find me online.',
    copyEmail: 'Copy email',
    copied: 'Email copied',
    copyFailed: 'Could not copy. Please select the address above.',
    newTab: 'opens in a new tab',
  },
}
