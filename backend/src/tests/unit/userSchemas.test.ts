import { CreateUserSchema, UpdateUserSchema } from '../../schemas/userSchemas';

const validUser = {
  lastName: 'Ben Ali',
  firstName: 'Ahmed',
  position: 'Directeur',
  profile: 'admin',
  email: 'ahmed@example.tn',
  password: 'motdepasse',
};

describe('CreateUserSchema', () => {
  test('accepte un utilisateur complet', () => {
    expect(CreateUserSchema.safeParse(validUser).success).toBe(true);
  });

  test('active le compte par défaut', () => {
    expect(CreateUserSchema.parse(validUser).active).toBe(true);
  });

  test('respecte active: false quand il est fourni explicitement', () => {
    expect(CreateUserSchema.parse({ ...validUser, active: false }).active).toBe(
      false
    );
  });

  test.each(['lastName', 'firstName', 'position'])(
    'rejette un champ %s vide',
    (field) => {
      const result = CreateUserSchema.safeParse({ ...validUser, [field]: '' });

      expect(result.success).toBe(false);
    }
  );

  test.each(['lastName', 'firstName', 'position', 'email', 'password', 'profile'])(
    'rejette l’absence du champ obligatoire %s',
    (field) => {
      const input: Record<string, unknown> = { ...validUser };
      delete input[field];

      expect(CreateUserSchema.safeParse(input).success).toBe(false);
    }
  );

  test.each(['pas-un-email', 'a@', '@example.tn', ''])(
    'rejette l’email invalide "%s"',
    (email) => {
      const result = CreateUserSchema.safeParse({ ...validUser, email });

      expect(result.success).toBe(false);
    }
  );

  test('accepte un mot de passe de 4 caractères (borne basse)', () => {
    expect(
      CreateUserSchema.safeParse({ ...validUser, password: 'abcd' }).success
    ).toBe(true);
  });

  test('rejette un mot de passe de 3 caractères', () => {
    const result = CreateUserSchema.safeParse({ ...validUser, password: 'abc' });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe('Mot de passe trop court');
    }
  });

  test.each(['superadmin', 'ADMIN', 'user ', ''])(
    'rejette le profil invalide "%s"',
    (profile) => {
      expect(CreateUserSchema.safeParse({ ...validUser, profile }).success).toBe(
        false
      );
    }
  );

  test('ignore les champs non déclarés au schéma', () => {
    const parsed = CreateUserSchema.parse({ ...validUser, isSuperUser: true });

    expect('isSuperUser' in parsed).toBe(false);
  });
});

describe('UpdateUserSchema', () => {
  test('accepte un patch vide', () => {
    expect(UpdateUserSchema.parse({})).toEqual({});
  });

  test('accepte un patch partiel', () => {
    expect(UpdateUserSchema.safeParse({ firstName: 'Mariem' }).success).toBe(true);
  });

  test('rejette une chaîne vide sur un champ fourni', () => {
    expect(UpdateUserSchema.safeParse({ lastName: '' }).success).toBe(false);
  });

  test('rejette un mot de passe trop court sur un patch', () => {
    expect(UpdateUserSchema.safeParse({ password: 'abc' }).success).toBe(false);
  });

  test('rejette un email invalide sur un patch', () => {
    expect(UpdateUserSchema.safeParse({ email: 'invalide' }).success).toBe(false);
  });

  test('accepte la désactivation d’un compte', () => {
    expect(UpdateUserSchema.parse({ active: false })).toEqual({ active: false });
  });

  test('rejette un booléen active transmis sous forme de chaîne', () => {
    expect(UpdateUserSchema.safeParse({ active: 'false' }).success).toBe(false);
  });
});
