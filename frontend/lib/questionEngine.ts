export type GradeLevel = 'elementary' | 'middle' | 'high' | 'college'
export type Subject = 'math' | 'science' | 'english' | 'history'
export type BloomLevel = 'remember' | 'understand' | 'apply' | 'analyze' | 'evaluate' | 'create'

export interface StudentProfile {
  subject: Subject
  gradeLevel: GradeLevel
}

export interface Question {
  id: string
  subject: Subject
  gradeLevel: GradeLevel
  topic: string
  bloomLevel: BloomLevel
  question: string
  correctAnswer: string
}

export interface EvaluationResult {
  correct: boolean
  hint?: string
}

export interface Recommendation {
  path: string
  description: string
  courses: Array<{
    title: string
    provider: string
    url: string
  }>
}

// Sample question bank with Bloom tags and topics
const questionBank: Question[] = [
  {
    id: 'math-elem-1',
    subject: 'math',
    gradeLevel: 'elementary',
    topic: 'addition',
    bloomLevel: 'remember',
    question: 'What is 5 + 7?',
    correctAnswer: '12'
  },
  {
    id: 'math-elem-2',
    subject: 'math',
    gradeLevel: 'elementary',
    topic: 'subtraction',
    bloomLevel: 'understand',
    question: 'If you have 10 apples and give 4 to a friend, how many do you have left?',
    correctAnswer: '6'
  },
  {
    id: 'math-elem-3',
    subject: 'math',
    gradeLevel: 'elementary',
    topic: 'multiplication',
    bloomLevel: 'apply',
    question: 'If there are 3 rows of chairs with 4 chairs in each row, how many chairs are there in total?',
    correctAnswer: '12'
  },
  {
    id: 'math-middle-1',
    subject: 'math',
    gradeLevel: 'middle',
    topic: 'fractions',
    bloomLevel: 'understand',
    question: 'What is 1/4 + 1/2?',
    correctAnswer: '3/4'
  },
  {
    id: 'math-middle-2',
    subject: 'math',
    gradeLevel: 'middle',
    topic: 'decimals',
    bloomLevel: 'apply',
    question: 'Convert 0.25 to a fraction in its simplest form.',
    correctAnswer: '1/4'
  },
  {
    id: 'math-middle-3',
    subject: 'math',
    gradeLevel: 'middle',
    topic: 'algebra',
    bloomLevel: 'analyze',
    question: 'Solve for x: 2x + 5 = 15',
    correctAnswer: 'x = 5'
  },
  {
    id: 'math-high-1',
    subject: 'math',
    gradeLevel: 'high',
    topic: 'quadratics',
    bloomLevel: 'apply',
    question: 'Solve the quadratic equation: x² - 5x + 6 = 0',
    correctAnswer: 'x = 2 or x = 3'
  },
  {
    id: 'math-high-2',
    subject: 'math',
    gradeLevel: 'high',
    topic: 'trigonometry',
    bloomLevel: 'analyze',
    question: 'If sin(θ) = 0.5, what is θ in degrees?',
    correctAnswer: '30°'
  },
  {
    id: 'math-high-3',
    subject: 'math',
    gradeLevel: 'high',
    topic: 'calculus',
    bloomLevel: 'evaluate',
    question: 'What is the derivative of f(x) = x²?',
    correctAnswer: 'f\'(x) = 2x'
  },
  {
    id: 'science-elem-1',
    subject: 'science',
    gradeLevel: 'elementary',
    topic: 'plants',
    bloomLevel: 'remember',
    question: 'What do plants need to grow?',
    correctAnswer: 'Water, sunlight, and soil'
  },
  {
    id: 'science-middle-1',
    subject: 'science',
    gradeLevel: 'middle',
    topic: 'cells',
    bloomLevel: 'understand',
    question: 'What is the function of mitochondria in a cell?',
    correctAnswer: 'Powerhouse of the cell; produces energy'
  },
  {
    id: 'science-high-1',
    subject: 'science',
    gradeLevel: 'high',
    topic: 'chemistry',
    bloomLevel: 'analyze',
    question: 'Balance this chemical equation: H₂ + O₂ → H₂O',
    correctAnswer: '2H₂ + O₂ → 2H₂O'
  }
];

