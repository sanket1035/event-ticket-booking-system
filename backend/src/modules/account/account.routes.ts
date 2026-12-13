import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { validateRequest } from '../../middleware/validate';
import { getAccount, withdrawFunds } from './account.controller';
import { withdrawSchema } from './account.validation';

const accountRouter = Router();

accountRouter.get('/me', authenticate, getAccount);
accountRouter.post('/withdraw', authenticate, validateRequest(withdrawSchema), withdrawFunds);

export { accountRouter };
