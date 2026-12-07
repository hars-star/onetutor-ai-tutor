import { Router, Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma';
import { signAuthToken } from '../utils/jwt';
import { authLimiter } from '../middleware/rateLimiter';
import { requireAuth } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { changePasswordSchema, loginSchema, registerSchema } from '../utils/validation';
import { AppError } from '../middleware/errorHandler';
import { generateAdaptiveStudyPlansForUser } from '../services/studyPlan.service';

const router = Router();

router.post(
  '/register',
  authLimiter,
  validateBody(registerSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const {
        email,
        password,
        fullName,
        grade,
        preferredLanguage,
        subjectPreferences,
        learningGoals,
      } = req.body;

      const existing = await prisma.user.findUnique({ where: { email } });
      if (existing) {
        throw new AppError(409, 'An account with this email already exists', 'EMAIL_IN_USE');
      }

      const passwordHash = await bcrypt.hash(password, 10);

      const user = await prisma.user.create({
        data: {
          email,
          passwordHash,
          fullName,
          role: 'STUDENT',
          profile: {
            create: {
              grade,
              preferredLanguage,
              subjectPreferences,
              learningGoals,
            },
          },
        },
        include: {
          profile: true,
        },
      });

      // Seed initial personalized study plan
      await generateAdaptiveStudyPlansForUser(user.id).catch(() => undefined);

      const token = signAuthToken({
        sub: user.id,
        email: user.email,
        role: user.role,
        tokenVersion: user.tokenVersion,
      });

      res.status(201).json({
        success: true,
        data: {
          token,
          user: {
            id: user.id,
            email: user.email,
            fullName: user.fullName,
            role: user.role,
            profile: user.profile,
          },
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/login',
  authLimiter,
  validateBody(loginSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, password } = req.body;

      const user = await prisma.user.findUnique({
        where: { email },
        include: { profile: true },
      });

      if (!user) {
        throw new AppError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
      }

      if (!user.isActive) {
        throw new AppError(403, 'Account is currently deactivated', 'ACCOUNT_DISABLED');
      }

      const isMatch = await bcrypt.compare(password, user.passwordHash);
      if (!isMatch) {
        throw new AppError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
      }

      await prisma.user.update({
        where: { id: user.id },
        data: { lastActiveAt: new Date() },
      });

      const token = signAuthToken({
        sub: user.id,
        email: user.email,
        role: user.role,
        tokenVersion: user.tokenVersion,
      });

      res.json({
        success: true,
        data: {
          token,
          user: {
            id: user.id,
            email: user.email,
            fullName: user.fullName,
            role: user.role,
            profile: user.profile,
          },
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/logout',
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await prisma.user.update({
        where: { id: req.user!.id },
        data: { tokenVersion: { increment: 1 } },
      });

      res.json({
        success: true,
        data: { message: 'Logged out successfully' },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  '/me',
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = await prisma.user.findUnique({
        where: { id: req.user!.id },
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
          isActive: true,
          lastActiveAt: true,
          createdAt: true,
          profile: true,
        },
      });

      res.json({
        success: true,
        data: { user },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/change-password',
  requireAuth,
  validateBody(changePasswordSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { currentPassword, newPassword } = req.body;
      const user = await prisma.user.findUnique({
        where: { id: req.user!.id },
      });

      if (!user) {
        throw new AppError(404, 'User not found', 'NOT_FOUND');
      }

      const valid = await bcrypt.compare(currentPassword, user.passwordHash);
      if (!valid) {
        throw new AppError(400, 'Current password is incorrect', 'INVALID_PASSWORD');
      }

      const passwordHash = await bcrypt.hash(newPassword, 10);
      const updated = await prisma.user.update({
        where: { id: user.id },
        data: {
          passwordHash,
          tokenVersion: { increment: 1 },
        },
      });

      const token = signAuthToken({
        sub: updated.id,
        email: updated.email,
        role: updated.role,
        tokenVersion: updated.tokenVersion,
      });

      res.json({
        success: true,
        data: { token, message: 'Password updated successfully' },
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
