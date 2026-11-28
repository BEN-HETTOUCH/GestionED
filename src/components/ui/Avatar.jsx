/**
 * Avatar — displays an image or falls back to initials.
 * size: 'xs' | 'sm' | 'md' | 'lg' | 'xl'
 * src: optional image URL
 * name: used to derive initials when no image
 * color: hue seed for background (auto-derived from name if omitted)
 */

const SIZES = {
  xs: 'h-6  w-6  text-[10px]',
  sm: 'h-8  w-8  text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-12 w-12 text-base',
  xl: 'h-16 w-16 text-lg',
}

// Deterministic pastel background from name
const PALETTES = [
  'bg-primary-100 text-primary-700',
  'bg-accent-100  text-accent-700',
  'bg-warning-100 text-warning-700',
  'bg-danger-100  text-danger-700',
  'bg-purple-100  text-purple-700',
  'bg-sky-100     text-sky-700',
  'bg-pink-100    text-pink-700',
  'bg-teal-100    text-teal-700',
]

function getInitials(name = '') {
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

function getPalette(name = '') {
  let hash = 0
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) & 0xffff
  return PALETTES[hash % PALETTES.length]
}

export default function Avatar({
  src,
  name = '',
  size = 'md',
  alt,
  className = '',
  ...props
}) {
  const palette = getPalette(name)
  const initials = getInitials(name)

  const base = [
    'inline-flex shrink-0 items-center justify-center rounded-full font-semibold select-none overflow-hidden',
    SIZES[size],
    className,
  ].join(' ')

  if (src) {
    return (
      <img
        src={src}
        alt={alt ?? name}
        className={[base, 'object-cover'].join(' ')}
        {...props}
      />
    )
  }

  return (
    <span role="img" aria-label={name} className={[base, palette].join(' ')} {...props}>
      {initials || '?'}
    </span>
  )
}
