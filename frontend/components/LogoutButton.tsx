import { useState } from 'react'
import { useRouter } from 'next/router'
import { supabaseClient } from '../lib/supabaseClient'

type Props = {
  className?: string
  redirectTo?: string
}

export default function LogoutButton({ className = '', redirectTo = '/' }: Props) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  async function logout() {
    setLoading(true)
    await supabaseClient?.auth.signOut()
    try {
      localStorage.removeItem('userId')
      localStorage.removeItem('token')
    } catch {}
    router.replace(redirectTo)
  }

  return (
    <button
      onClick={logout}
      disabled={loading}
      className={`px-3 py-1 rounded bg-gray-800 text-white hover:bg-gray-700 disabled:opacity-50 ${className}`}
    >
      {loading ? 'Signing out…' : 'Logout'}
    </button>
  )
}
