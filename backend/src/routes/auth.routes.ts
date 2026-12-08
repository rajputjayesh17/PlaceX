import { Router } from 'express';
import * as authCtrl from '../controllers/auth.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { authRateLimiter } from '../middleware/rateLimit.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';
import {
  forgotPasswordSchema,
  loginSchema,
  refreshSessionSchema,
  registerSchema,
  updatePasswordSchema,
} from '../validators/auth.validators.js';

const router = Router();

router.post('/register', authRateLimiter, validateBody(registerSchema), authCtrl.register);
router.post('/login', authRateLimiter, validateBody(loginSchema), authCtrl.login);
router.post('/refresh', authRateLimiter, validateBody(refreshSessionSchema), authCtrl.refresh);
router.post('/forgot-password', authRateLimiter, validateBody(forgotPasswordSchema), authCtrl.forgotPassword);
router.post('/logout', requireAuth, authCtrl.logout);
router.post('/update-password', requireAuth, validateBody(updatePasswordSchema), authCtrl.updatePassword);
router.get('/session', requireAuth, authCtrl.getSession);

export default router;