// Coverage-aware question selection with Bloom level progression
export function getQuestions(profile: StudentProfile, count: number = 5): Question[] {
  // Filter questions by subject and grade level
  const eligibleQuestions = questionBank.filter(q => 
    q.subject === profile.subject && q.gradeLevel === profile.gradeLevel
  );
  
  if (eligibleQuestions.length === 0) {
    return [];
  }
  
  // If we don't have enough questions, return all available
  if (eligibleQuestions.length <= count) {
    return [...eligibleQuestions];
  }
  
  const selectedQuestions: Question[] = [];
  const selectedTopics = new Set<string>();
  const selectedBloomLevels = new Set<BloomLevel>();
  
  // First pass: Maximize topic coverage
  while (selectedQuestions.length < Math.ceil(count * 0.6) && selectedQuestions.length < eligibleQuestions.length) {
    // Find questions with topics we haven't covered yet
    const uncoveredTopicQuestions = eligibleQuestions.filter(q => 
      !selectedTopics.has(q.topic) && !selectedQuestions.includes(q)
    );
    
    if (uncoveredTopicQuestions.length > 0) {
      // Select a random question from uncovered topics
      const randomIndex = Math.floor(Math.random() * uncoveredTopicQuestions.length);
      const question = uncoveredTopicQuestions[randomIndex];
      selectedQuestions.push(question);
      selectedTopics.add(question.topic);
      selectedBloomLevels.add(question.bloomLevel);
    } else {
      // If all topics are covered, break out
      break;
    }
  }
  
  // Second pass: Ensure Bloom level diversity
  const bloomLevelOrder: BloomLevel[] = ['remember', 'understand', 'apply', 'analyze', 'evaluate', 'create'];
  
  while (selectedQuestions.length < count) {
    // Find the lowest Bloom level we haven't covered yet
    const missingBloomLevels = bloomLevelOrder.filter(level => !selectedBloomLevels.has(level));
    
    if (missingBloomLevels.length > 0) {
      const targetBloomLevel = missingBloomLevels[0];
      const bloomLevelQuestions = eligibleQuestions.filter(q => 
        q.bloomLevel === targetBloomLevel && !selectedQuestions.includes(q)
      );
      
      if (bloomLevelQuestions.length > 0) {
        const randomIndex = Math.floor(Math.random() * bloomLevelQuestions.length);
        const question = bloomLevelQuestions[randomIndex];
        selectedQuestions.push(question);
        selectedBloomLevels.add(question.bloomLevel);
      } else {
        // If no questions for this Bloom level, move to next level
        selectedBloomLevels.add(targetBloomLevel);
      }
    } else {
      // If all Bloom levels are covered, fill remaining slots with random questions
      const remainingQuestions = eligibleQuestions.filter(q => !selectedQuestions.includes(q));
      
      if (remainingQuestions.length === 0) break;
      
      const randomIndex = Math.floor(Math.random() * remainingQuestions.length);
      selectedQuestions.push(remainingQuestions[randomIndex]);
    }
  }
  
  return selectedQuestions;
}

// Evaluate answer with hint generation
export function evaluateAnswer(question: Question, answer: string): EvaluationResult {
  const normalizedUserAnswer = answer.trim().toLowerCase();
  const normalizedCorrectAnswer = question.correctAnswer.trim().toLowerCase();
  
  const isCorrect = normalizedUserAnswer === normalizedCorrectAnswer;
  
  if (isCorrect) {
    return { correct: true };
  }
  
  // Generate hint based on question type and Bloom level
  let hint = '';
  
  switch (question.bloomLevel) {
    case 'remember':
      hint = `This is a recall question. Try to remember the basic fact about ${question.topic}.`;
      break;
    case 'understand':
      hint = `Think about the concept of ${question.topic} and what it means.`;
      break;
    case 'apply':
      hint = `Try applying the formula or rule related to ${question.topic}.`;
      break;
    case 'analyze':
      hint = `Break down the problem into smaller parts and analyze each component of ${question.topic}.`;
      break;
    case 'evaluate':
      hint = `Consider different approaches to this ${question.topic} problem and evaluate which is most appropriate.`;
      break;
    case 'create':
      hint = `You need to synthesize information about ${question.topic} to create a solution.`;
      break;
  }
  
  return { correct: false, hint };
}

// Compute score based on correct answers
export function computeScore(questions: Question[], answers: Array<{ questionId: string, correct: boolean }>): number {
  if (questions.length === 0) return 0;
  
  const correctCount = answers.filter(a => a.correct).length;
  return (correctCount / questions.length) * 100;
}

