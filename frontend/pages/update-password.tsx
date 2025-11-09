import { useState, useEffect } from 'react'
import { useRouter } from 'next/router'
import Link from 'next/link'
import { supabaseClient } from '../lib/supabaseClient'

export default function UpdatePassword() {
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [sessionValid, setSessionValid] = useState<boolean | null>(null)
  const router = useRouter()

  useEffect(() => {
    // Check if user has a valid session from password reset
    const checkSession = async () => {
      try {
        const { data: { session }, error } = await supabaseClient.auth.getSession()
        if (error) throw error
        
        if (!session) {
          setError('Invalid or expired reset link. Please request a new password reset.')
          setSessionValid(false)
        } else {
          setSessionValid(true)
        }
      } catch (err: any) {
        setError('Session validation failed: ' + err.message)
        setSessionValid(false)
      }
    }
    
    checkSession()
  }, [])

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setMessage(null)
    setError(null)
    
    if (password !== confirmPassword) {
      setError('Passwords do not match')
      return
    }
    
    if (password.length < 6) {
      setError('Password must be at least 6 characters long')
      return
    }
    
    setLoading(true)
    try {
      if (!supabaseClient) throw new Error('Supabase is not configured')
      const { error } = await supabaseClient.auth.updateUser({ password })
      if (error) throw error
      
      setMessage('Password updated successfully! Redirecting to login...')
      
      // Redirect to login after 2 seconds
      setTimeout(() => {
        router.push('/login')
      }, 2000)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  if (sessionValid === null) {
    return (
      <main className="min-h-screen flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white shadow rounded p-8 text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Validating reset link...</p>
        </div>
      </main>
    )
  }

  if (sessionValid === false) {
    return (
      <main className="min-h-screen flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white shadow rounded p-8 text-center space-y-4">
          <h1 className="text-2xl font-bold text-red-600">Invalid Reset Link</h1>
          <p className="text-gray-600">This password reset link is invalid or has expired.</p>
          <div className="space-y-2">
            <Link href="/reset-password" className="block w-full px-4 py-3 rounded bg-blue-600 text-white hover:bg-blue-700">
              Request New Reset Link
            </Link>
            <Link href="/login" className="block w-full px-4 py-3 rounded border border-gray-300 text-gray-700 hover:bg-gray-50">
              Back to Login
            </Link>
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <form onSubmit={onSubmit} className="max-w-md w-full space-y-6 bg-white shadow rounded p-8">
        <h1 className="text-2xl font-bold">Set New Password</h1>
        <p className="text-sm text-gray-600">Enter your new password below</p>
        
        {message && <p className="text-sm text-green-600">{message}</p>}
        {error && <p className="text-sm text-red-600">{error}</p>}
        
        <div className="space-y-4">
          <input 
            className="w-full border rounded p-3" 
            placeholder="New password" 
            type="password" 
            value={password} 
            onChange={e=>setPassword(e.target.value)}
            minLength={6}
            required
          />
          <input 
            className="w-full border rounded p-3" 
            placeholder="Confirm new password" 
            type="password" 
            value={confirmPassword} 
            onChange={e=>setConfirmPassword(e.target.value)}
            minLength={6}
            required
          />
        </div>
        
        <button 
          className="w-full px-4 py-3 rounded bg-blue-600 text-white disabled:opacity-50" 
          disabled={loading || !password || !confirmPassword}
        >
          {loading ? 'Updating...' : 'Update Password'}
        </button>
        
        <p className="text-sm text-gray-600 text-center">
          <Link href="/login" className="text-blue-600 hover:underline">Back to Login</Link>
        </p>
      </form>
    </main>
  )
}

