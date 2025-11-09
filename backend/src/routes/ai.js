const express = require('express');
const { openai, DEFAULT_MODEL } = require('../config/openai');
const { supabase } = require('../config/supabase');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Chat interview endpoint
router.post('/chat-interview', authenticateToken, async (req, res) => {
  try {
    const { message, interviewState } = req.body;
    const userId = req.user.id;

    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    // Initialize interview state if not provided
    const currentState = interviewState || {
      step: 0,
      profile: {
        interests: [],
        experience: '',
        goals: [],
        learning_styles: []
      },
      completed: false
    };

    // Define interview questions and flow
    const interviewFlow = [
      {
        question: "Hi! I'm your AI learning advisor. I'm here to help you find the perfect courses based on your interests and goals. Let's start with what you're passionate about - what subjects or topics interest you the most?",
        extractField: 'interests',
        followUp: "Great choices! "
      },
      {
        question: "How would you describe your current experience level with learning new topics? Are you a beginner who likes to start from the basics, intermediate with some background knowledge, or advanced looking for specialized content?",
        extractField: 'experience',
        followUp: "Perfect! "
      },
      {
        question: "What are your main learning goals? Are you looking to advance your career, learn for personal enrichment, develop specific skills, or perhaps prepare for exams?",
        extractField: 'goals',
        followUp: "Excellent goals! "
      },
      {
        question: "Finally, how do you prefer to learn? Do you like visual content like videos and diagrams, hands-on practice and exercises, reading and text-based materials, or interactive discussions and Q&A?",
        extractField: 'learning_styles',
        followUp: "Thank you for sharing! "
      }
    ];

    let aiResponse = '';
    let newState = { ...currentState };

    if (currentState.step < interviewFlow.length) {
      const currentQuestion = interviewFlow[currentState.step];
      
      // Process user's response using AI
      const completion = await openai.chat.completions.create({
        model: DEFAULT_MODEL,
        messages: [
          {
            role: 'system',
            content: `You are an AI learning advisor conducting an interview to understand a student's learning preferences. 
            
            Current question focus: ${currentQuestion.extractField}
            
            Extract relevant information from the user's response and format it appropriately:
            - For interests: extract subject areas, topics, or fields of study as an array
            - For experience: classify as 'beginner', 'intermediate', or 'advanced'
            - For goals: extract learning objectives or purposes as an array
            - For learning_styles: extract preferred learning methods as an array
            
            Respond with a JSON object containing:
            {
              "extracted_data": [extracted information based on the field],
              "acknowledgment": "Brief, encouraging response to their answer (1-2 sentences)",
              "transition": "Natural transition to next question or completion"
            }
            
            Keep responses conversational and encouraging.`
          },
          {
            role: 'user',
            content: message
          }
        ],
        temperature: 0.7,
        max_tokens: 300
      });

      try {
        const aiData = JSON.parse(completion.choices[0].message.content);
        
        // Update profile with extracted data
        newState.profile[currentQuestion.extractField] = aiData.extracted_data;
        
        // Move to next step
        newState.step = currentState.step + 1;
        
        // Generate response
        if (newState.step < interviewFlow.length) {
          const nextQuestion = interviewFlow[newState.step];
          aiResponse = `${aiData.acknowledgment} ${aiData.transition}\n\n${nextQuestion.question}`;
        } else {
          // Interview completed
          newState.completed = true;
          
          // Save profile to database
          const { error: profileError } = await supabase
            .from('ai_profiles')
            .upsert({
              user_id: userId,
              interests: newState.profile.interests,
              experience: newState.profile.experience,
              goals: newState.profile.goals,
              learning_styles: newState.profile.learning_styles,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            }, { onConflict: 'user_id' });

          if (profileError) {
            console.error('Profile save error:', profileError);
          }

          aiResponse = `${aiData.acknowledgment} ${aiData.transition}\n\nPerfect! I now have a complete picture of your learning preferences. Based on your interests in ${newState.profile.interests.join(', ')}, your ${newState.profile.experience} experience level, and your goals to ${newState.profile.goals.join(' and ')}, I'll be able to recommend the most suitable courses for you.\n\nYour profile has been saved and you'll be redirected to start your personalized learning journey!`;
        }
      } catch (parseError) {
        console.error('AI response parsing error:', parseError);
        // Fallback response
        aiResponse = "I understand. Let me ask you the next question to better understand your learning preferences.";
        newState.step = currentState.step + 1;
      }
    } else {
      aiResponse = "Your interview is already complete! You can now proceed to explore your personalized course recommendations.";
    }

    res.json({
      response: aiResponse,
      interviewState: newState
    });

  } catch (error) {
    console.error('Chat interview error:', error);
    res.status(500).json({ error: 'Failed to process interview response' });
  }
});

