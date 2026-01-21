# Task Master API Server

REST API server providing webhook endpoints for iOS Shortcuts and third-party integrations with Task Master.

## Features

- 🚀 **iOS Shortcuts Integration** - Quick task capture from iPhone
- 🔐 **Secure Authentication** - JWT-based authentication via Supabase
- 📝 **Task Management** - Create, update, and list tasks via webhooks
- 🛡️ **Rate Limiting** - Built-in protection against abuse
- 🔒 **CORS & Security** - Helmet.js and CORS support

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

Create a `.env` file in the `apps/api` directory:

```env
# Server Configuration
PORT=3000
NODE_ENV=development
ALLOWED_ORIGINS=*

# Supabase Configuration (required)
TM_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
TM_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

### 3. Start the Server

```bash
# Development mode with auto-reload
npm run dev

# Production mode
npm run build
npm start
```

## API Endpoints

### Health Check

```http
GET /health
```

Returns server status and timestamp.

### Create Task (iOS Shortcuts)

```http
POST /webhooks/tasks/create
Authorization: Bearer <your-access-token>
Content-Type: application/json

{
  "text": "Fix broken checkout process",
  "priority": "high",
  "status": "pending",
  "briefId": "optional-brief-uuid"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Task created successfully",
  "task": {
    "id": "uuid",
    "displayId": "1.2",
    "title": "Fix broken checkout process",
    "description": "Fix broken checkout process",
    "status": "pending",
    "priority": "high",
    "createdAt": "2024-01-15T10:30:00Z"
  }
}
```

### Update Task Status

```http
POST /webhooks/tasks/:id/status
Authorization: Bearer <your-access-token>
Content-Type: application/json

{
  "status": "done"
}
```

### List Tasks

```http
GET /webhooks/tasks?status=pending&limit=20
Authorization: Bearer <your-access-token>
```

**Query Parameters:**
- `status` - Filter by task status (optional)
- `briefId` - Filter by brief ID (optional)
- `limit` - Maximum number of tasks to return (default: 50)

## iOS Shortcuts Setup

### Step 1: Get Your Access Token

1. Authenticate with Task Master CLI or web app
2. Get your access token from Supabase:
   - Web: Check browser DevTools → Application → Local Storage
   - CLI: Check `~/.taskmaster/auth.json`

### Step 2: Create iOS Shortcut

1. Open **Shortcuts** app on iPhone
2. Tap **+** (top right) → **New Shortcut**
3. **Add action: "Ask for Input"**
   - Set prompt to: `"What task do you want to add?"`
4. **Add action: "Get Contents of URL"**
   - URL: `https://your-api-domain.com/webhooks/tasks/create`
   - Method: **POST**
   - Headers:
     - `Authorization`: `Bearer YOUR_ACCESS_TOKEN`
     - `Content-Type`: `application/json`
   - Request Body: **JSON**
     ```json
     {
       "text": "Provided Input"
     }
     ```
5. **Add action: "Show Result"** (optional)
   - Show: `Contents of URL`

### Step 3: Test Your Shortcut

1. Run the shortcut
2. Type a task like "Review pull request #123"
3. Task will be created in your Task Master inbox!

## Authentication

The API uses Supabase JWT tokens for authentication. Include your access token in the `Authorization` header:

```
Authorization: Bearer YOUR_ACCESS_TOKEN
```

### Getting an Access Token

**Option 1: Via Supabase Auth**
```bash
# Authenticate and get token
curl -X POST https://your-project.supabase.co/auth/v1/token \
  -H "Content-Type: application/json" \
  -d '{
    "email": "your@email.com",
    "password": "your-password"
  }'
```

**Option 2: From Task Master CLI**
```bash
# Tokens are stored in ~/.taskmaster/auth.json
cat ~/.taskmaster/auth.json
```

## Deployment

### Deploy to Railway

1. Install Railway CLI: `npm install -g @railway/cli`
2. Login: `railway login`
3. Deploy:
   ```bash
   railway init
   railway add
   railway up
   ```
4. Set environment variables in Railway dashboard

### Deploy to Vercel

```bash
npm install -g vercel
vercel
```

### Deploy to Fly.io

```bash
fly launch
fly deploy
```

## Security Considerations

- **Never commit access tokens** - Use environment variables
- **Rate limiting** - 100 requests per 15 minutes per IP
- **HTTPS only** - Always use HTTPS in production
- **Token rotation** - Refresh tokens regularly
- **CORS** - Configure `ALLOWED_ORIGINS` for your domain

## Development

```bash
# Run in development mode
npm run dev

# Type checking
npm run typecheck

# Linting
npm run lint

# Run tests
npm run test
```

## Troubleshooting

### 401 Unauthorized
- Check that your access token is valid and not expired
- Ensure `Authorization: Bearer <token>` header is set correctly

### 500 Server Error
- Verify `TM_PUBLIC_SUPABASE_URL` and `TM_PUBLIC_SUPABASE_ANON_KEY` are set
- Check server logs for detailed error messages

### Task Not Created
- Ensure you have an active brief (or one will be created automatically)
- Verify your Supabase account has proper permissions

## Contributing

See the main [Task Master contributing guide](../../CONTRIBUTING.md).

## License

MIT with Commons Clause - See [LICENSE](../../LICENSE)
