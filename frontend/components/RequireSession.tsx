import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import { useSupabaseClient } from '@supabase/auth-helpers-react'

type Props = {
  children: React.ReactNode
  redirectTo?: string
}

export default function RequireSession({ children, redirectTo = '/login' }: Props) {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const supabase = useSupabaseClient()

  useEffect(() => {
    let mounted = true

    async function check() {
      if (!supabase || !supabase.auth || typeof supabase.auth.getSession !== 'function') {
        router.replace(redirectTo)
        return
      }

      let session: any = null
      try {
        const res = await supabase.auth.getSession()
        session = res?.data?.session ?? null
      } catch {
        session = null
      }

      if (!mounted) return

      if (!session) {
        router.replace(redirectTo)
        return
      }

      const supabaseUserId = session.user.id
      try {
        const existing = localStorage.getItem('userId')
        if (!existing || existing !== supabaseUserId) {
          localStorage.setItem('userId', supabaseUserId)
        }
      } catch {}

      setLoading(false)
    }

    check()

    const auth = supabase?.auth as any
    const authListener = auth && typeof auth.onAuthStateChange === 'function'
      ? auth.onAuthStateChange((_event: any, session: any) => {
          if (!session) {
            router.replace(redirectTo)
          }
        })
      : null

    return () => {
      mounted = false
      authListener?.data?.subscription?.unsubscribe()
    }
  }, [router, redirectTo])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin h-6 w-6 border-2 border-blue-600 border-t-transparent rounded-full" />
      </div>
    )
  }

  return <>{children}</>
}
