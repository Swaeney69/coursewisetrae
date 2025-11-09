const express = require('express');
const { supabase } = require('../config/supabase');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// All admin routes require authentication and admin role
router.use(authenticateToken);
router.use(requireAdmin);

// Get dashboard statistics
router.get('/dashboard', async (req, res) => {
  try {
    // Get user statistics
    const { data: userStats, error: userError } = await supabase
      .from('users')
      .select('role, created_at')
      .order('created_at', { ascending: false });

    if (userError) throw userError;

    // Get AI profile statistics
    const { data: profileStats, error: profileError } = await supabase
      .from('ai_profiles')
      .select('created_at, interests, experience, goals');

    if (profileError) throw profileError;

    // Get exam statistics
    const { data: examStats, error: examError } = await supabase
      .from('exam_sessions')
      .select('created_at, score, completed');

    if (examError) throw examError;

    // Calculate statistics
    const totalUsers = userStats.length;
    const studentsCount = userStats.filter(u => u.role === 'student').length;
    const adminsCount = userStats.filter(u => u.role === 'admin').length;
    const profilesCompleted = profileStats.length;
    const examsCompleted = examStats.filter(e => e.completed).length;
    const averageScore = examStats.length > 0 
      ? examStats.reduce((sum, e) => sum + (e.score || 0), 0) / examStats.length 
      : 0;

    // Recent activity (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const recentUsers = userStats.filter(u => new Date(u.created_at) > thirtyDaysAgo).length;
    const recentProfiles = profileStats.filter(p => new Date(p.created_at) > thirtyDaysAgo).length;
    const recentExams = examStats.filter(e => new Date(e.created_at) > thirtyDaysAgo).length;

    // Popular interests
    const interestCounts = {};
    profileStats.forEach(profile => {
      if (profile.interests) {
        profile.interests.forEach(interest => {
          interestCounts[interest] = (interestCounts[interest] || 0) + 1;
        });
      }
    });

    const popularInterests = Object.entries(interestCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 10)
      .map(([interest, count]) => ({ interest, count }));

    res.json({
      overview: {
        totalUsers,
        studentsCount,
        adminsCount,
        profilesCompleted,
        examsCompleted,
        averageScore: Math.round(averageScore * 100) / 100
      },
      recentActivity: {
        newUsers: recentUsers,
        newProfiles: recentProfiles,
        newExams: recentExams
      },
      popularInterests,
      userGrowth: userStats.slice(0, 30) // Last 30 users for growth chart
    });

  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({ error: 'Failed to fetch dashboard statistics' });
  }
});

// Get all users with pagination
router.get('/users', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const search = req.query.search || '';
    const role = req.query.role || '';

    let query = supabase
      .from('users')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false });

    // Apply filters
    if (search) {
      query = query.or(`full_name.ilike.%${search}%,email.ilike.%${search}%`);
    }
    
    if (role) {
      query = query.eq('role', role);
    }

    // Apply pagination
    const from = (page - 1) * limit;
    const to = from + limit - 1;
    query = query.range(from, to);

    const { data: users, error, count } = await query;

    if (error) throw error;

    res.json({
      users,
      pagination: {
        page,
        limit,
        total: count,
        totalPages: Math.ceil(count / limit)
      }
    });

  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// Get user details with profile and activity
router.get('/users/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    // Get user basic info
    const { data: user, error: userError } = await supabase
      .from('users')
      .select('*')
      .eq('id', userId)
      .single();

    if (userError) throw userError;

    // Get AI profile
    const { data: profile, error: profileError } = await supabase
      .from('ai_profiles')
      .select('*')
      .eq('user_id', userId)
      .single();

    // Get exam sessions
    const { data: examSessions, error: examError } = await supabase
      .from('exam_sessions')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    // Get recommendations
    const { data: recommendations, error: recError } = await supabase
      .from('recommendations')
      .select('*')
      .eq('user_id', userId)
      .single();

    res.json({
      user,
      profile: profile || null,
      examSessions: examSessions || [],
      recommendations: recommendations || null
    });

  } catch (error) {
    console.error('Get user details error:', error);
    res.status(500).json({ error: 'Failed to fetch user details' });
  }
});

