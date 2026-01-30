/**
 * Webhook routes for iOS Shortcuts and third-party integrations
 */

import { Router } from 'express';
import { z } from 'zod';
import { createClient } from '@supabase/supabase-js';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import { validateApiKey } from '../middleware/auth.js';

const router = Router();

/**
 * Request schema for task creation webhook
 */
const CreateTaskWebhookSchema = z.object({
	text: z.string().min(1, 'Task text is required'),
	briefId: z.string().uuid().optional(),
	priority: z.enum(['low', 'medium', 'high', 'critical']).optional(),
	status: z
		.enum([
			'pending',
			'in-progress',
			'done',
			'review',
			'deferred',
			'cancelled',
			'blocked'
		])
		.optional(),
	tags: z.array(z.string()).optional()
});

/**
 * POST /webhooks/tasks/create
 * Create a new task via webhook (for iOS Shortcuts)
 */
router.post(
	'/tasks/create',
	validateApiKey,
	async (req: AuthenticatedRequest, res) => {
		try {
			// Validate request body
			const validationResult = CreateTaskWebhookSchema.safeParse(req.body);

			if (!validationResult.success) {
				res.status(400).json({
					error: 'Validation error',
					message: 'Invalid request payload',
					details: validationResult.error.issues
				});
				return;
			}

			const { text, briefId, priority, status } = validationResult.data;
			// tags will be used in future for task tagging

			// Initialize Supabase client
			const supabaseUrl = process.env.TM_PUBLIC_SUPABASE_URL;
			const supabaseAnonKey = process.env.TM_PUBLIC_SUPABASE_ANON_KEY;

			if (!supabaseUrl || !supabaseAnonKey) {
				res.status(500).json({
					error: 'Server configuration error',
					message: 'Database not configured'
				});
				return;
			}

			const supabase = createClient(supabaseUrl, supabaseAnonKey);

			// Get or create default brief for the user
			let targetBriefId = briefId;

			if (!targetBriefId) {
				// Get user's default/active brief
				const { data: briefs, error: briefError } = await supabase
					.from('brief')
					.select('id')
					.eq('account_id', req.accountId)
					.eq('status', 'active')
					.order('created_at', { ascending: false })
					.limit(1);

				if (briefError) {
					res.status(500).json({
						error: 'Database error',
						message: 'Failed to fetch brief'
					});
					return;
				}

				if (briefs && briefs.length > 0) {
					targetBriefId = briefs[0].id;
				} else {
					// Create a default brief if none exists
					const { data: newBrief, error: createBriefError } = await supabase
						.from('brief')
						.insert({
							account_id: req.accountId,
							title: 'Inbox',
							status: 'active'
						})
						.select('id')
						.single();

					if (createBriefError || !newBrief) {
						res.status(500).json({
							error: 'Database error',
							message: 'Failed to create default brief'
						});
						return;
					}

					targetBriefId = newBrief.id;
				}
			}

			// Create the task
			const { data: task, error: taskError } = await supabase
				.from('tasks')
				.insert({
					brief_id: targetBriefId,
					title: text.slice(0, 200), // Limit title length
					description: text,
					status: status || 'pending',
					priority: priority || 'medium'
				})
				.select(
					'id, display_id, title, description, status, priority, created_at'
				)
				.single();

			if (taskError || !task) {
				console.error('Task creation error:', taskError);
				res.status(500).json({
					error: 'Database error',
					message: 'Failed to create task',
					details: taskError?.message
				});
				return;
			}

			// If tags are provided, we could add tag handling here
			// For now, we'll just return the created task

			res.status(201).json({
				success: true,
				message: 'Task created successfully',
				task: {
					id: task.id,
					displayId: task.display_id,
					title: task.title,
					description: task.description,
					status: task.status,
					priority: task.priority,
					createdAt: task.created_at
				}
			});
		} catch (error) {
			console.error('Webhook error:', error);
			res.status(500).json({
				error: 'Internal server error',
				message: 'An unexpected error occurred'
			});
		}
	}
);

/**
 * POST /webhooks/tasks/:id/status
 * Update task status via webhook
 */
