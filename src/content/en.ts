import { EMAIL } from './shared'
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
    support: 'IT Intern at Grupo Águas do Brasil. I study Information Systems at UFF.',
    contact: 'Get in touch',
    downloadCv: 'Download CV (Portuguese)',
  },
  about: {
    heading: 'About',
    paragraphs: [
      'I work on web development with React, TypeScript and Laravel, and on test automation with Python.',
      'I started my Information Systems degree at CEFET, in Nova Friburgo, and transferred to UFF in 2023. I expect to graduate in December 2027.',
      'I am also a volunteer musician and sound technician at churches, where I run the mixing desk and support events.',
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
          'Built an **automated regression test** suite in **Python**.',
          'Refactored part of the internal support **chatbot**, with a new menu and new conversation paths.',
          'Created **Power BI** reports to track testing during a systems migration.',
          'Handled technical support tickets and helped maintain systems.',
        ],
      },
      {
        company: 'Fortcode',
        role: 'Front-end Intern',
        period: 'Jul 2024 – Sep 2025',
        place: 'Rio de Janeiro, Brazil',
        items: [
          'Redesigned a server room monitoring dashboard in **React** and **TypeScript**, with charts and sensor data from an API.',
          'Helped rebuild the Omid Solutions online store in **Laravel** and **TypeScript**, fixing legacy code and adding features.',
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
          'Prototyped the startup’s website in **Figma**.',
          'Researched and analyzed competitors to support product positioning.',
        ],
      },
    ],
  },
  lamp: {
    label: 'Lamp: light or dark mode',
    hintOn: 'Pull the lamp’s plug',
    hintOff: 'Plug the lamp back in',
    unplug: 'Unplug the lamp',
    plug: 'Plug it back in',
    light: 'Light mode',
    dark: 'Dark mode',
  },
  skills: {
    heading: 'Skills',
    hint: 'Find the words with the flashlight',
    count: (found, total) => `${found} of ${total} words`,
    lightOn: 'Turn on the light',
    lightOff: 'Turn off the light',
    groups: {
      linguagens: {
        name: 'Languages and web',
        phrase:
          'I write scripts in **Python**, query data with **SQL** and bring ideas to the screen with **HTML**, **CSS**, **JavaScript**, **TypeScript** and **PHP**.',
      },
      frameworks: {
        name: 'Frameworks',
        phrase:
          'I build interfaces piece by piece with **React**, save time with **Bootstrap** and have helped rebuild an online store in **Laravel**.',
      },
      testes: {
        name: 'Testing and automation',
        phrase:
          'I like turning repetitive work into automated tests, with **Selenium** and **TIR (Protheus)**, and creating conversations in **Botmaker**.',
      },
      ferramentas: {
        name: 'Tools',
        phrase:
          'I keep every step in **Git**, turn data into reports in **Power BI** and sketch ideas in **Figma**.',
      },
    },
    languagesLabel: 'Spoken languages',
    languages: ['Portuguese (native)', 'English (advanced, B2/C1, CNA)'],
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
    networks: { LinkedIn: 'My career', GitHub: 'My code', Instagram: 'Outside work' },
    copyEmail: 'Copy email',
    copied: 'Email copied',
    copyFailed: `Couldn’t copy. The address is ${EMAIL}.`,
    newTab: 'opens in a new tab',
    tidy: 'Tidy up',
  },
}
