import type { Request, Response } from 'express';
import { asyncHandler } from '../../common/middleware/error-handler';
import { changePassword, getProfile, updateAvatar, updateProfile } from './users.service';

/** Handles `GET /api/users/me`. */
export const getProfileController = asyncHandler(async (req: Request, res: Response) => {
  res.status(200).json(await getProfile(req.auth!.sub));
});

/** Handles `PATCH /api/users/me`. */
export const updateProfileController = asyncHandler(async (req: Request, res: Response) => {
  res.status(200).json(await updateProfile(req.auth!.sub, req.body));
});

/** Handles `POST /api/users/me/password`. */
export const changePasswordController = asyncHandler(async (req: Request, res: Response) => {
  await changePassword(req.auth!.sub, req.body);
  res.status(200).json({ message: 'Password updated.' });
});

/** Handles `PUT /api/users/me/avatar`. */
export const updateAvatarController = asyncHandler(async (req: Request, res: Response) => {
  res.status(200).json(await updateAvatar(req.auth!.sub, req.body));
});
