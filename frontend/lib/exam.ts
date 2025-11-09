export type Difficulty = 'easy' | 'medium' | 'hard'

export type OptionTag = 'STEM' | 'Arts' | 'Mixed' | 'General'

export type Question = {
  id: string
  text: string
  options: string[]
  correctIndex: number
  explanation: string
  topic: string
  difficulty: Difficulty
  optionTags: OptionTag[]
}

const topics = [
  'Math', 'Science', 'Computer Science', 'History', 'Geography', 'English'
]

export type InterviewProfile = {
  interests: string[]
  hobbies?: string[]
  experience: 'beginner' | 'intermediate' | 'advanced'
  goals: string[]
  styles: string[]
}

export function deriveProfileFromText(text: string): InterviewProfile {
  const lower = (text || '').toLowerCase()
  const interests: string[] = []
  const hobbies: string[] = []
  if (lower.match(/math|algebra|calculus|statistics/)) interests.push('Math')
  if (lower.match(/science|biology|chemistry|physics|lab/)) interests.push('Science')
  if (lower.match(/code|program|computer|software|ai|robot/)) interests.push('Computer Science')
  if (lower.match(/history|ancient|medieval|modern|war/)) interests.push('History')
  if (lower.match(/geo|earth|map|countries|climate/)) interests.push('Geography')
  if (lower.match(/english|literature|writing|poetry|novel/)) interests.push('English')
  if (interests.length === 0) interests.push('English')

  // Detect hobbies and map to interests when relevant
  if (lower.match(/robotics|arduino|maker|electronics/)) hobbies.push('robotics')
  if (lower.match(/painting|drawing|sketch|illustration|art club/)) hobbies.push('painting')
  if (lower.match(/music|guitar|piano|violin|band/)) hobbies.push('music')
  if (lower.match(/sports|soccer|football|basketball|athletics|running/)) hobbies.push('sports')
  if (lower.match(/coding club|hackathon|programming contest/)) hobbies.push('coding')
  if (lower.match(/debate|model un|munc/)) hobbies.push('debate')

  let experience: InterviewProfile['experience'] = 'beginner'
  if (lower.match(/years|advanced|competition|olympiad|ap|ib/)) experience = 'advanced'
  else if (lower.match(/club|project|course|class|some/)) experience = 'intermediate'

  const goals: string[] = []
  if (lower.match(/college|university|scholarship/)) goals.push('College prep')
  if (lower.match(/career|job|internship/)) goals.push('Career exploration')
  if (lower.match(/skills|improve|practice/)) goals.push('Skill growth')
  if (goals.length === 0) goals.push('Skill growth')

  const styles: string[] = []
  if (lower.match(/hands-on|project|build|make/)) styles.push('Project-based')
  if (lower.match(/reading|theory|textbook/)) styles.push('Reading')
  if (lower.match(/video|visual|watch/)) styles.push('Visual')
  if (lower.match(/group|team|collaborate|club/)) styles.push('Collaborative')
  if (styles.length === 0) styles.push('Reading')

  return { interests, hobbies, experience, goals, styles }
}

function topicToTag(topic: string): OptionTag {
  if (topic === 'Math' || topic === 'Science' || topic === 'Computer Science') return 'STEM'
  if (topic === 'History' || topic === 'English') return 'Arts'
  if (topic === 'Geography') return 'General'
  return 'General'
}

function shuffleOptions(options: string[], correct: string) {
  const arr = options.slice()
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  const correctIndex = arr.findIndex((o) => o === correct)
  return { options: arr, correctIndex }
}

function randInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function makeQuestion(
  idx: number,
  difficulty: Difficulty,
  topic: string
): Question {
  const tag = topicToTag(topic)
  let text = ''
  let baseOptions: string[] = []
  let correct = ''

  // Template banks per topic/difficulty to increase variety
  if (topic === 'Math') {
    const templatesEasy = [
      () => {
        const a = randInt(3, 20), b = randInt(4, 20)
        const ans = a + b
        return {
          text: `What is ${a} + ${b}?`,
          options: [String(ans), String(ans - 1), String(ans + 1), String(ans + 2)],
          correct: String(ans)
        }
      },
      () => {
        const a = randInt(4, 12), b = randInt(2, 12)
        const ans = a * b
        return {
          text: `Compute ${a} × ${b}`,
          options: [String(ans), String(ans + 1), String(ans - 1), String(ans + 2)],
          correct: String(ans)
        }
      },
      () => {
        const a = randInt(20, 50), b = randInt(5, 19)
        const ans = a - b
        return {
          text: `What is ${a} − ${b}?`,
          options: [String(ans), String(ans + 1), String(ans - 1), String(ans + 2)],
          correct: String(ans)
        }
      }
    ]
    const templatesMedium = [
      () => {
        const m = randInt(2, 9), b = randInt(1, 15), c = randInt(15, 50)
        const x = (c - b) / m
        return {
          text: `Solve for x: ${m}x + ${b} = ${c}`,
          options: [`x = ${x}`, `x = ${x - 1}`, `x = ${x + 1}`, 'No solution'],
          correct: `x = ${x}`
        }
      },
      () => {
        const p = randInt(10, 40), rate = randInt(5, 25)
        const inc = Math.round((p * rate) / 100)
        return {
          text: `A price of $${p} increases by ${rate}%. What is the new price?`,
          options: [`$${p + inc}`, `$${p + inc - 1}`, `$${p + inc + 1}`, `$${p + inc + 2}`],
          correct: `$${p + inc}`
        }
      },
      () => {
        const a = randInt(1, 5), b = randInt(1, 5), c = randInt(1, 10)
        const x = (c - b) / a
        return {
          text: `Solve: ${a}x + ${b} = ${c}`,
          options: [`x = ${x}`, `x = ${x + 1}`, `x = ${x - 1}`, 'No solution'],
          correct: `x = ${x}`
        }
      }
    ]
    const templatesHard = [
      () => {
        const k = randInt(2, 7)
        return {
          text: `Differentiate with respect to x: x^${k}`,
          options: [`${k}x^${k - 1}`, `${k - 1}x^${k}`, `${k}x^${k}`, `x^${k - 1}`],
          correct: `${k}x^${k - 1}`
        }
      },
      () => {
        const a = randInt(2, 5), b = randInt(1, 6)
        return {
          text: `Differentiate: ${a}x^2 + ${b}x`,
          options: [`${2 * a}x + ${b}`, `${a}x^2 + ${b}`, `${2 * a}x^2 + ${b}`, `${b}`],
          correct: `${2 * a}x + ${b}`
        }
      },
      () => {
        const a1 = randInt(1, 4), b1 = randInt(1, 8)
        const a2 = randInt(1, 4), b2 = randInt(1, 8)
        // Solve a1 x + b1 = a2 x + b2
        const x = (b2 - b1) / (a1 - a2)
        return {
          text: `Solve for x: ${a1}x + ${b1} = ${a2}x + ${b2}`,
          options: [`x = ${x}`, `x = ${x + 1}`, `x = ${x - 1}`, 'No solution'],
          correct: `x = ${x}`
        }
      }
    ]
    const pick = (arr: any[]) => arr[randInt(0, arr.length - 1)]()
    const tpl = difficulty === 'easy' ? pick(templatesEasy) : difficulty === 'medium' ? pick(templatesMedium) : pick(templatesHard)
    text = tpl.text
    baseOptions = tpl.options
    correct = tpl.correct
  } else if (topic === 'Science') {
    const templatesEasy = [
      () => ({
        text: 'Which process do plants use to make food?',
        options: ['Photosynthesis', 'Evaporation', 'Condensation', 'Respiration'],
        correct: 'Photosynthesis'
      }),
      () => ({
        text: 'Water changes from liquid to gas by what process?',
        options: ['Evaporation', 'Condensation', 'Sublimation', 'Precipitation'],
        correct: 'Evaporation'
      }),
      () => ({
        text: 'Humans primarily breathe in which gas?',
        options: ['Oxygen', 'Carbon dioxide', 'Nitrogen', 'Helium'],
        correct: 'Oxygen'
      })
    ]
    const templatesMedium = [
      () => ({
        text: 'Which organelle generates ATP in most eukaryotic cells?',
        options: ['Mitochondria', 'Chloroplast', 'Nucleus', 'Ribosome'],
        correct: 'Mitochondria'
      }),
      () => ({
        text: 'Which macromolecule stores genetic information?',
        options: ['DNA', 'Protein', 'Lipids', 'Carbohydrates'],
        correct: 'DNA'
      }),
      () => ({
        text: 'What is the chemical symbol for sodium?',
        options: ['Na', 'S', 'So', 'N'],
        correct: 'Na'
      })
    ]
    const templatesHard = [
      () => ({
        text: 'Which subatomic particle is neutral and contributes to isotopes?',
        options: ['Neutron', 'Proton', 'Electron', 'Positron'],
        correct: 'Neutron'
      }),
      () => ({
        text: 'In genetics, what do we call different versions of a gene?',
        options: ['Alleles', 'Chromosomes', 'Codons', 'Genomes'],
        correct: 'Alleles'
      }),
      () => ({
        text: 'What principle describes dynamic balance in chemical reactions?',
        options: ['Le Châtelier’s', 'Bernoulli’s', 'Archimedes’', 'Newton’s Third'],
        correct: 'Le Châtelier’s'
      })
    ]
    const pick = (arr: any[]) => arr[randInt(0, arr.length - 1)]()
    const tpl = difficulty === 'easy' ? pick(templatesEasy) : difficulty === 'medium' ? pick(templatesMedium) : pick(templatesHard)
    text = tpl.text
    baseOptions = tpl.options
    correct = tpl.correct
  } else if (topic === 'Computer Science') {
    const templatesEasy = [
      () => ({
        text: 'Which data structure uses FIFO ordering?',
        options: ['Queue', 'Stack', 'Tree', 'Graph'],
        correct: 'Queue'
      }),
      () => ({
        text: 'Which data structure uses LIFO ordering?',
        options: ['Stack', 'Queue', 'Heap', 'Graph'],
        correct: 'Stack'
      }),
      () => ({
        text: 'Which is primarily used to map keys to values?',
        options: ['Hash table', 'Stack', 'Queue', 'Array'],
        correct: 'Hash table'
      })
    ]
    const templatesMedium = [
      () => ({
        text: 'What is the Big-O time complexity for binary search?',
        options: ['O(log n)', 'O(n)', 'O(n log n)', 'O(1)'],
        correct: 'O(log n)'
      }),
      () => ({
        text: 'Which sorting algorithm is typically stable?',
        options: ['Merge sort', 'Quick sort', 'Heap sort', 'Selection sort'],
        correct: 'Merge sort'
      }),
      () => ({
        text: 'BFS is best suited for finding shortest paths in what kind of graphs?',
        options: ['Unweighted', 'Weighted', 'Directed only', 'Acyclic only'],
        correct: 'Unweighted'
      })
    ]
    const templatesHard = [
      () => ({
        text: 'Which algorithm finds shortest paths in weighted graphs with non-negative edges?',
        options: ['Dijkstra’s', 'Bellman-Ford', 'Prim’s', 'Kruskal’s'],
        correct: 'Dijkstra’s'
      }),
      () => ({
        text: 'Which problem class is considered NP-complete?',
        options: ['Traveling Salesman', 'Binary search', 'Matrix multiplication', 'Sorting'],
        correct: 'Traveling Salesman'
      }),
      () => ({
        text: 'Which algorithm detects negative cycles while computing shortest paths?',
        options: ['Bellman-Ford', 'Dijkstra’s', 'Prim’s', 'Floyd–Warshall'],
        correct: 'Bellman-Ford'
      })
    ]
    const pick = (arr: any[]) => arr[randInt(0, arr.length - 1)]()
    const tpl = difficulty === 'easy' ? pick(templatesEasy) : difficulty === 'medium' ? pick(templatesMedium) : pick(templatesHard)
    text = tpl.text
    baseOptions = tpl.options
    correct = tpl.correct
  } else if (topic === 'History') {
    const templatesEasy = [
      () => ({
        text: 'Who was the first President of the United States?',
        options: ['George Washington', 'Abraham Lincoln', 'Thomas Jefferson', 'John Adams'],
        correct: 'George Washington'
      }),
      () => ({
        text: 'What city is the capital of France?',
        options: ['Paris', 'Rome', 'Berlin', 'Madrid'],
        correct: 'Paris'
      }),
      () => ({
        text: 'Which ancient civilization built the Pyramids of Giza?',
        options: ['Egyptians', 'Romans', 'Greeks', 'Mayans'],
        correct: 'Egyptians'
      })
    ]
    const templatesMedium = [
      () => ({
        text: 'In which year did World War II end?',
        options: ['1942', '1945', '1950', '1939'],
        correct: '1945'
      }),
      () => ({
        text: 'The Treaty of Versailles ended which major conflict?',
        options: ['World War I', 'World War II', 'Cold War', 'Crimean War'],
        correct: 'World War I'
      }),
      () => ({
        text: 'Which empire was ruled by Genghis Khan?',
        options: ['Mongol Empire', 'Ottoman Empire', 'Roman Empire', 'Persian Empire'],
        correct: 'Mongol Empire'
      })
    ]
    const templatesHard = [
      () => ({
        text: 'Mansa Musa ruled which West African empire renowned for Timbuktu?',
        options: ['Mali Empire', 'Roman Empire', 'Ottoman Empire', 'Songhai Empire'],
        correct: 'Mali Empire'
      }),
      () => ({
        text: 'Which event in 1066 significantly changed English history?',
        options: ['Norman Conquest', 'Magna Carta', 'Spanish Armada', 'Great Fire of London'],
        correct: 'Norman Conquest'
      }),
      () => ({
        text: 'Which dynasty built the Great Wall’s most famous sections?',
        options: ['Ming', 'Qin', 'Han', 'Tang'],
        correct: 'Ming'
      })
    ]
    const pick = (arr: any[]) => arr[randInt(0, arr.length - 1)]()
    const tpl = difficulty === 'easy' ? pick(templatesEasy) : difficulty === 'medium' ? pick(templatesMedium) : pick(templatesHard)
    text = tpl.text
    baseOptions = tpl.options
    correct = tpl.correct
  } else if (topic === 'Geography') {
    const templatesEasy = [
      () => ({
        text: 'Which is the largest ocean on Earth?',
        options: ['Pacific Ocean', 'Atlantic Ocean', 'Indian Ocean', 'Arctic Ocean'],
        correct: 'Pacific Ocean'
      }),
      () => ({
        text: 'What is the capital of Japan?',
        options: ['Tokyo', 'Seoul', 'Beijing', 'Bangkok'],
        correct: 'Tokyo'
      }),
      () => ({
        text: 'Which continent is Australia part of?',
        options: ['Australia', 'Asia', 'Europe', 'Africa'],
        correct: 'Australia'
      })
    ]
    const templatesMedium = [
      () => ({
        text: 'Which river runs through Egypt?',
        options: ['Nile', 'Amazon', 'Yangtze', 'Danube'],
        correct: 'Nile'
      }),
      () => ({
        text: 'Which desert covers much of northern Africa?',
        options: ['Sahara', 'Gobi', 'Kalahari', 'Thar'],
        correct: 'Sahara'
      }),
      () => ({
        text: 'Which country has the most time zones?',
        options: ['France', 'Russia', 'USA', 'China'],
        correct: 'France'
      })
    ]
    const templatesHard = [
      () => ({
        text: 'Which mountain range separates Europe and Asia?',
        options: ['Ural Mountains', 'Himalayas', 'Andes', 'Alps'],
        correct: 'Ural Mountains'
      }),
      () => ({
        text: 'The line at 0° longitude is called?',
        options: ['Prime Meridian', 'Equator', 'Tropic of Cancer', 'Arctic Circle'],
        correct: 'Prime Meridian'
      }),
      () => ({
        text: 'Which current influences Western Europe’s climate?',
        options: ['Gulf Stream', 'Kuroshio', 'California Current', 'Canary Current'],
        correct: 'Gulf Stream'
      })
    ]
    const pick = (arr: any[]) => arr[randInt(0, arr.length - 1)]()
    const tpl = difficulty === 'easy' ? pick(templatesEasy) : difficulty === 'medium' ? pick(templatesMedium) : pick(templatesHard)
    text = tpl.text
    baseOptions = tpl.options
    correct = tpl.correct
  } else {
    // English / Language Arts
    const templatesEasy = [
      () => ({
        text: 'Which is a synonym of "happy"?',
        options: ['Glad', 'Sad', 'Angry', 'Afraid'],
        correct: 'Glad'
      }),
      () => ({
        text: 'Choose the correct antonym of "cold".',
        options: ['Hot', 'Cool', 'Warmish', 'Chilly'],
        correct: 'Hot'
      }),
      () => ({
        text: 'Which punctuation ends a question?',
        options: ['Question mark', 'Period', 'Comma', 'Exclamation mark'],
        correct: 'Question mark'
      })
    ]
    const templatesMedium = [
      () => ({
        text: 'Which sentence uses correct subject-verb agreement?',
        options: ['He walk to school', 'He walks to school', 'They walks to school', 'We walks to school'],
        correct: 'He walks to school'
      }),
      () => ({
        text: 'Identify the dependent clause.',
        options: ['Because it was raining', 'It rained heavily', 'The rain stopped', 'We went inside'],
        correct: 'Because it was raining'
      }),
      () => ({
        text: 'Which sentence uses a semicolon correctly?',
        options: ['I went; to the store.', 'I went to the store; it was closed.', 'I; went to the store.', 'I went to; the store.'],
        correct: 'I went to the store; it was closed.'
      })
    ]
    const templatesHard = [
      () => ({
        text: 'Identify the rhetorical device: "The world is a stage."',
        options: ['Metaphor', 'Simile', 'Hyperbole', 'Alliteration'],
        correct: 'Metaphor'
      }),
      () => ({
        text: 'Which example best illustrates dramatic irony?',
        options: ['Audience knows the killer; detective does not', 'Two similar sounding words', 'Overstatement for effect', 'Repetition of consonants'],
        correct: 'Audience knows the killer; detective does not'
      }),
      () => ({
        text: 'Identify the device: "Peter Piper picked a peck of pickled peppers"',
        options: ['Alliteration', 'Metaphor', 'Oxymoron', 'Onomatopoeia'],
        correct: 'Alliteration'
      })
    ]
    const pick = (arr: any[]) => arr[randInt(0, arr.length - 1)]()
    const tpl = difficulty === 'easy' ? pick(templatesEasy) : difficulty === 'medium' ? pick(templatesMedium) : pick(templatesHard)
    text = tpl.text
    baseOptions = tpl.options
    correct = tpl.correct
  }

  const shuffled = shuffleOptions(baseOptions, correct)
  const explanation = `Correct: ${shuffled.options[shuffled.correctIndex]}. Tests ${topic} at ${difficulty} level.`

  return {
    id: `q${idx + 1}`,
    text,
    options: shuffled.options,
    correctIndex: shuffled.correctIndex,
    explanation,
    topic,
    difficulty,
    optionTags: [tag, tag, tag, tag],
  }
}

