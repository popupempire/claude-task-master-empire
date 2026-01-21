/**
 * Authentication middleware for webhook endpoints
 * Supports both API keys and JWT tokens
 */

import type { Request, Response, NextFunction } from 'express';
import { createClient } from '@supabase/supabase-js';

/**
 * Extended Request interface with auth context
 */
export interface AuthenticatedRequest extends Request {
	userId?: string;
	accountId?: string;
}

/**
 * Validates API key from Authorization header
 * Format: Authorization: Bearer <api-key>
 */
export function validateApiKey(
	req: AuthenticatedRequest,
	res: Response,
	next: NextFunction
): void {
	const authHeader = req.headers.authorization;

	if (!authHeader) {
		res.status(401).json({
			error: 'Missing authorization header',
			message: 'Please provide an API key in the Authorization header'
		});
		return;
	}

	const [type, token] = authHeader.split(' ');

	if (type !== 'Bearer' || !token) {
		res.status(401).json({
			error: 'Invalid authorization format',
			message: 'Use format: Authorization: Bearer <api-key>'
		});
		return;
	}

	// For now, we'll use Supabase JWT tokens
	// In the future, we can add custom API key management
	validateSupabaseToken(token, req, res, next);
}

/**
 * Validates Supabase JWT token
 */
async function validateSupabaseToken(
	token: string,
	req: AuthenticatedRequest,
	res: Response,
	next: NextFunction
): Promise<void> {
	const supabaseUrl = process.env.TM_PUBLIC_SUPABASE_URL;
	const supabaseAnonKey = process.env.TM_PUBLIC_SUPABASE_ANON_KEY;

	if (!supabaseUrl || !supabaseAnonKey) {
		res.status(500).json({
			error: 'Server configuration error',
			message: 'Supabase credentials not configured'
		});
		return;
	}

	try {
		const supabase = createClient(supabaseUrl, supabaseAnonKey);

		// Validate the token by getting the user
		const {
			data: { user },
			error
		} = await supabase.auth.getUser(token);

		if (error || !user) {
			res.status(401).json({
				error: 'Invalid or expired token',
				message: 'Please authenticate and provide a valid access token'
			});
			return;
		}

		// Attach user context to request
		req.userId = user.id;

		// Get user's account ID from user_accounts table
		const { data: userAccount, error: accountError } = await supabase
			.from('user_accounts')
			.select('id')
			.eq('id', user.id)
			.single();

		if (accountError || !userAccount) {
			res.status(403).json({
				error: 'Account not found',
				message: 'User account not found in system'
			});
			return;
		}

		req.accountId = userAccount.id;

		next();
	} catch (error) {
		console.error('Token validation error:', error);
		res.status(500).json({
			error: 'Authentication error',
			message: 'Failed to validate token'
		});
	}
}
