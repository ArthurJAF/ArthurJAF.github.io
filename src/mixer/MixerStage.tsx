import type { ReactNode } from 'react'

/** Lugar onde a cena 3D pode se encaixar. Sem ela, a mesa em HTML e CSS continua à vista. */
export function MixerStage({ place, label, children }: { place: 'hero' | 'skills'; label?: string; children: ReactNode }) {
  return (
    <div className={`mixer-stage ${place}-desk`} data-place={place} role={label && 'img'} aria-label={label}>
      {children}
    </div>
  )
}
