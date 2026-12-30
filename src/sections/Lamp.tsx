import { LampScene } from '../components/LampScene'
import { useLanguage } from '../i18n/context'
import { setTheme, useTheme } from '../theme/theme'

/** Troca o site entre claro e escuro: pelo plugue ou pelo botão, que atende também o teclado. */
export function Lamp() {
  const { t } = useLanguage()
  const plugged = useTheme() === 'claro'
  return (
    <section id="abajur" className="section lamp" aria-label={t.lamp.label}>
      <div className="lamp-text">
        <p className="lamp-hint">{plugged ? t.lamp.hintOn : t.lamp.hintOff}</p>
        <button type="button" className="button" onClick={() => setTheme(plugged ? 'escuro' : 'claro')}>
          {plugged ? t.lamp.unplug : t.lamp.plug}
        </button>
        <p className="sr-only" role="status">
          {plugged ? t.lamp.light : t.lamp.dark}
        </p>
      </div>
      <LampScene />
    </section>
  )
}
