import {
  displayCodePrefix,
  generateNextDisplayCode,
  parseDisplayCodeNumber,
} from '../../utils/projectDisplayCode';

describe('projectDisplayCode', () => {
  test('parseDisplayCodeNumber extrait le numéro', () => {
    expect(parseDisplayCodeNumber('BILL-12')).toBe(12);
    expect(parseDisplayCodeNumber('MULT-3')).toBe(3);
    expect(parseDisplayCodeNumber('invalid')).toBe(0);
  });

  test('displayCodePrefix selon le type', () => {
    expect(displayCodePrefix('bilateral')).toBe('BILL');
    expect(displayCodePrefix('multilateral')).toBe('MULT');
  });

  test('generateNextDisplayCode incrémente le max existant', async () => {
    const client = {
      project: {
        findMany: jest.fn().mockResolvedValue([
          { displayCode: 'BILL-2' },
          { displayCode: 'BILL-5' },
        ]),
      },
    };

    await expect(generateNextDisplayCode('bilateral', client)).resolves.toBe('BILL-6');
  });
});