// Update user role
router.put('/users/:userId/role', async (req, res) => {
  try {
    const { userId } = req.params;
    const { role } = req.body;

    if (!['student', 'admin'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role. Must be "student" or "admin"' });
    }

    const { data, error } = await supabase
      .from('users')
      .update({ 
        role,
        updated_at: new Date().toISOString()
      })
      .eq('id', userId)
      .select()
      .single();

    if (error) throw error;

    res.json({
      message: 'User role updated successfully',
      user: data
    });

  } catch (error) {
    console.error('Update user role error:', error);
    res.status(500).json({ error: 'Failed to update user role' });
  }
});

// Delete user (soft delete by deactivating)
router.delete('/users/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    // Don't allow deleting the current admin
    if (userId === req.user.id) {
      return res.status(400).json({ error: 'Cannot delete your own account' });
    }

    const { data, error } = await supabase
      .from('users')
      .update({ 
        active: false,
        updated_at: new Date().toISOString()
      })
      .eq('id', userId)
      .select()
      .single();

    if (error) throw error;

    res.json({
      message: 'User deactivated successfully',
      user: data
    });

  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ error: 'Failed to deactivate user' });
  }
});

// Get exam analytics
router.get('/analytics/exams', async (req, res) => {
  try {
    const { data: examSessions, error } = await supabase
      .from('exam_sessions')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;

    // Calculate analytics
    const totalExams = examSessions.length;
    const completedExams = examSessions.filter(e => e.completed).length;
    const averageScore = completedExams > 0 
      ? examSessions
          .filter(e => e.completed && e.score)
          .reduce((sum, e) => sum + e.score, 0) / completedExams
      : 0;

    // Score distribution
    const scoreRanges = {
      '0-20': 0,
      '21-40': 0,
      '41-60': 0,
      '61-80': 0,
      '81-100': 0
    };

    examSessions
      .filter(e => e.completed && e.score !== null)
      .forEach(exam => {
        const score = exam.score;
        if (score <= 20) scoreRanges['0-20']++;
        else if (score <= 40) scoreRanges['21-40']++;
        else if (score <= 60) scoreRanges['41-60']++;
        else if (score <= 80) scoreRanges['61-80']++;
        else scoreRanges['81-100']++;
      });

    // Daily exam activity (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const dailyActivity = {};
    examSessions
      .filter(e => new Date(e.created_at) > thirtyDaysAgo)
      .forEach(exam => {
        const date = new Date(exam.created_at).toISOString().split('T')[0];
        dailyActivity[date] = (dailyActivity[date] || 0) + 1;
      });

    res.json({
      overview: {
        totalExams,
        completedExams,
        completionRate: totalExams > 0 ? (completedExams / totalExams * 100).toFixed(1) : 0,
        averageScore: averageScore.toFixed(1)
      },
      scoreDistribution: scoreRanges,
      dailyActivity: Object.entries(dailyActivity)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, count]) => ({ date, count }))
    });

  } catch (error) {
    console.error('Exam analytics error:', error);
    res.status(500).json({ error: 'Failed to fetch exam analytics' });
  }
});

// Get learning analytics
router.get('/analytics/learning', async (req, res) => {
  try {
    const { data: profiles, error } = await supabase
      .from('ai_profiles')
      .select('*');

    if (error) throw error;

    // Experience level distribution
    const experienceLevels = {
      beginner: 0,
      intermediate: 0,
      advanced: 0
    };

    profiles.forEach(profile => {
      if (profile.experience && experienceLevels.hasOwnProperty(profile.experience)) {
        experienceLevels[profile.experience]++;
      }
    });

    // Popular goals
    const goalCounts = {};
    profiles.forEach(profile => {
      if (profile.goals) {
        profile.goals.forEach(goal => {
          goalCounts[goal] = (goalCounts[goal] || 0) + 1;
        });
      }
    });

    const popularGoals = Object.entries(goalCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 10)
      .map(([goal, count]) => ({ goal, count }));

    // Learning styles distribution
    const styleCounts = {};
    profiles.forEach(profile => {
      if (profile.learning_styles) {
        profile.learning_styles.forEach(style => {
          styleCounts[style] = (styleCounts[style] || 0) + 1;
        });
      }
    });

    const learningStyles = Object.entries(styleCounts)
      .sort(([,a], [,b]) => b - a)
      .map(([style, count]) => ({ style, count }));

    res.json({
      experienceLevels,
      popularGoals,
      learningStyles,
      totalProfiles: profiles.length
    });

  } catch (error) {
    console.error('Learning analytics error:', error);
    res.status(500).json({ error: 'Failed to fetch learning analytics' });
  }
});

module.exports = router;