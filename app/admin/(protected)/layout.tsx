import { requireAdmin } from '@/lib/auth/requireAdmin'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import AdminSidebar from '@/components/admin/Sidebar'
import DashboardThemeProvider from '@/components/admin/DashboardThemeProvider'
import ThemeSwitcher from '@/components/admin/ThemeSwitcher'

export default async function ProtectedLayout({ children }: { children: React.ReactNode }) {
  // Logado mas fora de public.admins também volta pro login
  if (!(await requireAdmin())) redirect('/admin/login?erro=sem-permissao')

  // Badge da sidebar: leads novos OU com retorno vencido (em aberto). Só COUNT.
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Recife' }).format(new Date())
  const supabase = await createClient()
  const { count: pendingLeads } = await supabase
    .from('leads')
    .select('id', { count: 'exact', head: true })
    .or(`status.eq.new,and(status.eq.contacted,follow_up_at.lte.${today})`)

  return (
    <DashboardThemeProvider>
      <div className="flex min-h-screen" style={{ background: 'var(--dash-bg)' }}>
        <AdminSidebar pendingLeads={pendingLeads ?? 0} />
        {/* Desktop: ml-64 | Mobile/Tablet: ml-0 com padding-top para o botão hamburger */}
        <main className="flex-1 lg:ml-64 pt-16 lg:pt-0 px-4 md:px-6 lg:px-8 py-6 lg:py-8 min-w-0">
          <div className="fixed top-4 right-4 z-40">
            <ThemeSwitcher />
          </div>
          {children}
        </main>
      </div>
    </DashboardThemeProvider>
  )
}
