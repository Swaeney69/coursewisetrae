# COURSEWISE

COURSEWISE is an AI-powered course recommendation system that helps students find the best courses based on their interests, skills, and career goals.

## Project Structure

The project is now a single Next.js application with built-in API routes. It uses Supabase for persistence and the OpenAI API for AI capabilities.

## Features

### Student Features
- Mock exam to determine academic path (Science/Art)
- AI-powered course recommendations (OpenAI or heuristic fallback)
- Dashboard endpoints to view and save recommended courses

### Admin Features
- Dashboard endpoints to view student data (latest exam, recommendations, feedback)
- Ability to manage student records

## Setup Instructions

### Prerequisites
- Node.js (v18 or higher)
- Git

### App Setup (Next.js)
```bash
cd frontend
npm install
npm run dev
```

### Database Setup
The project uses Supabase as the database. You'll need to:
1. Create a Supabase project
2. Run the SQL schema in `frontend/supabase_schema.sql` (via Supabase SQL editor)
3. Update the environment variables in `frontend/.env.local`

## Environment Variables

### Environment Variables (frontend/.env.local)
```
SUPABASE_URL=your-supabase-url
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-key
OPENAI_API_KEY=your-openai-api-key
OPENAI_MODEL=gpt-4o-mini
# Optional for client-side usage if needed
SUPABASE_ANON_KEY=your-supabase-anon-key
```

## API Endpoints

### Next.js API Routes
- `POST /api/chat` - AI chat for onboarding and recommendations
- `POST /api/exam/generate` - Generate mock exam questions
- `POST /api/exam/evaluate` - Evaluate mock exam answers
- `POST /api/exam/submit` - Persist exam result and feedback
- `POST /api/courses/save` - Save a course
- `GET /api/students/:id/saved` - Get saved courses for a student
- `GET /api/recommendations/:userId` - Get recommendations for a user
- `GET /api/admin/students` - List students with latest exam/recs/feedback
- `POST /api/admin/students/:id/delete` - Delete a student and related data

## Technologies Used
- **Frontend & API**: Next.js, React, Tailwind CSS, TypeScript
- **Database**: Supabase (PostgreSQL)
- **AI**: OpenAI API (with fallback heuristics)
