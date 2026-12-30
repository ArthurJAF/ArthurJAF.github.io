import { useLanguage } from '../i18n/context'

/** O primeiro item, o trabalho atual, ocupa a largura toda. Os anteriores dividem a linha de baixo. */
export function Experience() {
  const { t } = useLanguage()
  return (
    <section id="experiencia" className="section" aria-labelledby="experiencia-titulo">
      <h2 id="experiencia-titulo">{t.experience.heading}</h2>
      <ol className="jobs">
        {t.experience.jobs.map((job) => (
          <li key={job.company} className="job">
            <h3>{job.company}</h3>
            <div className="job-meta">
              <p className="role">{job.role}</p>
              <p>{job.period}</p>
              <p>{job.place}</p>
            </div>
            {job.highlight && <p className="job-highlight">{job.highlight}</p>}
            <div className="job-body">
              {job.context && <p>{job.context}</p>}
              <ul>
                {job.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
