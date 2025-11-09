import { useState, useEffect } from 'react'
import { useSupabaseClient, useUser } from '@supabase/auth-helpers-react'
import { useRouter } from 'next/router'

export default function TestAuthFlow() {
  const supabase = useSupabaseClient()
  const user = useUser()
  const router = useRouter()
  
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [question, setQuestion] = useState<any>(null)
  const [answer, setAnswer] = useState('')
  const [feedback, setFeedback] = useState<string | null>(null)
  const [history, setHistory] = useState<any[]>([])
  const [testStatus, setTestStatus] = useState<{
    auth: boolean;
    start: boolean;
    submit: boolean;
    finish: boolean;
  }>({
    auth: false,
    start: false,
    submit: false,
    finish: false,
  })

  // Check authentication
  useEffect(() => {
    if (!user) {
      router.push('/login')
    } else {
      setTestStatus(prev => ({ ...prev, auth: true }))
      setLoading(false)
    }
  }, [user, router])

  // Test start API
  const testStart = async () => {
    try {
      setLoading(true)
      const resp = await fetch('/api/interview/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          profile: { 
            subject: 'math', 
            gradeLevel: 'highschool' 
          }, 
          count: 3 
        })
      })
      
      if (!resp.ok) {
        throw new Error(`Start API failed with status: ${resp.status}`)
      }
      
      const data = await resp.json()
      setSessionId(data.sessionId)
      setQuestion(data.question)
      setTestStatus(prev => ({ ...prev, start: true }))
      setFeedback('Start API successful! Session created with first question.')
    } catch (err: any) {
      setError(`Start API error: ${err.message}`)
    } finally {
      setLoading(false)
    }
  }

  // Test submit API
  const testSubmit = async () => {
    if (!sessionId || !question) {
      setError('Cannot submit without active session and question')
      return
    }
    
    try {
      setLoading(true)
      const resp = await fetch('/api/interview/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          sessionId, 
          questionId: question.id, 
          userAnswer: answer || 'Test answer for verification' 
        })
      })
      
      if (!resp.ok) {
        throw new Error(`Submit API failed with status: ${resp.status}`)
      }
      
      const data = await resp.json()
      setHistory(prev => [...prev, { 
        question: question.prompt, 
        answer: answer || 'Test answer for verification',
        correct: data.correct,
        hint: data.hint
      }])
      
      setQuestion(data.nextQuestion)
      setAnswer('')
      setTestStatus(prev => ({ ...prev, submit: true }))
      setFeedback(`Submit API successful! ${data.correct ? 'Answer correct' : 'Answer incorrect, hint provided'}`)
    } catch (err: any) {
      setError(`Submit API error: ${err.message}`)
    } finally {
      setLoading(false)
    }
  }

  // Test finish API
  const testFinish = async () => {
    if (!sessionId) {
      setError('Cannot finish without active session')
      return
    }
    
    try {
      setLoading(true)
      const resp = await fetch('/api/interview/finish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId })
      })
      
      if (!resp.ok) {
        throw new Error(`Finish API failed with status: ${resp.status}`)
      }
      
      const data = await resp.json()
      setTestStatus(prev => ({ ...prev, finish: true }))
      setFeedback(`Finish API successful! Score: ${data.score}, Recommendations provided.`)
    } catch (err: any) {
      setError(`Finish API error: ${err.message}`)
    } finally {
      setLoading(false)
    }
  }

  if (loading && !user) return <div className="p-8">Loading...</div>
  if (error) return <div className="p-8 text-red-500">Error: {error}</div>

  return (
    <div className="container mx-auto p-4">
      <h1 className="text-2xl font-bold mb-6">Interview Authentication Flow Test</h1>
      
      <div className="bg-white p-6 rounded-lg shadow-md mb-8">
        <h2 className="text-xl font-semibold mb-4">Test Status</h2>
        
        <div className="space-y-2">
          <div className="flex items-center">
            <span className={`inline-block w-4 h-4 rounded-full mr-2 ${testStatus.auth ? 'bg-green-500' : 'bg-gray-300'}`}></span>
            <span>Authentication: {testStatus.auth ? 'Passed' : 'Not Tested'}</span>
          </div>
          
          <div className="flex items-center">
            <span className={`inline-block w-4 h-4 rounded-full mr-2 ${testStatus.start ? 'bg-green-500' : 'bg-gray-300'}`}></span>
            <span>Start API: {testStatus.start ? 'Passed' : 'Not Tested'}</span>
          </div>
          
          <div className="flex items-center">
            <span className={`inline-block w-4 h-4 rounded-full mr-2 ${testStatus.submit ? 'bg-green-500' : 'bg-gray-300'}`}></span>
            <span>Submit API: {testStatus.submit ? 'Passed' : 'Not Tested'}</span>
          </div>
          
          <div className="flex items-center">
            <span className={`inline-block w-4 h-4 rounded-full mr-2 ${testStatus.finish ? 'bg-green-500' : 'bg-gray-300'}`}></span>
            <span>Finish API: {testStatus.finish ? 'Passed' : 'Not Tested'}</span>
          </div>
        </div>
        
        {feedback && (
          <div className="mt-4 p-3 bg-blue-50 text-blue-800 rounded">
            {feedback}
          </div>
        )}
      </div>
      
      <div className="space-y-4">
        <button
          onClick={testStart}
          disabled={testStatus.start}
          className={`px-4 py-2 rounded ${testStatus.start ? 'bg-gray-300' : 'bg-blue-600 text-white hover:bg-blue-700'}`}
        >
          1. Test Start API
        </button>
        
        {testStatus.start && !testStatus.submit && (
          <div className="bg-white p-4 rounded-lg shadow-md">
            <h3 className="font-medium mb-2">Current Question:</h3>
            <p className="mb-4">{question?.prompt}</p>
            
            <div className="mb-4">
              <label className="block text-sm font-medium mb-1">Your Answer</label>
              <textarea
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                className="w-full p-2 border rounded"
                rows={2}
              />
            </div>
            
            <button
              onClick={testSubmit}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              2. Test Submit API
            </button>
          </div>
        )}
        
        {testStatus.submit && !testStatus.finish && (
          <button
            onClick={testFinish}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            3. Test Finish API
          </button>
        )}
        
        {history.length > 0 && (
          <div className="bg-white p-4 rounded-lg shadow-md">
            <h3 className="font-medium mb-2">Submission History:</h3>
            <div className="space-y-3">
              {history.map((item, index) => (
                <div key={index} className="border-b pb-2">
                  <p className="font-medium">Q: {item.question}</p>
                  <p>A: {item.answer}</p>
                  <p className={item.correct ? 'text-green-600' : 'text-red-600'}>
                    {item.correct ? '✓ Correct' : '✗ Incorrect'}
                  </p>
                  {!item.correct && item.hint && (
                    <p className="text-blue-600">Hint: {item.hint}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
        
        {testStatus.finish && (
          <div className="bg-green-50 p-4 rounded-lg shadow-md text-green-800">
            <h3 className="font-medium mb-2">All Tests Passed!</h3>
            <p>The interview flow with authentication is working correctly.</p>
          </div>
        )}
      </div>
    </div>
  )
}