export function generateQuestionSet(opts?: { difficultyBias?: Difficulty | 'balanced', count?: number }): Question[] {
  const count = opts?.count ?? 50
  const bias = opts?.difficultyBias ?? 'balanced'
  const questions: Question[] = []
  // Build distribution with more medium/hard to reduce easiness
  let distribution: Difficulty[]
  if (bias === 'easy') {
    distribution = [
      ...Array(Math.floor(count * 0.6)).fill('easy'),
      ...Array(Math.floor(count * 0.3)).fill('medium'),
      ...Array(count - Math.floor(count * 0.9)).fill('hard'),
    ]
  } else if (bias === 'hard') {
    distribution = [
      ...Array(Math.floor(count * 0.15)).fill('easy'),
      ...Array(Math.floor(count * 0.45)).fill('medium'),
      ...Array(count - Math.floor(count * 0.6)).fill('hard'),
    ]
  } else {
    // balanced default: tilt slightly harder
    distribution = [
      ...Array(Math.floor(count * 0.15)).fill('easy'),
      ...Array(Math.floor(count * 0.5)).fill('medium'),
      ...Array(count - Math.floor(count * 0.65)).fill('hard'),
    ]
  }
  // Shuffle topics to avoid repetition patterns
  const shuffledTopics = topics.slice()
  for (let i = shuffledTopics.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[shuffledTopics[i], shuffledTopics[j]] = [shuffledTopics[j], shuffledTopics[i]]
  }
  const seenTexts = new Set<string>()
  for (let i = 0; i < count; i++) {
    const diff = distribution[i] ?? 'medium'
    const topic = shuffledTopics[i % shuffledTopics.length]
    // Ensure uniqueness by regenerating if duplicate text appears
    let q = makeQuestion(i, diff, topic)
    let tries = 0
    while (seenTexts.has(q.text) && tries < 5) {
      q = makeQuestion(i, diff, shuffledTopics[(i + tries) % shuffledTopics.length])
      tries++
    }
    seenTexts.add(q.text)
    questions.push(q)
  }
  return questions
}

