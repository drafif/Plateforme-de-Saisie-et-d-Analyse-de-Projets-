import bcrypt from 'bcrypt';
import { SECURITY } from '../../config/security';
import { hashPassword, verifyPassword } from '../../utils/passwordUtils';

const PASSWORD = 'MotDePasse!42';

let hash: string;

beforeAll(async () => {
  hash = await hashPassword(PASSWORD);
});

describe('hashPassword', () => {
  test('produit un hash bcrypt de 60 caractères', () => {
    expect(hash).toHaveLength(60);
    expect(hash.startsWith('$2')).toBe(true);
  });

  test('applique le coût configuré dans SECURITY.BCRYPT_ROUNDS', () => {
    expect(bcrypt.getRounds(hash)).toBe(SECURITY.BCRYPT_ROUNDS);
  });

  test('utilise un coût d’au moins 12 tours', () => {
    expect(SECURITY.BCRYPT_ROUNDS).toBeGreaterThanOrEqual(12);
  });

  test('ne contient jamais le mot de passe en clair', () => {
    expect(hash).not.toContain(PASSWORD);
  });

  test('produit un hash différent à chaque appel grâce au sel', async () => {
    const other = await hashPassword(PASSWORD);

    expect(other).not.toBe(hash);
  });
});

describe('verifyPassword', () => {
  test('accepte le mot de passe d’origine', async () => {
    await expect(verifyPassword(PASSWORD, hash)).resolves.toBe(true);
  });

  test('accepte un mot de passe identique haché séparément', async () => {
    const other = await hashPassword(PASSWORD);

    await expect(verifyPassword(PASSWORD, other)).resolves.toBe(true);
  });

  test.each(['MauvaisMotDePasse', 'motdepasse!42', 'MotDePasse!4', ''])(
    'refuse le mot de passe incorrect %j',
    async (candidate) => {
      await expect(verifyPassword(candidate, hash)).resolves.toBe(false);
    }
  );

  test('est sensible à la casse', async () => {
    await expect(verifyPassword(PASSWORD.toUpperCase(), hash)).resolves.toBe(
      false
    );
  });

  test('gère un mot de passe vide de bout en bout', async () => {
    const emptyHash = await hashPassword('');

    await expect(verifyPassword('', emptyHash)).resolves.toBe(true);
    await expect(verifyPassword('x', emptyHash)).resolves.toBe(false);
  });

  test('gère les caractères non ASCII', async () => {
    const unicodeHash = await hashPassword('MotDePasseÉlevé🔐');

    await expect(verifyPassword('MotDePasseÉlevé🔐', unicodeHash)).resolves.toBe(
      true
    );
  });

  test('refuse un hash qui n’est pas au format bcrypt', async () => {
    await expect(verifyPassword(PASSWORD, 'pas-un-hash')).resolves.toBe(false);
  });
});
