import { Router } from 'express';
import { validateRequest } from '../../middleware/validate';
import { login, register } from './auth.controller';
import { loginSchema, registerSchema } from './auth.validation';

const authRouter = Router();

authRouter.post('/register', validateRequest(registerSchema), register);
authRouter.post('/login', validateRequest(loginSchema), login);

export { authRouter };