export function generatePersonalizedQuestionSet(profile: InterviewProfile): Question[] {
  // Choose topics based on interests + mapped hobbies; default to mixed core subjects
  const hobbyToTopic: Record<string, string[]> = {
    robotics: ['Computer Science', 'Science'],
    coding: ['Computer Science', 'Math'],
    painting: ['History', 'English'],
    music: ['History', 'English'],
    sports: ['Science', 'Geography'],
    debate: ['History', 'English'],
  }
  const mappedFromHobbies = (profile.hobbies || [])
    .flatMap((h) => hobbyToTopic[h.toLowerCase()] || [])
  const basePrefs = [...(profile.interests || []), ...mappedFromHobbies]
  const preferredTopics = basePrefs.length > 0
    ? basePrefs.filter((t) => topics.includes(t))
    : ['Math', 'Science', 'Computer Science', 'History', 'Geography', 'English']

  // Difficulty distribution influenced by experience
  let distribution: Difficulty[]
  if (profile.experience === 'advanced') {
    distribution = [
      ...Array(5).fill('easy'),
      ...Array(25).fill('medium'),
      ...Array(20).fill('hard'),
    ]
  } else if (profile.experience === 'intermediate') {
    distribution = [
      ...Array(10).fill('easy'),
      ...Array(25).fill('medium'),
      ...Array(15).fill('hard'),
    ]
  } else {
    distribution = [
      ...Array(20).fill('easy'),
      ...Array(25).fill('medium'),
      ...Array(5).fill('hard'),
    ]
  }

  const qs: Question[] = []
  // Shuffle preferred topics to reduce repetition
  const shuffledPreferred = preferredTopics.slice()
  for (let i = shuffledPreferred.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[shuffledPreferred[i], shuffledPreferred[j]] = [shuffledPreferred[j], shuffledPreferred[i]]
  }
  const seenTexts = new Set<string>()
  for (let i = 0; i < 50; i++) {
    const diff = distribution[i] ?? 'medium'
    const topic = shuffledPreferred[i % shuffledPreferred.length]
    let q = makeQuestion(i, diff, topic)
    let tries = 0
    while (seenTexts.has(q.text) && tries < 5) {
      q = makeQuestion(i, diff, shuffledPreferred[(i + tries) % shuffledPreferred.length])
      tries++
    }
    seenTexts.add(q.text)
    qs.push(q)
  }
  return qs
}
