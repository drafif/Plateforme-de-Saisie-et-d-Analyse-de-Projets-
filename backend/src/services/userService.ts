import { prisma } from '../config/database';
import { CreateUserSchema, UpdateUserSchema } from '../schemas/userSchemas';
import { hashPassword } from '../utils/passwordUtils';

const publicSelect = {
  id: true,
  lastName: true,
  firstName: true,
  position: true,
  profile: true,
  email: true,
  active: true,
  createdAt: true,
  updatedAt: true,
} as const;

export class UserService {
  async listUsers() {
    return prisma.user.findMany({
      orderBy: [{ profile: 'asc' }, { lastName: 'asc' }],
      select: publicSelect,
    });
  }

  async createUser(data: unknown) {
    const validated = CreateUserSchema.parse(data);
    const passwordHash = await hashPassword(validated.password);

    return prisma.user.create({
      data: {
        lastName: validated.lastName,
        firstName: validated.firstName,
        position: validated.position,
        profile: validated.profile,
        email: validated.email.toLowerCase().trim(),
        passwordHash,
        active: validated.active,
      },
      select: publicSelect,
    });
  }

  async updateUser(userId: string, data: unknown, actorUserId: string) {
    const validated = UpdateUserSchema.parse(data);

    if (validated.active === false && userId === actorUserId) {
      throw new Error('Vous ne pouvez pas désactiver votre propre compte');
    }

    const updateData: Record<string, unknown> = { ...validated };
    delete updateData.password;

    if (validated.email !== undefined) {
      updateData.email = validated.email.toLowerCase().trim();
    }

    if (validated.password) {
      updateData.passwordHash = await hashPassword(validated.password);
    }

    return prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: publicSelect,
    });
  }

  async deleteUser(userId: string, actorUserId: string) {
    if (userId === actorUserId) {
      throw new Error('Vous ne pouvez pas supprimer votre propre compte');
    }

    const target = await prisma.user.findUnique({ where: { id: userId } });
    if (!target) {
      throw new Error('Utilisateur introuvable');
    }

    if (target.profile === 'admin') {
      const adminCount = await prisma.user.count({
        where: { profile: 'admin', active: true },
      });
      if (adminCount <= 1) {
        throw new Error('Impossible de supprimer le dernier administrateur actif');
      }
    }

    await prisma.user.delete({ where: { id: userId } });
  }
}
