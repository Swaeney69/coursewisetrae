import type { NextApiRequest, NextApiResponse } from 'next'
import { openai, OPENAI_MODEL } from '../../../lib/openai'
import { getSupabaseServer } from '../../../lib/supabaseServer'

type ChatMessage = {
  role: 'user' | 'assistant'
  content: string
}

type InterviewState = {
  step: number
  profile: {
    interests: string[]
    hobbies?: string[]
    experience: 'beginner' | 'intermediate' | 'advanced'
    goals: string[]
    styles: string[]
    freeform?: string
  }
  completed: boolean
}

const INTERVIEW_QUESTIONS = [
  "Hi! I'm your AI learning advisor. Let's discover the perfect courses for you! First, what subjects or topics genuinely excite you? (e.g., math, science, art, history, technology)",
  "Nice! What are some of your hobbies or activities outside of class? (e.g., robotics, painting, sports, music, debate)",
  "Great choices! Now, how would you describe your current experience level with learning new subjects?",
  "Perfect! What are your main goals for taking courses? Are you preparing for college, exploring careers, building specific skills, or something else?",
  "Excellent! Finally, how do you learn best? Do you prefer hands-on projects, reading, visual content, working with others, or a mix?",
  "Thank you for sharing! Is there anything else about your learning preferences, interests, or goals you'd like me to know?"
]

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).send('Method Not Allowed')
  
  const { userId, message, state } = req.body || {}
  if (!userId) return res.status(400).send('Missing userId')

  try {
    const supabase = getSupabaseServer()
    if (!supabase) return res.status(500).send('Supabase not configured')

    let currentState: InterviewState = state || {
      step: 0,
      profile: { interests: [], hobbies: [], experience: 'beginner', goals: [], styles: [] },
      completed: false
    }

    let response = ''
    let newState = { ...currentState }

    if (currentState.step === 0 && !message) {
      // Initial greeting
      response = INTERVIEW_QUESTIONS[0]
      newState.step = 1
    } else if (message && currentState.step <= INTERVIEW_QUESTIONS.length) {
      // Process user response and update profile
      await processUserResponse(message, newState)
      
      if (newState.step < INTERVIEW_QUESTIONS.length) {
        response = INTERVIEW_QUESTIONS[newState.step]
        newState.step++
      } else {
        // Interview complete
        response = await generateFinalResponse(newState.profile)
        newState.completed = true
        
        // Save profile to database
        await supabase
          .from('ai_profiles')
          .upsert({ 
            user_id: userId, 
            profile: newState.profile, 
            updated_at: new Date().toISOString() 
          }, { onConflict: 'user_id' })
      }
    }

    return res.json({ 
      message: response, 
      state: newState,
      completed: newState.completed 
    })
  } catch (e: any) {
    console.error('Chat interview error:', e)
    return res.status(500).send(e?.message || 'Chat interview error')
  }
}

async function processUserResponse(message: string, state: InterviewState) {
  const step = state.step
  const lowerMessage = message.toLowerCase()

  switch (step) {
    case 1: // Interests
      const interests = extractInterests(message)
      state.profile.interests = interests
      break
    
    case 2: // Hobbies
      const hobbies = extractHobbies(message)
      state.profile.hobbies = hobbies
      break
    
    case 3: // Experience level
      if (lowerMessage.includes('beginner') || lowerMessage.includes('new') || lowerMessage.includes('start')) {
        state.profile.experience = 'beginner'
      } else if (lowerMessage.includes('advanced') || lowerMessage.includes('expert') || lowerMessage.includes('experienced')) {
        state.profile.experience = 'advanced'
      } else {
        state.profile.experience = 'intermediate'
      }
      break
    
    case 4: // Goals
      const goals = extractGoals(message)
      state.profile.goals = goals
      break
    
    case 5: // Learning styles
      const styles = extractLearningStyles(message)
      state.profile.styles = styles
      break
    
    case 6: // Additional info
      state.profile.freeform = message
      break
  }
}

