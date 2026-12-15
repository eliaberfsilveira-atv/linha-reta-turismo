// Transição de página em CSS puro (.lr-page em globals.css).
// Antes era framer-motion com opacity:0 no HTML do servidor → a página inteira
// ficava invisível até o JS hidratar (LCP ~10s no 4G). Agora anima no 1º paint.
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="lr-page">{children}</div>
}
