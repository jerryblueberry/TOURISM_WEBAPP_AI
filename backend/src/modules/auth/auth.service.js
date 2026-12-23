import bcrypt from 'bcryptjs';
import { prisma } from '../../lib/prisma.js';
import { signAdminToken } from '../../lib/jwt.js';
import { AppError } from '../../lib/errors.js';

export async function login({ email, password }) {
  const admin = await prisma.admin.findUnique({
    where: { email: email.toLowerCase() },
  });
  if (!admin || !admin.isActive) throw new AppError('Invalid credentials', 401);

  const ok = await bcrypt.compare(password, admin.passwordHash);
  if (!ok) throw new AppError('Invalid credentials', 401);

  await prisma.admin.update({
    where: { id: admin.id },
    data: { lastLogin: new Date() },
  });

  const token = await signAdminToken({ adminId: admin.id });
  return {
    token,
    admin: { id: admin.id, email: admin.email, name: admin.name, role: admin.role },
  };
}

export async function signup({ email, password, name }) {
  const count = await prisma.admin.count();
  if (count > 0) throw new AppError('Signup disabled; admin already exists', 403);

  const passwordHash = await bcrypt.hash(password, 12);
  const admin = await prisma.admin.create({
    data: {
      email: email.toLowerCase(),
      passwordHash,
      name,
      role: 'OWNER',
    },
  });

  const token = await signAdminToken({ adminId: admin.id });
  return {
    token,
    admin: { id: admin.id, email: admin.email, name: admin.name, role: admin.role },
  };
}

export async function me(adminId) {
  const admin = await prisma.admin.findFirst({
    where: { id: adminId, isActive: true },
    select: { id: true, email: true, name: true, role: true, lastLogin: true },
  });
  if (!admin) throw new AppError('Unauthorized', 401);
  return admin;
}
