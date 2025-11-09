import { useState, useEffect, useRef } from 'react'
import RequireSession from '../../components/RequireSession'
import LogoutButton from '../../components/LogoutButton'
import { postJSON } from '../../lib/api'
import { supabaseClient } from '../../lib/supabaseClient'

type ChatMessage = {
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
}

type InterviewState = {
  step: number
  profile: any
  completed: boolean
}

export default function StudentInterview() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [currentMessage, setCurrentMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [interviewState, setInterviewState] = useState<InterviewState | null>(null)
  const [userId, setUserId] = useState<string>('')
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const controller = new AbortController()
    initializeChat(controller.signal)
    return () => {
      // Abort in-flight requests on unmount/HMR to avoid ERR_ABORTED noise
      controller.abort()
    }
  }, [])

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  async function initializeChat(signal?: AbortSignal) {
    try {
      if (!supabaseClient) throw new Error('Supabase not configured')
      const { data: { session } } = await supabaseClient.auth.getSession()
      if (!session?.user?.id) throw new Error('User not authenticated')
      
      setUserId(session.user.id)
      
      // Start the interview
      const response = await postJSON('/ai/chat-interview', { 
        userId: session.user.id 
      }, { signal })
      
      setMessages([{
        role: 'assistant',
        content: response.message,
        timestamp: new Date()
      }])
      setInterviewState(response.state)
    } catch (err: any) {
      // Ignore aborted fetch errors during HMR/full reloads in dev
      const msg = String(err?.message || '')
      const isAborted = err?.name === 'AbortError' || /aborted|AbortError|Failed to fetch/i.test(msg)
      if (isAborted) {
        return
      }
      setError(err?.message || 'Failed to initialize chat')
    }
  }

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault()
    if (!currentMessage.trim() || loading) return

    const userMessage = currentMessage.trim()
    setCurrentMessage('')
    setLoading(true)
    setError(null)

    // Add user message to chat
    const newUserMessage: ChatMessage = {
      role: 'user',
      content: userMessage,
      timestamp: new Date()
    }
    setMessages(prev => [...prev, newUserMessage])

    try {
      const response = await postJSON('/ai/chat-interview', {
        userId,
        message: userMessage,
        state: interviewState
      })

      // Add AI response to chat
      const aiMessage: ChatMessage = {
        role: 'assistant',
        content: response.message,
        timestamp: new Date()
      }
      setMessages(prev => [...prev, aiMessage])
      setInterviewState(response.state)

      // If interview is completed, mark completion and present CTA to take mock exam
      if (response.completed) {
        localStorage.setItem('aiInterviewCompleted', 'true')
        setInterviewState(prev => ({ ...(prev || {}), completed: true, profile: response.state?.profile }))
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to send message')
    } finally {
      setLoading(false)
    }
  }

  return (
    <RequireSession>
      <main className="h-screen flex flex-col bg-gray-50">
        {/* Header */}
        <div className="bg-white border-b px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-blue-600 flex items-center justify-center">
              <span className="text-white font-semibold">AI</span>
            </div>
            <div>
              <h1 className="text-xl font-bold">AI Learning Advisor</h1>
              <p className="text-sm text-gray-600">Let's discover your perfect courses</p>
            </div>
          </div>
          <LogoutButton />
        </div>

        {/* Chat Messages */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.map((message, index) => (
            <div
              key={index}
              className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                  message.role === 'user'
                    ? 'bg-blue-600 text-white'
                    : 'bg-white border shadow-sm'
                }`}
              >
                <p className="text-sm">{message.content}</p>
                <p className={`text-xs mt-1 ${
                  message.role === 'user' ? 'text-blue-100' : 'text-gray-500'
                }`}>
                  {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>
          ))}
          
          {loading && (
            <div className="flex justify-start">
              <div className="bg-white border shadow-sm rounded-lg px-4 py-2 max-w-xs">
                <div className="flex items-center space-x-2">
                  <div className="flex space-x-1">
                    <div className="h-2 w-2 bg-gray-400 rounded-full animate-bounce"></div>
                    <div className="h-2 w-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                    <div className="h-2 w-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                  </div>
                  <span className="text-xs text-gray-500">AI is typing...</span>
                </div>
              </div>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>

        {/* Error Message */}
        {error && (
          <div className="px-6 py-2">
            <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-2">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          </div>
        )}

        {/* Message Input */}
        <div className="bg-white border-t px-6 py-4">
          <form onSubmit={sendMessage} className="flex gap-3">
            <input
              type="text"
              value={currentMessage}
              onChange={(e) => setCurrentMessage(e.target.value)}
              placeholder="Type your response..."
              className="flex-1 border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              disabled={loading || interviewState?.completed}
            />
            <button
              type="submit"
              disabled={loading || !currentMessage.trim() || interviewState?.completed}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Sending...' : 'Send'}
            </button>
          </form>
          
          {interviewState?.completed && (
            <div className="mt-4 text-center">
              <p className="text-sm text-gray-700 mb-3">
                Interview complete! You can now take a personalized mock exam.
              </p>
              <a
                href="/student/mock-exam"
                className="inline-block px-4 py-2 rounded bg-blue-600 text-white"
              >
                Take Mock Exam
              </a>
            </div>
          )}
        </div>
      </main>
    </RequireSession>
  )
}