// Generate course recommendations
router.post('/recommendations', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;

    // Get user's AI profile
    const { data: profile, error: profileError } = await supabase
      .from('ai_profiles')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (profileError || !profile) {
      return res.status(404).json({ error: 'User profile not found. Please complete the interview first.' });
    }

    // Generate recommendations using AI
    const completion = await openai.chat.completions.create({
      model: DEFAULT_MODEL,
      messages: [
        {
          role: 'system',
          content: `You are an AI course recommendation system. Based on the user's profile, recommend 5-8 relevant courses.
          
          Respond with a JSON array of course objects, each containing:
          {
            "title": "Course title",
            "description": "Brief course description (2-3 sentences)",
            "difficulty": "beginner|intermediate|advanced",
            "duration": "Estimated duration (e.g., '4 weeks', '2 months')",
            "topics": ["topic1", "topic2", "topic3"],
            "learning_style_match": "How this course matches their preferred learning style",
            "relevance_score": 0.95
          }
          
          Make sure recommendations align with their interests, experience level, goals, and learning styles.`
        },
        {
          role: 'user',
          content: `User Profile:
          - Interests: ${profile.interests.join(', ')}
          - Experience Level: ${profile.experience}
          - Goals: ${profile.goals.join(', ')}
          - Learning Styles: ${profile.learning_styles.join(', ')}`
        }
      ],
      temperature: 0.7,
      max_tokens: 1500
    });

    const recommendations = JSON.parse(completion.choices[0].message.content);

    // Save recommendations to database
    const { error: saveError } = await supabase
      .from('recommendations')
      .upsert({
        user_id: userId,
        recommendations: recommendations,
        generated_at: new Date().toISOString()
      }, { onConflict: 'user_id' });

    if (saveError) {
      console.error('Recommendations save error:', saveError);
    }

    res.json({ recommendations });

  } catch (error) {
    console.error('Recommendations error:', error);
    res.status(500).json({ error: 'Failed to generate recommendations' });
  }
});

// Get user's saved recommendations
router.get('/recommendations', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;

    const { data, error } = await supabase
      .from('recommendations')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error) {
      return res.status(404).json({ error: 'No recommendations found' });
    }

    res.json({ recommendations: data.recommendations });
  } catch (error) {
    console.error('Get recommendations error:', error);
    res.status(500).json({ error: 'Failed to fetch recommendations' });
  }
});

// Generate AI feedback
router.post('/feedback', authenticateToken, async (req, res) => {
  try {
    const { type, content } = req.body;
    const userId = req.user.id;

    if (!type || !content) {
      return res.status(400).json({ error: 'Type and content are required' });
    }

    // Generate AI feedback based on type
    const completion = await openai.chat.completions.create({
      model: DEFAULT_MODEL,
      messages: [
        {
          role: 'system',
          content: `You are an encouraging AI learning coach. Provide personalized, motivational feedback based on the user's ${type}. 
          Keep responses positive, specific, and actionable. Limit to 2-3 sentences.`
        },
        {
          role: 'user',
          content: `Please provide feedback on my ${type}: ${content}`
        }
      ],
      temperature: 0.8,
      max_tokens: 200
    });

    const feedback = completion.choices[0].message.content;

    // Save feedback to database
    const { error: saveError } = await supabase
      .from('ai_feedback')
      .insert({
        user_id: userId,
        type: type,
        content: content,
        feedback: feedback,
        created_at: new Date().toISOString()
      });

    if (saveError) {
      console.error('Feedback save error:', saveError);
    }

    res.json({ feedback });

  } catch (error) {
    console.error('AI feedback error:', error);
    res.status(500).json({ error: 'Failed to generate feedback' });
  }
});

module.exports = router;