import { redirect } from 'next/navigation'
import { createClient, getCurrentUser } from '@/lib/supabase/server'
import AppShellHost from '@/components/app-shell-host'

export default async function AppGroupLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const user = await getCurrentUser()
  if (!user) redirect('/login')

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('is_admin, onboarding_completed, subject_combinations')
    .eq('id', user.id)
    .maybeSingle()

  // A transient read failure is not "this learner never onboarded". Treating
  // them the same sent fully onboarded users back to the wizard on a cold
  // browser start; surface the error instead.
  if (profileError) throw profileError

  // First run belongs to placement by doing. /onboarding lives outside
  // this group, so this redirect cannot loop.
  if (!profile?.onboarding_completed) {
    redirect('/onboarding')
  }

  return (
    <AppShellHost
      email={user.email ?? null}
      isAdmin={profile?.is_admin ?? false}
      subjectCombinations={Array.isArray(profile?.subject_combinations) ? (profile.subject_combinations as string[]) : []}
    >
      {children}
    </AppShellHost>
  )
}
