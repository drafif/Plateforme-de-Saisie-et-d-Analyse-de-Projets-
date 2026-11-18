import {
  CreateMaterialSchema,
  UpdateMaterialSchema,
} from '../../schemas/materialSchemas';

const validMaterial = {
  reference: 'MAT-001',
  label: 'Ordinateurs portables',
  quantity: 10,
  price: 2500,
  beneficiary: 'Direction des systèmes',
};

describe('CreateMaterialSchema', () => {
  test('accepte un matériel complet', () => {
    expect(CreateMaterialSchema.safeParse(validMaterial).success).toBe(true);
  });

  test('rejette une référence vide', () => {
    const result = CreateMaterialSchema.safeParse({
      ...validMaterial,
      reference: '',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe('Référence obligatoire');
    }
  });

  test('accepte une référence de 100 caractères', () => {
    expect(
      CreateMaterialSchema.safeParse({
        ...validMaterial,
        reference: 'a'.repeat(100),
      }).success
    ).toBe(true);
  });

  test('rejette une référence de 101 caractères', () => {
    expect(
      CreateMaterialSchema.safeParse({
        ...validMaterial,
        reference: 'a'.repeat(101),
      }).success
    ).toBe(false);
  });

  test('rejette un label vide', () => {
    expect(
      CreateMaterialSchema.safeParse({ ...validMaterial, label: '' }).success
    ).toBe(false);
  });

  test('rejette un label de 501 caractères', () => {
    expect(
      CreateMaterialSchema.safeParse({ ...validMaterial, label: 'a'.repeat(501) })
        .success
    ).toBe(false);
  });

  test('accepte une quantité de 1 (borne basse)', () => {
    expect(
      CreateMaterialSchema.safeParse({ ...validMaterial, quantity: 1 }).success
    ).toBe(true);
  });

  test.each([0, -5])('rejette une quantité de %i', (quantity) => {
    const result = CreateMaterialSchema.safeParse({ ...validMaterial, quantity });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe('Quantité doit être positive');
    }
  });

  test('rejette une quantité décimale', () => {
    expect(
      CreateMaterialSchema.safeParse({ ...validMaterial, quantity: 1.5 }).success
    ).toBe(false);
  });

  test('accepte un prix décimal', () => {
    expect(
      CreateMaterialSchema.safeParse({ ...validMaterial, price: 0.01 }).success
    ).toBe(true);
  });

  test.each([0, -1])('rejette un prix de %i', (price) => {
    const result = CreateMaterialSchema.safeParse({ ...validMaterial, price });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe('Prix doit être positif');
    }
  });

  test('rejette un prix transmis sous forme de chaîne', () => {
    expect(
      CreateMaterialSchema.safeParse({ ...validMaterial, price: '2500' }).success
    ).toBe(false);
  });

  test.each(["reference", "label", "quantity", "price", "beneficiary"])(
    "rejette l’absence du champ obligatoire %s",
    (field) => {
      const input: Record<string, unknown> = { ...validMaterial };
      delete input[field];

      expect(CreateMaterialSchema.safeParse(input).success).toBe(false);
    }
  );

  test("rejette un beneficiaire vide", () => {
    const result = CreateMaterialSchema.safeParse({ ...validMaterial, beneficiary: "" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toContain("obligatoire");
    }
  });

  test("accepte un beneficiaire valide", () => {
    expect(
      CreateMaterialSchema.safeParse({ ...validMaterial, beneficiary: "Equipe RH" }).success
    ).toBe(true);
  });
});

describe('UpdateMaterialSchema', () => {
  test('accepte un patch vide', () => {
    expect(UpdateMaterialSchema.parse({})).toEqual({});
  });

  test('accepte un patch ne contenant que la quantité', () => {
    expect(UpdateMaterialSchema.parse({ quantity: 12 })).toEqual({ quantity: 12 });
  });

  test('valide toujours le contenu des champs fournis', () => {
    expect(UpdateMaterialSchema.safeParse({ price: 0 }).success).toBe(false);
  });
});
