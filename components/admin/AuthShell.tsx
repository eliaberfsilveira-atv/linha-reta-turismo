import Logo from '@/components/Logo'

// Moldura visual das telas de acesso (recuperar/redefinir senha), no mesmo estilo do login.
export default function AuthShell({ title, subtitle, children }: {
  title: string
  subtitle?: string
  children: React.ReactNode
}) {
  return (
    <div className="relative w-full min-h-screen flex items-center justify-center px-4"
      style={{ background: 'linear-gradient(160deg, #001829 0%, #002E4A 50%, #001220 100%)' }}>
      <div className="w-full max-w-sm rounded-3xl p-8"
        style={{
          background: 'rgba(255,255,255,0.04)',
          border: '1px solid rgba(255,255,255,0.1)',
          backdropFilter: 'blur(24px)',
          boxShadow: '0 32px 80px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.08)',
        }}>
        <div className="flex flex-col items-center mb-6 text-center">
          <Logo size={56} variant="light" />
          <h1 className="font-display font-extrabold text-xl text-white tracking-tight mt-4">{title}</h1>
          {subtitle && <p className="text-white/60 text-xs mt-2 leading-relaxed">{subtitle}</p>}
        </div>
        {children}
      </div>
    </div>
  )
}
