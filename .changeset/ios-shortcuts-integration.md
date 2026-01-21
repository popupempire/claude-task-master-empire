---
"task-master-ai": minor
---

Add iOS Shortcuts integration with webhook API server

New `@tm/api` package providing REST API endpoints for iOS Shortcuts and third-party integrations:
- Create tasks via webhook (POST /webhooks/tasks/create)
- Update task status (POST /webhooks/tasks/:id/status)
- List tasks (GET /webhooks/tasks)
- JWT-based authentication via Supabase
- Rate limiting and security middleware
- Comprehensive iOS Shortcuts setup guide and templates

Users can now quickly capture tasks from their iPhone using iOS Shortcuts, Siri voice commands, or the Share Sheet.
