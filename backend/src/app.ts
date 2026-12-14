import express, { type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env';
import { ApiError } from './common/errors';
import { errorHandler } from './common/middleware/error-handler';
import { validate } from './common/middleware/validate';
import { emptyQuerySchema } from './common/validation.schemas';
import { authRouter } from './modules/auth/auth.routes';
import { adminRouter } from './modules/admin/admin.routes';
import { customerBookingRouter } from './modules/customer/booking.routes';
import { catalogRouter } from './modules/catalog/catalog.routes';
import { usersRouter } from './modules/users/users.routes';

/** Builds the Express application without starting a server. */
export function createApp(): express.Express {
  const app = express();

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          baseUri: ["'self'"],
          objectSrc: ["'none'"],
          frameAncestors: ["'none'"],
          formAction: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:'],
          connectSrc: ["'self'", env.CLIENT_ORIGIN],
        },
      },
    }),
  );
  app.use(cors({ origin: env.CLIENT_ORIGIN, credentials: true }));
  app.use(express.json({ limit: '1mb' }));
  if (env.NODE_ENV !== 'test') {
    app.use(morgan('dev'));
  }

  app.get('/api/health', validate(emptyQuerySchema, 'query'), (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  app.use('/api/auth', authRouter);
  app.use('/api', adminRouter);
  app.use('/api', customerBookingRouter);
  app.use('/api', usersRouter);
  app.use('/api', catalogRouter);

  app.use((_req: Request, _res: Response, next: NextFunction) => {
    next(ApiError.notFound('Route not found.'));
  });

  app.use(errorHandler);
  return app;
}