router.post(
	'/tasks/:id/status',
	validateApiKey,
	async (req: AuthenticatedRequest, res) => {
		try {
			const { id } = req.params;
			const { status } = req.body;

			// Validate status
			const validStatuses = [
				'pending',
				'in-progress',
				'done',
				'review',
				'deferred',
				'cancelled',
				'blocked'
			];

			if (!status || !validStatuses.includes(status)) {
				res.status(400).json({
					error: 'Validation error',
					message: `Invalid status. Must be one of: ${validStatuses.join(', ')}`
				});
				return;
			}

			// Initialize Supabase client
			const supabaseUrl = process.env.TM_PUBLIC_SUPABASE_URL;
			const supabaseAnonKey = process.env.TM_PUBLIC_SUPABASE_ANON_KEY;

			if (!supabaseUrl || !supabaseAnonKey) {
				res.status(500).json({
					error: 'Server configuration error',
					message: 'Database not configured'
				});
				return;
			}

			const supabase = createClient(supabaseUrl, supabaseAnonKey);

			// Update the task status
			const { data: task, error: updateError } = await supabase
				.from('tasks')
				.update({ status, updated_at: new Date().toISOString() })
				.eq('id', id)
				.select('id, display_id, title, status')
				.single();

			if (updateError || !task) {
				res.status(404).json({
					error: 'Task not found',
					message: 'Task does not exist or you do not have permission to update it'
				});
				return;
			}

			res.json({
				success: true,
				message: 'Task status updated successfully',
				task: {
					id: task.id,
					displayId: task.display_id,
					title: task.title,
					status: task.status
				}
			});
		} catch (error) {
			console.error('Webhook error:', error);
			res.status(500).json({
				error: 'Internal server error',
				message: 'An unexpected error occurred'
			});
		}
	}
);

/**
 * GET /webhooks/tasks
 * List tasks via webhook
 */
router.get('/tasks', validateApiKey, async (req: AuthenticatedRequest, res) => {
	try {
		const { briefId, status, limit = '50' } = req.query;

		// Initialize Supabase client
		const supabaseUrl = process.env.TM_PUBLIC_SUPABASE_URL;
		const supabaseAnonKey = process.env.TM_PUBLIC_SUPABASE_ANON_KEY;

		if (!supabaseUrl || !supabaseAnonKey) {
			res.status(500).json({
				error: 'Server configuration error',
				message: 'Database not configured'
			});
			return;
		}

		const supabase = createClient(supabaseUrl, supabaseAnonKey);

		// Build query
		let query = supabase
			.from('tasks')
			.select(
				'id, display_id, title, description, status, priority, created_at, updated_at'
			);

		// Filter by brief if provided
		if (briefId) {
			query = query.eq('brief_id', briefId as string);
		} else {
			// Get all briefs for this account
			const { data: briefs } = await supabase
				.from('brief')
				.select('id')
				.eq('account_id', req.accountId);

			if (briefs && briefs.length > 0) {
				const briefIds = briefs.map((b) => b.id);
				query = query.in('brief_id', briefIds);
			}
		}

		// Filter by status if provided
		if (status) {
			query = query.eq('status', status as string);
		}

		// Apply limit
		const limitNum = Number.parseInt(limit as string, 10);
		query = query.limit(Number.isNaN(limitNum) ? 50 : limitNum);

		// Order by created date
		query = query.order('created_at', { ascending: false });

		const { data: tasks, error: queryError } = await query;

		if (queryError) {
			console.error('Query error:', queryError);
			res.status(500).json({
				error: 'Database error',
				message: 'Failed to fetch tasks'
			});
			return;
		}

		res.json({
			success: true,
			count: tasks?.length || 0,
			tasks:
				tasks?.map((task) => ({
					id: task.id,
					displayId: task.display_id,
					title: task.title,
					description: task.description,
					status: task.status,
					priority: task.priority,
					createdAt: task.created_at,
					updatedAt: task.updated_at
				})) || []
		});
	} catch (error) {
		console.error('Webhook error:', error);
		res.status(500).json({
			error: 'Internal server error',
			message: 'An unexpected error occurred'
		});
	}
});

export { router as webhookRouter };
