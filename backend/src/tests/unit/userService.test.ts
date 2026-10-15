import { UserService } from '../../services/userService';

const userDelegate = {
  findMany: jest.fn(),
  findUnique: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  count: jest.fn(),
  delete: jest.fn(),
};

const hashPassword = jest.fn();

jest.mock('../../config/database', () => ({
  prisma: {
    user: {
      findMany: (...a: unknown[]) => userDelegate.findMany(...a),
      findUnique: (...a: unknown[]) => userDelegate.findUnique(...a),
      create: (...a: unknown[]) => userDelegate.create(...a),
      update: (...a: unknown[]) => userDelegate.update(...a),
      count: (...a: unknown[]) => userDelegate.count(...a),
      delete: (...a: unknown[]) => userDelegate.delete(...a),
    },
  },
}));

jest.mock('../../utils/passwordUtils', () => ({
  hashPassword: (plain: string) => hashPassword(plain),
}));

const service = new UserService();

const validUser = {
  lastName: 'Ben Ali',
  firstName: 'Ahmed',
  position: 'Directeur',
  profile: 'admin' as const,
  email: 'Ahmed@Example.TN',
  password: 'motdepasse',
};

beforeEach(() => {
  hashPassword.mockResolvedValue('$2b$12$hash');
  userDelegate.create.mockResolvedValue({ id: 'user-1' });
  userDelegate.update.mockResolvedValue({ id: 'user-1' });
  userDelegate.delete.mockResolvedValue({ id: 'user-1' });
});

describe('UserService.listUsers', () => {
  test('trie les admins en premier puis par nom', async () => {
    userDelegate.findMany.mockResolvedValue([]);

    await service.listUsers();

    expect(userDelegate.findMany.mock.calls[0][0].orderBy).toEqual([
      { profile: 'asc' },
      { lastName: 'asc' },
    ]);
  });

  test('n’expose pas le hash du mot de passe dans la projection', async () => {
    userDelegate.findMany.mockResolvedValue([]);

    await service.listUsers();

    const select = userDelegate.findMany.mock.calls[0][0].select;
    expect(select.passwordHash).toBeUndefined();
    expect(select.email).toBe(true);
  });
});

describe('UserService.createUser', () => {
  test('normalise l’email en minuscules', async () => {
    await service.createUser(validUser);

    expect(userDelegate.create.mock.calls[0][0].data.email).toBe(
      'ahmed@example.tn'
    );
  });

  test('rejette un email entouré d’espaces : la validation précède la normalisation', async () => {
    await expect(
      service.createUser({ ...validUser, email: '  ahmed@example.tn  ' })
    ).rejects.toThrow();
    expect(userDelegate.create).not.toHaveBeenCalled();
  });

  test('hache le mot de passe et ne stocke jamais le mot de passe en clair', async () => {
    await service.createUser(validUser);

    const data = userDelegate.create.mock.calls[0][0].data;
    expect(hashPassword).toHaveBeenCalledWith('motdepasse');
    expect(data.passwordHash).toBe('$2b$12$hash');
    expect('password' in data).toBe(false);
  });

  test('crée le compte actif par défaut', async () => {
    await service.createUser(validUser);

    expect(userDelegate.create.mock.calls[0][0].data.active).toBe(true);
  });

  test('respecte active: false', async () => {
    await service.createUser({ ...validUser, active: false });

    expect(userDelegate.create.mock.calls[0][0].data.active).toBe(false);
  });

  test('rejette une entrée invalide sans toucher à la base', async () => {
    await expect(
      service.createUser({ ...validUser, email: 'pas-un-email' })
    ).rejects.toThrow();
    expect(userDelegate.create).not.toHaveBeenCalled();
    expect(hashPassword).not.toHaveBeenCalled();
  });

  test('ignore un champ profile injecté hors schéma', async () => {
    await service.createUser({ ...validUser, isSuperUser: true });

    expect('isSuperUser' in userDelegate.create.mock.calls[0][0].data).toBe(false);
  });
});

