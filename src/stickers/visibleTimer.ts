/** Repete uma ação, contando só o tempo em que está ligado. */
export function createVisibleTimer(first: number, interval: number, action: () => void) {
  let remaining = first
  let startedAt = 0
  let timer: ReturnType<typeof setTimeout> | undefined

  const start = () => {
    startedAt = performance.now()
    timer = setTimeout(() => {
      remaining = interval
      start()
      action()
    }, remaining)
  }

  return (on: boolean) => {
    if (on === (timer !== undefined)) return
    if (on) {
      start()
      return
    }
    clearTimeout(timer)
    timer = undefined
    remaining = Math.max(0, remaining - (performance.now() - startedAt))
  }
}
