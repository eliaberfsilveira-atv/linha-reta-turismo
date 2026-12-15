type Props = {
  text:       string
  className?: string
  /** atraso inicial em segundos */
  delay?:     number
  by?:        'word' | 'char'
}

/**
 * Título revelado palavra/letra por vez.
 * Animação 100% CSS (.lr-word em globals.css): aparece no primeiro paint,
 * sem depender do JS — importante porque o hero é o LCP da home.
 * Respeita prefers-reduced-motion via CSS.
 */
export default function SplitText({ text, className = '', delay = 0, by = 'word' }: Props) {
  const tokens = by === 'char' ? text.split('') : text.split(' ')
  const step   = by === 'char' ? 0.03 : 0.07

  return (
    <span className={`inline-flex flex-wrap ${by === 'word' ? 'gap-x-[0.25em]' : ''} overflow-hidden ${className}`}>
      <span className="sr-only">{text}</span>
      {tokens.map((token, i) => (
        <span key={i} className="overflow-hidden inline-block" aria-hidden="true">
          <span className="lr-word" style={{ animationDelay: `${delay + i * step}s` }}>{token}</span>
        </span>
      ))}
    </span>
  )
}