describe('UserService.updateUser', () => {
  test('applique un patch partiel', async () => {
    await service.updateUser('user-2', { firstName: 'Mariem' }, 'admin-1');

    expect(userDelegate.update).toHaveBeenCalledWith({
      where: { id: 'user-2' },
      data: { firstName: 'Mariem' },
      select: expect.any(Object),
    });
  });

  test('remplace password par passwordHash', async () => {
    await service.updateUser('user-2', { password: 'nouveaumdp' }, 'admin-1');

    const data = userDelegate.update.mock.calls[0][0].data;
    expect(data.passwordHash).toBe('$2b$12$hash');
    expect('password' in data).toBe(false);
  });

  test('ne hache rien quand aucun mot de passe n’est fourni', async () => {
    await service.updateUser('user-2', { firstName: 'Mariem' }, 'admin-1');

    expect(hashPassword).not.toHaveBeenCalled();
  });

  test('normalise l’email fourni en minuscules', async () => {
    await service.updateUser('user-2', { email: 'NEW@Example.TN' }, 'admin-1');

    expect(userDelegate.update.mock.calls[0][0].data.email).toBe('new@example.tn');
  });

  test('rejette un email entouré d’espaces sur un patch', async () => {
    await expect(
      service.updateUser('user-2', { email: ' new@example.tn ' }, 'admin-1')
    ).rejects.toThrow();
    expect(userDelegate.update).not.toHaveBeenCalled();
  });

  test('interdit à un utilisateur de désactiver son propre compte', async () => {
    await expect(
      service.updateUser('user-1', { active: false }, 'user-1')
    ).rejects.toThrow('Vous ne pouvez pas désactiver votre propre compte');
    expect(userDelegate.update).not.toHaveBeenCalled();
  });

  test('autorise la désactivation d’un autre compte', async () => {
    await service.updateUser('user-2', { active: false }, 'admin-1');

    expect(userDelegate.update.mock.calls[0][0].data.active).toBe(false);
  });

  test('autorise un utilisateur à réactiver son propre compte', async () => {
    await service.updateUser('user-1', { active: true }, 'user-1');

    expect(userDelegate.update).toHaveBeenCalled();
  });

  test('accepte un patch vide', async () => {
    await service.updateUser('user-2', {}, 'admin-1');

    expect(userDelegate.update.mock.calls[0][0].data).toEqual({});
  });

  test('rejette un patch invalide sans toucher à la base', async () => {
    await expect(
      service.updateUser('user-2', { password: 'abc' }, 'admin-1')
    ).rejects.toThrow();
    expect(userDelegate.update).not.toHaveBeenCalled();
  });
});

describe('UserService.deleteUser', () => {
  test('supprime un utilisateur standard', async () => {
    userDelegate.findUnique.mockResolvedValue({ id: 'user-2', profile: 'user' });

    await service.deleteUser('user-2', 'admin-1');

    expect(userDelegate.delete).toHaveBeenCalledWith({ where: { id: 'user-2' } });
    expect(userDelegate.count).not.toHaveBeenCalled();
  });

  test('interdit l’auto-suppression', async () => {
    await expect(service.deleteUser('user-1', 'user-1')).rejects.toThrow(
      'Vous ne pouvez pas supprimer votre propre compte'
    );
    expect(userDelegate.findUnique).not.toHaveBeenCalled();
  });

  test('signale un utilisateur introuvable', async () => {
    userDelegate.findUnique.mockResolvedValue(null);

    await expect(service.deleteUser('inconnu', 'admin-1')).rejects.toThrow(
      'Utilisateur introuvable'
    );
    expect(userDelegate.delete).not.toHaveBeenCalled();
  });

  test('protège le dernier administrateur actif', async () => {
    userDelegate.findUnique.mockResolvedValue({ id: 'admin-2', profile: 'admin' });
    userDelegate.count.mockResolvedValue(1);

    await expect(service.deleteUser('admin-2', 'admin-1')).rejects.toThrow(
      'Impossible de supprimer le dernier administrateur actif'
    );
    expect(userDelegate.delete).not.toHaveBeenCalled();
  });

  test('autorise la suppression d’un admin quand il en reste d’autres', async () => {
    userDelegate.findUnique.mockResolvedValue({ id: 'admin-2', profile: 'admin' });
    userDelegate.count.mockResolvedValue(2);

    await service.deleteUser('admin-2', 'admin-1');

    expect(userDelegate.delete).toHaveBeenCalledWith({ where: { id: 'admin-2' } });
  });

  test('ne compte que les administrateurs actifs', async () => {
    userDelegate.findUnique.mockResolvedValue({ id: 'admin-2', profile: 'admin' });
    userDelegate.count.mockResolvedValue(2);

    await service.deleteUser('admin-2', 'admin-1');

    expect(userDelegate.count).toHaveBeenCalledWith({
      where: { profile: 'admin', active: true },
    });
  });
});
