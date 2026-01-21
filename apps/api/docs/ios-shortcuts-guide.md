# iOS Shortcuts Integration Guide

Complete guide to setting up Task Master with iOS Shortcuts for quick task capture on iPhone and iPad.

## Overview

iOS Shortcuts integration allows you to:
- Quickly capture tasks from anywhere on your iPhone
- Add tasks via Siri voice commands
- Create tasks from the Share Sheet
- Set up automation triggers
- Batch import tasks from other apps

## Prerequisites

1. Task Master account with Supabase authentication
2. Task Master API server running (or use hosted version)
3. iOS 14+ device with Shortcuts app
4. Your Supabase access token

## Setup Guide

### Part 1: Deploy the API Server

#### Option A: Use Hosted Version (Recommended)

If Task Master provides a hosted API, you can skip deployment:

```
API Endpoint: https://api.task-master.dev
```

#### Option B: Self-Host (Advanced)

Deploy your own API server:

1. **Deploy to Railway:**
   ```bash
   cd apps/api
   railway init
   railway up
   ```

2. **Deploy to Vercel:**
   ```bash
   vercel deploy
   ```

3. **Deploy to Fly.io:**
   ```bash
   fly launch
   fly deploy
   ```

Note your API URL (e.g., `https://your-app.railway.app`)

### Part 2: Get Your Access Token

You need a Supabase access token for authentication.

#### Method 1: From Task Master CLI

```bash
# Authenticate first
task-master login

# Get your token
cat ~/.taskmaster/auth.json
```

Look for the `access_token` field.

#### Method 2: From Browser (Web App)

1. Open Task Master web app
2. Open browser DevTools (F12)
3. Go to **Application** → **Local Storage**
4. Find `sb-<project-id>-auth-token`
5. Copy the `access_token` value

#### Method 3: Direct Supabase Auth

```bash
curl -X POST https://your-project.supabase.co/auth/v1/token \
  -H "Content-Type: application/json" \
  -d '{
    "email": "your@email.com",
    "password": "your-password",
    "gotrue_meta_security": {}
  }'
```

**⚠️ Important:** Store your token securely in the iOS Keychain via Shortcuts.

### Part 3: Create iOS Shortcuts

#### Shortcut 1: Quick Task Capture

The most basic shortcut for adding tasks.

**Setup Steps:**

1. Open **Shortcuts** app
2. Tap **+** to create new shortcut
3. Name it "Add Task"

**Actions to add:**

```
1. Ask for Input
   - Question: "What's on your mind?"
   - Input Type: Text
   - Default Answer: (leave blank)

2. Get Contents of URL
   - URL: https://your-api-url.com/webhooks/tasks/create
   - Method: POST
   - Headers:
     • Authorization: Bearer YOUR_ACCESS_TOKEN_HERE
     • Content-Type: application/json
   - Request Body: JSON
     {
       "text": "Provided Input"
     }

3. Get Dictionary from Input
   - (Automatically added when using JSON response)

4. Show Notification
   - Title: "Task Added!"
   - Body: "task → title" (use dictionary value)
```

**Usage:**
- Run shortcut from Shortcuts app
- Ask Siri: "Add Task"
- Use Siri: "Hey Siri, Add Task"

#### Shortcut 2: Quick Task with Priority

Add tasks with priority selection.

**Additional Actions:**

```
1. Ask for Input
   - Question: "What task do you want to add?"

2. Choose from Menu
   - Prompt: "Task priority?"
   - Options:
     - Low
     - Medium
     - High
     - Critical

3. Get Contents of URL
   - URL: https://your-api-url.com/webhooks/tasks/create
   - Method: POST
   - Headers:
     • Authorization: Bearer YOUR_ACCESS_TOKEN_HERE
     • Content-Type: application/json
   - Request Body: JSON
     {
       "text": "Ask for Input",
       "priority": "Choose from Menu" (lowercase)
     }

4. Show Notification
   - Title: "Task Added!"
   - Body: "Dictionary → title (priority)"
```

#### Shortcut 3: Capture from Share Sheet

Capture tasks from any app using the Share button.

**Setup:**

1. Create new shortcut "Save as Task"
2. Enable "Show in Share Sheet"
3. Configure to receive:
   - Text
   - URLs
   - Safari web pages

**Actions:**

```
1. Get Contents of URL
   - URL: https://your-api-url.com/webhooks/tasks/create
   - Method: POST
   - Headers:
     • Authorization: Bearer YOUR_ACCESS_TOKEN_HERE
     • Content-Type: application/json
   - Request Body: JSON
     {
       "text": "Shortcut Input"
     }

2. Show Notification
   - Title: "Saved to Task Master"
   - Body: "Dictionary → title"
```

**Usage:**
- Select text or URL in any app
- Tap Share → **Save as Task**

#### Shortcut 4: Voice Task Capture

Optimized for Siri voice commands.

**Setup:**

1. Create shortcut "Quick Task"
2. Add to Siri with phrase: "Add quick task"

**Actions:**

```
1. Dictate Text
   - Prompt: "What's the task?"

2. Get Contents of URL
   - URL: https://your-api-url.com/webhooks/tasks/create
   - Method: POST
   - Headers:
     • Authorization: Bearer YOUR_ACCESS_TOKEN_HERE
     • Content-Type: application/json
   - Request Body: JSON
     {
       "text": "Dictated Text"
     }

3. Show Notification (no alert)
   - Title: "✅ Task added"
   - Sound: None (for silent capture)
```