function extractInterests(message: string): string[] {
  const interests = []
  const lowerMessage = message.toLowerCase()
  
  const interestMap = {
    'math': ['math', 'mathematics', 'algebra', 'calculus', 'geometry'],
    'science': ['science', 'biology', 'chemistry', 'physics', 'lab'],
    'computer science': ['computer', 'programming', 'coding', 'tech', 'software', 'web'],
    'history': ['history', 'historical', 'past', 'ancient'],
    'english': ['english', 'literature', 'writing', 'reading', 'language'],
    'art': ['art', 'drawing', 'painting', 'creative', 'design', 'visual'],
    'music': ['music', 'instrument', 'singing', 'audio', 'sound'],
    'sports': ['sports', 'athletics', 'fitness', 'exercise', 'physical']
  }

  for (const [interest, keywords] of Object.entries(interestMap)) {
    if (keywords.some(keyword => lowerMessage.includes(keyword))) {
      interests.push(interest)
    }
  }

  return interests.length > 0 ? interests : ['general studies']
}

function extractHobbies(message: string): string[] {
  const hobbies: string[] = []
  const lowerMessage = message.toLowerCase()
  const hobbyMap = {
    robotics: ['robotics', 'arduino', 'electronics', 'maker', 'lego mindstorms'],
    painting: ['painting', 'drawing', 'sketching', 'art', 'illustration'],
    music: ['music', 'guitar', 'piano', 'violin', 'band', 'choir'],
    sports: ['sports', 'soccer', 'football', 'basketball', 'tennis', 'athletics', 'running'],
    coding: ['coding', 'programming', 'hackathon', 'code club'],
    debate: ['debate', 'model un', 'munc', 'public speaking']
  }
  for (const [hobby, keywords] of Object.entries(hobbyMap)) {
    if (keywords.some((k) => lowerMessage.includes(k))) hobbies.push(hobby)
  }
  return hobbies
}

function extractGoals(message: string): string[] {
  const goals = []
  const lowerMessage = message.toLowerCase()
  
  const goalMap = {
    'college prep': ['college', 'university', 'admission', 'prepare', 'academic'],
    'career exploration': ['career', 'job', 'profession', 'work', 'explore'],
    'skill building': ['skill', 'learn', 'improve', 'develop', 'build'],
    'personal growth': ['personal', 'growth', 'self', 'hobby', 'interest'],
    'creative portfolio': ['portfolio', 'creative', 'showcase', 'project']
  }

  for (const [goal, keywords] of Object.entries(goalMap)) {
    if (keywords.some(keyword => lowerMessage.includes(keyword))) {
      goals.push(goal)
    }
  }

  return goals.length > 0 ? goals : ['skill building']
}

function extractLearningStyles(message: string): string[] {
  const styles = []
  const lowerMessage = message.toLowerCase()
  
  const styleMap = {
    'hands-on': ['hands', 'practical', 'doing', 'build', 'make', 'project'],
    'visual': ['visual', 'see', 'watch', 'diagram', 'chart', 'video'],
    'reading': ['read', 'text', 'book', 'article', 'written'],
    'collaborative': ['group', 'team', 'together', 'collaborate', 'discuss'],
    'independent': ['alone', 'self', 'independent', 'individual']
  }

  for (const [style, keywords] of Object.entries(styleMap)) {
    if (keywords.some(keyword => lowerMessage.includes(keyword))) {
      styles.push(style)
    }
  }

  return styles.length > 0 ? styles : ['mixed approach']
}

async function generateFinalResponse(profile: any): Promise<string> {
  try {
    const prompt = `Based on this student profile, generate a warm, encouraging response (2-3 sentences) that acknowledges their interests and goals:
    
Interests: ${profile.interests.join(', ')}
Experience: ${profile.experience}
Goals: ${profile.goals.join(', ')}
Learning Style: ${profile.styles.join(', ')}
Additional: ${profile.freeform || 'None'}

Keep it personal and motivating.`

    const completion = await openai.chat.completions.create({
      model: OPENAI_MODEL,
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 150
    })

    return completion.choices[0]?.message?.content || 
      "Perfect! I've captured your learning profile. You're ready to take the mock exam and get personalized course recommendations!"
  } catch (e) {
    return "Perfect! I've captured your learning profile. You're ready to take the mock exam and get personalized course recommendations!"
  }
}
