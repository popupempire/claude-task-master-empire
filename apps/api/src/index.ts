/**
 * Task Master REST API Server
 * Provides webhook endpoints for iOS Shortcuts and third-party integrations
 */

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import dotenv from 'dotenv';
import { webhookRouter } from './routes/webhooks.js';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Security middleware
app.use(helmet());
app.use(
	cors({
		origin: process.env.ALLOWED_ORIGINS?.split(',') || '*',
		credentials: true
	})
);

// Rate limiting
const limiter = rateLimit({
	windowMs: 15 * 60 * 1000, // 15 minutes
	max: 100, // Limit each IP to 100 requests per windowMs
	message: 'Too many requests from this IP, please try again later.',
	standardHeaders: true,
	legacyHeaders: false
});

app.use(limiter);

// Body parsing middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check endpoint
app.get('/health', (_req, res) => {
	res.json({
		status: 'ok',
		service: 'task-master-api',
		timestamp: new Date().toISOString()
	});
});

// API version info
app.get('/', (_req, res) => {
	res.json({
		service: 'Task Master API',
		version: '1.0.0',
		description: 'Webhook endpoints for iOS Shortcuts and third-party integrations',
		endpoints: {
			health: 'GET /health',
			webhooks: {
				createTask: 'POST /webhooks/tasks/create',
				updateTaskStatus: 'POST /webhooks/tasks/:id/status',
				listTasks: 'GET /webhooks/tasks'
			}
		},
		documentation: 'https://docs.task-master.dev/api/webhooks'
	});
});

// Mount webhook routes
app.use('/webhooks', webhookRouter);

// 404 handler
app.use((_req, res) => {
	res.status(404).json({
		error: 'Not found',
		message: 'The requested endpoint does not exist'
	});
});

// Error handler
app.use(
	(
		err: Error,
		_req: express.Request,
		res: express.Response,
		_next: express.NextFunction
	) => {
		console.error('Server error:', err);
		res.status(500).json({
			error: 'Internal server error',
			message: err.message || 'An unexpected error occurred'
		});
	}
);

// Start server
app.listen(PORT, () => {
	console.log(`
╔════════════════════════════════════════════╗
║   Task Master API Server                   ║
╠════════════════════════════════════════════╣
║   Status: Running                          ║
║   Port: ${PORT.toString().padEnd(35)}║
║   Environment: ${(process.env.NODE_ENV || 'development').padEnd(27)}║
╚════════════════════════════════════════════╝

Endpoints:
  - GET  /health
  - GET  /
  - POST /webhooks/tasks/create
  - POST /webhooks/tasks/:id/status
  - GET  /webhooks/tasks

Documentation: https://docs.task-master.dev/api/webhooks
	`);
});

export default app;