**Usage:**
- "Hey Siri, Add quick task"
- Speak your task
- Done! (silent notification)

#### Shortcut 5: List Pending Tasks

View your pending tasks on the go.

**Actions:**

```
1. Get Contents of URL
   - URL: https://your-api-url.com/webhooks/tasks?status=pending&limit=10
   - Method: GET
   - Headers:
     • Authorization: Bearer YOUR_ACCESS_TOKEN_HERE

2. Get Dictionary Value
   - Key: tasks
   - Get Value for: Dictionary

3. Repeat with Each (item in tasks)
   - Get Dictionary Value: title (from Repeat Item)
   - Add to Variable: taskList

4. Choose from List
   - Prompt: "Pending Tasks"
   - List: taskList

5. (Optional) Get task details or update status
```

#### Shortcut 6: Mark Task as Done

Complete tasks from your phone.

**Actions:**

```
1. Ask for Input
   - Question: "Task ID to complete?"
   - Input Type: Text

2. Get Contents of URL
   - URL: https://your-api-url.com/webhooks/tasks/[Provided Input]/status
   - Method: POST
   - Headers:
     • Authorization: Bearer YOUR_ACCESS_TOKEN_HERE
     • Content-Type: application/json
   - Request Body: JSON
     {
       "status": "done"
     }

3. Show Notification
   - Title: "✅ Task Completed!"
   - Body: "Dictionary → title"
```

## Advanced Shortcuts

### Automation: Daily Task Review

Set up automatic reminders to review tasks.

1. **Automation** → **Personal**
2. **Time of Day** → 9:00 AM
3. Run "List Pending Tasks" shortcut
4. Show notification with task count

### Automation: Location-Based Tasks

Create tasks when arriving at specific locations.

1. **Automation** → **Arrive**
2. Choose location (e.g., "Work")
3. Run "Add Task" with pre-filled text
4. Example: "Review morning emails"

### Integration: Email to Task

Forward emails to create tasks.

1. Set up email forwarding rule
2. Use **Mail** trigger in Shortcuts
3. Extract email body/subject
4. Create task with email content

## Security Best Practices

### 1. Store Token Securely

**DON'T:** Hardcode token in shortcut text
**DO:** Use iOS Keychain or environment variables

**Secure Storage Method:**

```
1. Create "Save Token" shortcut:
   - Ask for Input (secure text)
   - Save to Data Jar or Keychain

2. Create "Get Token" shortcut:
   - Retrieve from Data Jar/Keychain
   - Return for use in other shortcuts
```

### 2. Token Rotation

Supabase tokens expire. Set up auto-refresh:

1. Store refresh token securely
2. Check token expiry before each request
3. Auto-refresh if expired
4. Update stored token

### 3. HTTPS Only

Always use HTTPS endpoints:
- ✅ `https://api.task-master.dev`
- ❌ `http://api.task-master.dev`

### 4. Rate Limiting

API is rate-limited to 100 requests/15 minutes:
- Don't create automation loops
- Add delays between batch operations
- Handle 429 errors gracefully

## Troubleshooting

### Error: 401 Unauthorized

**Problem:** Invalid or expired access token

**Solutions:**
1. Refresh your access token
2. Re-authenticate with Task Master
3. Check token format: `Bearer YOUR_TOKEN`
4. Ensure no extra spaces in header

### Error: 500 Internal Server Error

**Problem:** Server configuration issue

**Solutions:**
1. Verify API server is running
2. Check server logs for details
3. Ensure Supabase credentials are set
4. Test with `/health` endpoint first

### Tasks Not Appearing

**Problem:** Task created but not visible

**Solutions:**
1. Check you're viewing the correct brief
2. Verify task was created (check response)
3. Refresh Task Master app/CLI
4. Check Supabase database directly

### Shortcut Runs Slowly

**Problem:** Shortcut takes too long

**Solutions:**
1. Remove unnecessary "Show Result" actions
2. Disable notifications for silent operation
3. Use background execution when possible
4. Check network connection

## Example Shortcuts Library

Download pre-made shortcuts:

1. **[Quick Capture](https://www.icloud.com/shortcuts/xxx)** - Basic task entry
2. **[Smart Task](https://www.icloud.com/shortcuts/xxx)** - With priority & tags
3. **[Task List](https://www.icloud.com/shortcuts/xxx)** - View pending tasks
4. **[Complete Task](https://www.icloud.com/shortcuts/xxx)** - Mark tasks done
5. **[Voice Task](https://www.icloud.com/shortcuts/xxx)** - Optimized for Siri

*(Note: Replace with actual iCloud links once shortcuts are published)*

## Next Steps

- **Customize shortcuts** with your preferred workflow
- **Share shortcuts** with your team
- **Automate task creation** from other apps
- **Integrate with calendar** for deadline reminders

## Support

- 📚 [Full API Documentation](../README.md)
- 💬 [Discord Community](https://discord.gg/taskmasterai)
- 🐛 [Report Issues](https://github.com/eyaltoledano/claude-task-master/issues)
- 📖 [Task Master Docs](https://docs.task-master.dev)

---

**Pro Tip:** Use Shortcuts' built-in sharing to export your configurations and share with your team!
