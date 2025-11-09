const express = require('express');
const { supabase } = require('../config/supabase');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// All user routes require authentication
router.use(authenticateToken);

// Get user's AI profile
router.get('/profile', async (req, res) => {
  try {
    const userId = req.user.id;

    const { data: profile, error } = await supabase
      .from('ai_profiles')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error && error.code !== 'PGRST116') { // PGRST116 = no rows returned
      throw error;
    }

    res.json({ profile: profile || null });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

// Create or update user's AI profile
router.post('/profile', async (req, res) => {
  try {
    const userId = req.user.id;
    const { interests, experience, goals, learning_styles } = req.body;

    if (!interests || !experience || !goals || !learning_styles) {
      return res.status(400).json({ 
        error: 'All profile fields are required: interests, experience, goals, learning_styles' 
      });
    }

    const profileData = {
      user_id: userId,
      interests: Array.isArray(interests) ? interests : [interests],
      experience,
      goals: Array.isArray(goals) ? goals : [goals],
      learning_styles: Array.isArray(learning_styles) ? learning_styles : [learning_styles],
      updated_at: new Date().toISOString()
    };

    // Check if profile exists
    const { data: existingProfile } = await supabase
      .from('ai_profiles')
      .select('user_id')
      .eq('user_id', userId)
      .single();

    let result;
    if (existingProfile) {
      // Update existing profile
      const { data, error } = await supabase
        .from('ai_profiles')
        .update(profileData)
        .eq('user_id', userId)
        .select()
        .single();
      
      if (error) throw error;
      result = data;
    } else {
      // Create new profile
      profileData.created_at = new Date().toISOString();
      const { data, error } = await supabase
        .from('ai_profiles')
        .insert(profileData)
        .select()
        .single();
      
      if (error) throw error;
      result = data;
    }

    res.json({
      message: 'Profile saved successfully',
      profile: result
    });

  } catch (error) {
    console.error('Save profile error:', error);
    res.status(500).json({ error: 'Failed to save profile' });
  }
});

// Get user's exam sessions
router.get('/exams', async (req, res) => {
  try {
    const userId = req.user.id;
    const limit = parseInt(req.query.limit) || 10;
    const offset = parseInt(req.query.offset) || 0;

    const { data: examSessions, error } = await supabase
      .from('exam_sessions')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) throw error;

    res.json({ examSessions });
  } catch (error) {
    console.error('Get exams error:', error);
    res.status(500).json({ error: 'Failed to fetch exam sessions' });
  }
});

// Create new exam session
router.post('/exams', async (req, res) => {
  try {
    const userId = req.user.id;
    const { questions, settings } = req.body;

    if (!questions || !Array.isArray(questions)) {
      return res.status(400).json({ error: 'Questions array is required' });
    }

    const examData = {
      user_id: userId,
      questions,
      settings: settings || {},
      answers: {},
      score: null,
      completed: false,
      started_at: new Date().toISOString(),
      created_at: new Date().toISOString()
    };

    const { data: examSession, error } = await supabase
      .from('exam_sessions')
      .insert(examData)
      .select()
      .single();

    if (error) throw error;

    res.status(201).json({
      message: 'Exam session created successfully',
      examSession
    });

  } catch (error) {
    console.error('Create exam error:', error);
    res.status(500).json({ error: 'Failed to create exam session' });
  }
});

// Update exam session (save answers, complete exam)
router.put('/exams/:examId', async (req, res) => {
  try {
    const userId = req.user.id;
    const { examId } = req.params;
    const { answers, completed, score } = req.body;

    const updateData = {
      updated_at: new Date().toISOString()
    };

    if (answers) updateData.answers = answers;
    if (typeof completed === 'boolean') {
      updateData.completed = completed;
      if (completed) {
        updateData.completed_at = new Date().toISOString();
      }
    }
    if (typeof score === 'number') updateData.score = score;

    const { data: examSession, error } = await supabase
      .from('exam_sessions')
      .update(updateData)
      .eq('id', examId)
      .eq('user_id', userId) // Ensure user can only update their own exams
      .select()
      .single();

    if (error) throw error;

    res.json({
      message: 'Exam session updated successfully',
      examSession
    });

  } catch (error) {
    console.error('Update exam error:', error);
    res.status(500).json({ error: 'Failed to update exam session' });
  }
});

// Get specific exam session
router.get('/exams/:examId', async (req, res) => {
  try {
    const userId = req.user.id;
    const { examId } = req.params;

    const { data: examSession, error } = await supabase
      .from('exam_sessions')
      .select('*')
      .eq('id', examId)
      .eq('user_id', userId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return res.status(404).json({ error: 'Exam session not found' });
      }
      throw error;
    }

    res.json({ examSession });
  } catch (error) {
    console.error('Get exam error:', error);
    res.status(500).json({ error: 'Failed to fetch exam session' });
  }
});

// Get user's course recommendations
router.get('/recommendations', async (req, res) => {
  try {
    const userId = req.user.id;

    const { data: recommendations, error } = await supabase
      .from('recommendations')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error && error.code !== 'PGRST116') {
      throw error;
    }

    res.json({ recommendations: recommendations || null });
  } catch (error) {
    console.error('Get recommendations error:', error);
    res.status(500).json({ error: 'Failed to fetch recommendations' });
  }
});

// Get user's AI feedback history
router.get('/feedback', async (req, res) => {
  try {
    const userId = req.user.id;
    const limit = parseInt(req.query.limit) || 20;
    const offset = parseInt(req.query.offset) || 0;

    const { data: feedback, error } = await supabase
      .from('ai_feedback')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) throw error;

    res.json({ feedback });
  } catch (error) {
    console.error('Get feedback error:', error);
    res.status(500).json({ error: 'Failed to fetch feedback' });
  }
});

// Get user statistics
router.get('/stats', async (req, res) => {
  try {
    const userId = req.user.id;

    // Get exam statistics
    const { data: examSessions, error: examError } = await supabase
      .from('exam_sessions')
      .select('score, completed, created_at')
      .eq('user_id', userId);

    if (examError) throw examError;

    // Get profile completion status
    const { data: profile, error: profileError } = await supabase
      .from('ai_profiles')
      .select('created_at')
      .eq('user_id', userId)
      .single();

    // Calculate statistics
    const totalExams = examSessions.length;
    const completedExams = examSessions.filter(e => e.completed).length;
    const averageScore = completedExams > 0 
      ? examSessions
          .filter(e => e.completed && e.score !== null)
          .reduce((sum, e) => sum + e.score, 0) / completedExams
      : 0;

    const bestScore = examSessions.length > 0 
      ? Math.max(...examSessions.map(e => e.score || 0))
      : 0;

    // Recent activity (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    
    const recentExams = examSessions.filter(e => 
      new Date(e.created_at) > sevenDaysAgo
    ).length;

    res.json({
      exams: {
        total: totalExams,
        completed: completedExams,
        averageScore: Math.round(averageScore * 100) / 100,
        bestScore,
        recentActivity: recentExams
      },
      profile: {
        completed: !!profile,
        completedAt: profile?.created_at || null
      }
    });

  } catch (error) {
    console.error('Get user stats error:', error);
    res.status(500).json({ error: 'Failed to fetch user statistics' });
  }
});

module.exports = router;