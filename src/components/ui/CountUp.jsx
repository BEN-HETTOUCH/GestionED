import { useEffect, useState } from 'react'

/**
 * Animated count-up for numbers and formatted values.
 * Starts from 0 and smoothly animates to target over duration ms.
 */
export function CountUp({ end = 0, duration = 800, prefix = '', suffix = '', decimals = 0 }) {
  const [value, setValue] = useState(0)

  useEffect(() => {
    let startTime = null
    const target = Number(end) || 0

    function step(timestamp) {
      if (!startTime) startTime = timestamp
      const progress = Math.min((timestamp - startTime) / duration, 1)
      const current = progress * target
      setValue(current)

      if (progress < 1) {
        window.requestAnimationFrame(step)
      } else {
        setValue(target)
      }
    }

    const frameId = window.requestAnimationFrame(step)
    return () => window.cancelAnimationFrame(frameId)
  }, [end, duration])

  const formatted = decimals > 0 ? value.toFixed(decimals) : Math.round(value).toLocaleString('fr-FR')
  return <span>{prefix}{formatted}{suffix}</span>
}
