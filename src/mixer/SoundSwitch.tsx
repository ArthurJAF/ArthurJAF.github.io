import { useLanguage } from '../i18n/context'
import SquishSwitch from '../vendor/reactbits/SquishSwitch'
import { confirmSound, setSound, useSound } from './audio'

export function SoundSwitch() {
  const { t } = useLanguage()
  const on = useSound()
  return (
    <div className="sound" onPointerUp={confirmSound}>
      <SquishSwitch
        checked={on}
        onChange={setSound}
        label={t.skills.sound}
        width={68}
        height={36}
        radius={18}
        trackColor="#5d6b63"
        trackOnColor="#2f7d4b"
        thumbColor="#f3f6f1"
        thumbOnColor="#f3f6f1"
      />
    </div>
  )
}
