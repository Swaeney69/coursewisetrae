# CourseWise Backend API

A Node.js/Express backend API for the CourseWise learning platform with AI-powered features.

## Features

- **Authentication & Authorization**: JWT-based auth with Supabase
- **AI Integration**: OpenAI-powered chat interviews and course recommendations
- **Admin Dashboard**: User management and analytics
- **Exam System**: Mock exams with scoring and progress tracking
- **Profile Management**: AI-driven learning profiles and preferences

## Project Structure

```
backend/
├── src/
│   ├── config/          # Configuration files
│   │   ├── supabase.js  # Supabase client setup
│   │   └── openai.js    # OpenAI client setup
│   ├── middleware/      # Express middleware
│   │   └── auth.js      # Authentication & authorization
│   ├── routes/          # API route handlers
│   │   ├── auth.js      # Authentication routes
│   │   ├── ai.js        # AI-powered features
│   │   ├── admin.js     # Admin management
│   │   └── users.js     # User profile & data
│   └── server.js        # Main server file
├── package.json
├── .env.example
└── README.md
```

## API Endpoints

### Authentication (`/api/auth`)
- `POST /register` - User registration
- `POST /login` - User login
- `POST /logout` - User logout
- `GET /profile` - Get current user profile
- `PUT /profile` - Update user profile

### AI Features (`/api/ai`)
- `POST /chat-interview` - Conversational AI interview
- `POST /recommendations` - Generate course recommendations
- `GET /recommendations` - Get saved recommendations
- `POST /feedback` - Generate AI feedback

### User Management (`/api/users`)
- `GET /profile` - Get AI learning profile
- `POST /profile` - Create/update AI profile
- `GET /exams` - Get user's exam sessions
- `POST /exams` - Create new exam session
- `PUT /exams/:id` - Update exam session
- `GET /exams/:id` - Get specific exam
- `GET /recommendations` - Get course recommendations
- `GET /feedback` - Get AI feedback history
- `GET /stats` - Get user statistics

### Admin (`/api/admin`)
- `GET /dashboard` - Dashboard statistics
- `GET /users` - List all users (paginated)
- `GET /users/:id` - Get user details
- `PUT /users/:id/role` - Update user role
- `DELETE /users/:id` - Deactivate user
- `GET /analytics/exams` - Exam analytics
- `GET /analytics/learning` - Learning analytics

## Setup

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Environment Configuration**
   ```bash
   cp .env.example .env
   ```
   
   Fill in your environment variables:
   - `SUPABASE_URL` - Your Supabase project URL
   - `SUPABASE_SERVICE_ROLE_KEY` - Supabase service role key
   - `SUPABASE_ANON_KEY` - Supabase anonymous key
   - `OPENAI_API_KEY` - OpenAI API key
   - `JWT_SECRET` - Secret for JWT signing
   - `PORT` - Server port (default: 5000)

3. **Start Development Server**
   ```bash
   npm run dev
   ```

4. **Start Production Server**
   ```bash
   npm start
   ```

## Database Schema

The backend expects the following Supabase tables:

### `users`
- `id` (uuid, primary key)
- `email` (text, unique)
- `full_name` (text)
- `role` (text) - 'student' or 'admin'
- `active` (boolean, default: true)
- `created_at` (timestamp)
- `updated_at` (timestamp)

### `ai_profiles`
- `user_id` (uuid, foreign key to users.id)
- `interests` (text[])
- `experience` (text) - 'beginner', 'intermediate', 'advanced'
- `goals` (text[])
- `learning_styles` (text[])
- `created_at` (timestamp)
- `updated_at` (timestamp)

### `exam_sessions`
- `id` (uuid, primary key)
- `user_id` (uuid, foreign key to users.id)
- `questions` (jsonb)
- `answers` (jsonb)
- `settings` (jsonb)
- `score` (numeric)
- `completed` (boolean, default: false)
- `started_at` (timestamp)
- `completed_at` (timestamp)
- `created_at` (timestamp)
- `updated_at` (timestamp)

### `recommendations`
- `user_id` (uuid, foreign key to users.id, unique)
- `recommendations` (jsonb)
- `generated_at` (timestamp)

### `ai_feedback`
- `id` (uuid, primary key)
- `user_id` (uuid, foreign key to users.id)
- `type` (text)
- `content` (text)
- `feedback` (text)
- `created_at` (timestamp)

## Security Features

- **Helmet.js**: Security headers
- **CORS**: Cross-origin resource sharing
- **Rate Limiting**: API rate limiting
- **JWT Authentication**: Secure token-based auth
- **Role-based Access**: Admin vs student permissions
- **Input Validation**: Request validation and sanitization

## Development

- **Hot Reload**: Uses nodemon for development
- **Error Handling**: Comprehensive error handling
- **Logging**: Request and error logging
- **Health Check**: `/health` endpoint for monitoring

## Testing

```bash
npm test
```

## Deployment

1. Set production environment variables
2. Set `NODE_ENV=production`
3. Use a process manager like PM2:
   ```bash
   pm2 start src/server.js --name coursewise-backend
   ```

## Contributing

1. Follow the existing code structure
2. Add proper error handling
3. Include input validation
4. Update documentation for new endpoints
5. Test thoroughly before submitting