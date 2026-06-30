import { Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { AppError } from '../utils/AppError';
import { verifyPassword } from '../utils/password';
import { signToken } from '../utils/jwt';
import { loginSchema } from '../validators';

/** POST /api/auth/login — exchange admin credentials for a JWT. */
export async function login(req: Request, res: Response) {
  const { email, password } = loginSchema.parse(req.body);

  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (!user) throw AppError.unauthorized('Invalid email or password');

  const ok = await verifyPassword(password, user.password);
  if (!ok) throw AppError.unauthorized('Invalid email or password');

  const token = signToken({ sub: user.id, email: user.email });
  res.json({
    token,
    user: { id: user.id, email: user.email, name: user.name },
  });
}

/** GET /api/auth/me — return the currently authenticated admin. */
export async function me(req: Request, res: Response) {
  const userId = req.user?.sub;
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, name: true, createdAt: true },
  });
  if (!user) throw AppError.unauthorized();
  res.json({ user });
}
