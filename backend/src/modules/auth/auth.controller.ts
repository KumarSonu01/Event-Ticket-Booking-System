import type { Request, Response } from 'express';
import { asyncHandler } from '../../common/middleware/error-handler';
import { loginUser, registerUser } from './auth.service';

/** Handles `POST /api/auth/register`. */
export const registerController = asyncHandler(async (req: Request, res: Response) => {
  const result = await registerUser(req.body);
  res.status(201).json(result);
});

/** Handles `POST /api/auth/login`. */
export const loginController = asyncHandler(async (req: Request, res: Response) => {
  const result = await loginUser(req.body, { ip: req.ip ?? null });
  res.status(200).json(result);
});