// Generate recommendations based on score
export function getRecommendations(profile: StudentProfile, score: number): Recommendation {
  // Determine path based on score
  let path: string;
  let description: string;
  
  if (score < 40) {
    path = 'Foundational';
    description = 'Focus on building core knowledge and skills in this subject.';
  } else if (score < 75) {
    path = 'Intermediate';
    description = 'You have a good foundation. Continue developing your understanding and application skills.';
  } else {
    path = 'Advanced';
    description = 'You demonstrate strong knowledge. Challenge yourself with more complex concepts.';
  }
  
  // Generate course recommendations based on subject, grade level, and path
  const courses = getCourseRecommendations(profile, path);
  
  return {
    path,
    description,
    courses
  };
}

// Helper function to get course recommendations
function getCourseRecommendations(profile: StudentProfile, path: string) {
  // Sample course recommendations
  const coursesBySubjectAndLevel: Record<Subject, Record<string, Array<{title: string, provider: string, url: string}>>> = {
    math: {
      'Foundational': [
        { title: 'Math Fundamentals', provider: 'Khan Academy', url: 'https://www.khanacademy.org/math' },
        { title: 'Basic Mathematics', provider: 'Coursera', url: 'https://www.coursera.org/courses?query=basic%20mathematics' }
      ],
      'Intermediate': [
        { title: 'Intermediate Algebra', provider: 'edX', url: 'https://www.edx.org/learn/algebra' },
        { title: 'Pre-Calculus', provider: 'Khan Academy', url: 'https://www.khanacademy.org/math/precalculus' }
      ],
      'Advanced': [
        { title: 'Calculus', provider: 'MIT OpenCourseWare', url: 'https://ocw.mit.edu/courses/mathematics/calculus/' },
        { title: 'Linear Algebra', provider: 'Brilliant', url: 'https://brilliant.org/courses/linear-algebra/' }
      ]
    },
    science: {
      'Foundational': [
        { title: 'Introduction to Science', provider: 'Khan Academy', url: 'https://www.khanacademy.org/science' },
        { title: 'Basic Science Concepts', provider: 'Coursera', url: 'https://www.coursera.org/courses?query=basic%20science' }
      ],
      'Intermediate': [
        { title: 'Biology Fundamentals', provider: 'edX', url: 'https://www.edx.org/learn/biology' },
        { title: 'Chemistry Basics', provider: 'Khan Academy', url: 'https://www.khanacademy.org/science/chemistry' }
      ],
      'Advanced': [
        { title: 'Physics for Scientists', provider: 'MIT OpenCourseWare', url: 'https://ocw.mit.edu/courses/physics/' },
        { title: 'Advanced Biology', provider: 'Brilliant', url: 'https://brilliant.org/courses/biology/' }
      ]
    },
    english: {
      'Foundational': [
        { title: 'Grammar Basics', provider: 'Khan Academy', url: 'https://www.khanacademy.org/humanities/grammar' },
        { title: 'Reading Comprehension', provider: 'Coursera', url: 'https://www.coursera.org/courses?query=reading%20comprehension' }
      ],
      'Intermediate': [
        { title: 'Essay Writing', provider: 'edX', url: 'https://www.edx.org/learn/essay-writing' },
        { title: 'Literature Analysis', provider: 'Khan Academy', url: 'https://www.khanacademy.org/humanities/ela' }
      ],
      'Advanced': [
        { title: 'Creative Writing', provider: 'MasterClass', url: 'https://www.masterclass.com/categories/writing' },
        { title: 'Advanced Composition', provider: 'Coursera', url: 'https://www.coursera.org/courses?query=advanced%20writing' }
      ]
    },
    history: {
      'Foundational': [
        { title: 'World History Basics', provider: 'Khan Academy', url: 'https://www.khanacademy.org/humanities/world-history' },
        { title: 'Introduction to US History', provider: 'Coursera', url: 'https://www.coursera.org/courses?query=us%20history' }
      ],
      'Intermediate': [
        { title: 'European History', provider: 'edX', url: 'https://www.edx.org/learn/european-history' },
        { title: 'Ancient Civilizations', provider: 'Khan Academy', url: 'https://www.khanacademy.org/humanities/world-history/ancient-medieval' }
      ],
      'Advanced': [
        { title: 'Historical Analysis Methods', provider: 'Coursera', url: 'https://www.coursera.org/courses?query=historical%20analysis' },
        { title: 'Specialized History Topics', provider: 'Yale Open Courses', url: 'https://oyc.yale.edu/history' }
      ]
    }
  };
  
  return coursesBySubjectAndLevel[profile.subject][path] || [];
}