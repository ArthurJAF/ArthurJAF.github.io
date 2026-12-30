import { EMAIL } from './shared'
import type { Content } from './types'

export const pt: Content = {
  htmlLang: 'pt-BR',
  title: 'Arthur Jardim | Desenvolvimento web e testes',
  skipLink: 'Pular para o conteúdo',
  nav: {
    label: 'Seções da página',
    open: 'Abrir menu',
    close: 'Fechar menu',
    sections: {
      inicio: 'Início',
      sobre: 'Sobre',
      experiencia: 'Experiência',
      competencias: 'Competências',
      formacao: 'Formação',
      contato: 'Contato',
    },
  },
  language: { label: 'Idioma', pt: 'Português', en: 'Inglês' },
  hero: {
    lead: 'Desenvolvo para a web e automatizo testes.',
    support: 'Estagiário de TI no Grupo Águas do Brasil. Estudo Sistemas de Informação na UFF.',
    contact: 'Entrar em contato',
    downloadCv: 'Baixar CV',
  },
  about: {
    heading: 'Sobre',
    paragraphs: [
      'Trabalho com desenvolvimento web em React, TypeScript e Laravel, e com automação de testes em Python.',
      'Comecei o curso de Sistemas de Informação no CEFET, em Nova Friburgo, e me transferi para a UFF em 2023. A conclusão está prevista para dezembro de 2027.',
      'Também sou músico e técnico de som voluntário em igrejas: opero a mesa e dou apoio técnico em eventos.',
    ],
    photoAlt: 'Arthur Jardim, de camiseta preta, em frente a uma parede clara',
  },
  experience: {
    heading: 'Experiência',
    jobs: [
      {
        company: 'Grupo Águas do Brasil',
        role: 'Estagiário de TI',
        period: 'set/2025 – atual',
        place: 'Niterói, RJ',
        highlight: 'Cerca de 50% menos tempo para validar as atualizações do ERP.',
        items: [
          'Desenvolvi uma suíte de **testes automatizados** de regressão em **Python**.',
          'Refatorei parte do **chatbot** de atendimento interno, com novo menu e novos caminhos de conversa.',
          'Criei relatórios em **Power BI** para acompanhar testes de uma migração de sistemas.',
          'Atendi chamados de suporte técnico e apoiei a manutenção de sistemas.',
        ],
      },
      {
        company: 'Fortcode',
        role: 'Estagiário front-end',
        period: 'jul/2024 – set/2025',
        place: 'Rio de Janeiro, RJ',
        items: [
          'Redesenhei em **React** e **TypeScript** um painel de monitoramento de sala de servidores, com gráficos e dados dos sensores via API.',
          'Participei da reconstrução do e-commerce da Omid Solutions em **Laravel** e **TypeScript**, corrigindo código legado e criando funcionalidades.',
          'Trabalhei com Git, branches e pull requests em um time de duas pessoas.',
        ],
      },
      {
        company: 'Universidade Federal Fluminense',
        role: 'Bolsista de iniciação científica',
        period: 'jan/2024 – jul/2024',
        place: 'Niterói, RJ',
        context: 'Projeto com a De Olho no Pé, startup de saúde que monitora o pé diabético.',
        items: [
          'Prototipei no **Figma** o site institucional da startup.',
          'Pesquisei e analisei concorrentes para apoiar o posicionamento do produto.',
        ],
      },
    ],
  },
  lamp: {
    label: 'Abajur: modo claro ou escuro',
    hintOn: 'Puxe o abajur da tomada',
    hintOff: 'Ligue o abajur de novo',
    unplug: 'Tirar da tomada',
    plug: 'Ligar na tomada',
    light: 'Modo claro',
    dark: 'Modo escuro',
  },
  skills: {
    heading: 'Competências',
    hint: 'Procure as palavras com a lanterna',
    count: (found, total) => `${found} de ${total} palavras`,
    lightOn: 'Acender a luz',
    lightOff: 'Apagar a luz',
    groups: {
      linguagens: {
        name: 'Linguagens e web',
        phrase:
          'Escrevo scripts em **Python**, consulto dados em **SQL** e levo ideias para a tela com **HTML**, **CSS**, **JavaScript**, **TypeScript** e **PHP**.',
      },
      frameworks: {
        name: 'Frameworks',
        phrase:
          'Monto interfaces peça por peça com **React**, ganho tempo com **Bootstrap** e já ajudei a reconstruir uma loja virtual em **Laravel**.',
      },
      testes: {
        name: 'Testes e automação',
        phrase:
          'Gosto de transformar tarefa repetida em teste automático, com **Selenium** e **TIR (Protheus)**, e de criar conversas no **Botmaker**.',
      },
      ferramentas: {
        name: 'Ferramentas',
        phrase:
          'Guardo cada passo no **Git**, transformo dados em relatórios no **Power BI** e rascunho ideias no **Figma**.',
      },
    },
    languagesLabel: 'Idiomas',
    languages: ['Português (nativo)', 'Inglês (avançado, B2/C1, CNA)'],
  },
  education: {
    heading: 'Formação',
    courses: [
      {
        school: 'Universidade Federal Fluminense',
        course: 'Bacharelado em Sistemas de Informação',
        period: '2023 – dez/2027 (previsão)',
        place: 'Niterói, RJ',
        detail:
          'Programação Orientada a Objetos, Banco de Dados, Páginas Web, Qualidade e Teste de Software, Gerência de Projetos e Manutenção de Software.',
      },
      {
        school: 'CEFET/RJ',
        course: 'Bacharelado em Sistemas de Informação, transferido para a UFF',
        period: '2021 – 2023',
        place: 'Nova Friburgo, RJ',
      },
    ],
  },
  contact: {
    heading: 'Vamos conversar?',
    text: 'Escreva para mim ou me encontre nas redes.',
    networks: { LinkedIn: 'Minha trajetória', GitHub: 'Meu código', Instagram: 'Fora do trabalho' },
    copyEmail: 'Copiar e-mail',
    copied: 'E-mail copiado',
    copyFailed: `Não deu para copiar. O endereço é ${EMAIL}.`,
    newTab: 'abre em nova aba',
    tidy: 'Arrumar',
  },
}
