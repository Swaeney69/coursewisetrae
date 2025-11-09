import { useState } from 'react'
import Link from 'next/link'
import { supabaseClient } from '../lib/supabaseClient'

export default function ResetPassword() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setMessage(null)
    setError(null)
    
    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email.trim())) {
      setError('Please enter a valid email address')
      return
    }
    
    setLoading(true)
    try {
      if (!supabaseClient) throw new Error('Supabase is not configured')
      
      const { error } = await supabaseClient.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
        redirectTo: typeof window !== 'undefined' ? `${window.location.origin}/update-password` : undefined,
      })
      
      if (error) throw error
      
      setMessage('Password reset email sent! Check your inbox and click the link to set a new password.')
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <form onSubmit={onSubmit} className="max-w-md w-full space-y-6 bg-white shadow rounded p-8">
        <h1 className="text-2xl font-bold">Reset Password</h1>
        <p className="text-sm text-gray-600">Enter your email address and we'll send you a link to reset your password.</p>
        
        {message && (
          <div className="bg-green-50 border border-green-200 rounded-md p-4">
            <p className="text-sm text-green-600">{message}</p>
            <p className="text-xs text-green-500 mt-2">
              Don't see the email? Check your spam folder or try again with a different email.
            </p>
          </div>
        )}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-md p-4">
            <p className="text-sm text-red-600">{error}</p>
          </div>
        )}
        
        <input 
          className="w-full border rounded p-3" 
          placeholder="Enter your email address" 
          type="email"
          value={email} 
          onChange={e=>setEmail(e.target.value)}
          required
        />
        
        <button 
          className="w-full px-4 py-3 rounded bg-blue-600 text-white disabled:opacity-50" 
          disabled={loading || !email}
        >
          {loading ? 'Sending...' : 'Send Reset Link'}
        </button>
        
        <p className="text-sm text-gray-600 text-center">
          Remember your password? <Link href="/login" className="text-blue-600 hover:underline">Back to Login</Link>
        </p>
      </form>
    </main>
  )
}

