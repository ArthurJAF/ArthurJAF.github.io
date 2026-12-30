import { useLanguage } from '../i18n/context'

/** A largura das colunas acompanha a duração de cada curso. */
export function Education() {
  const { t } = useLanguage()
  return (
    <section id="formacao" className="section education" aria-labelledby="formacao-titulo">
      <h2 id="formacao-titulo">{t.education.heading}</h2>
      <ol className="courses">
        {t.education.courses.map((course) => (
          <li key={course.school}>
            <p className="course-period">{course.period}</p>
            <h3>{course.school}</h3>
            <p className="role">{course.course}</p>
            <p>{course.place}</p>
            {course.detail && <p className="course-detail">{course.detail}</p>}
          </li>
        ))}
      </ol>
    </section>
  )
}
