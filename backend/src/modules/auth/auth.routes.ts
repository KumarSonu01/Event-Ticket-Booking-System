import { Router } from 'express';
import { validate } from '../../common/middleware/validate';
import { emptyQuerySchema } from '../../common/validation.schemas';
import { loginController, registerController } from './auth.controller';
import { loginSchema, registerSchema } from './auth.schemas';

/** Public authentication routes. */
export const authRouter = Router();

authRouter.post(
  '/register',
  validate(emptyQuerySchema, 'query'),
  validate(registerSchema),
  registerController,
);
authRouter.post(
  '/login',
  validate(emptyQuerySchema, 'query'),
  validate(loginSchema),
  loginController,
);
