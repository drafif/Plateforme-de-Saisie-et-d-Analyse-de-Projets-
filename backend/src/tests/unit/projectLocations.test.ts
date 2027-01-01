import { assertLocalizationRules, formatLocations } from '../../utils/projectLocations';

const sfax = { governorate: 'Sfax', delegation: 'Thyna', municipality: 'Municipalité de Thyna' };

describe('assertLocalizationRules', () => {
  const national = { localizationType: 'national' as const, locations: [] };
  const local = { localizationType: 'local' as const, locations: [sfax] };

  test('refuse de passer en localisé sans municipalité', () => {
    expect(() => assertLocalizationRules(national, { localizationType: 'local' })).toThrow(
      'Au moins une municipalité'
    );
  });

  test('refuse de vider les municipalités d’un projet localisé', () => {
    expect(() => assertLocalizationRules(local, { locations: [] })).toThrow(
      'Au moins une municipalité'
    );
  });

  test('refuse une municipalité sur un projet national', () => {
    expect(() => assertLocalizationRules(national, { locations: [sfax] })).toThrow('national');
  });

  test('accepte une modification sans rapport, même sur un ancien projet incomplet', () => {
    const incomplete = { localizationType: 'local' as const, locations: null };
    expect(() => assertLocalizationRules(incomplete, {})).not.toThrow();
  });

  test('accepte de passer en national ou en localisé avec municipalité', () => {
    expect(() => assertLocalizationRules(local, { localizationType: 'national' })).not.toThrow();
    expect(() =>
      assertLocalizationRules(national, { localizationType: 'local', locations: [sfax] })
    ).not.toThrow();
  });
});

describe('formatLocations', () => {
  test('ignore l’ordre des clés renvoyé par MySQL', () => {
    const reordered = [{ municipality: sfax.municipality, governorate: 'Sfax', delegation: 'Thyna' }];
    expect(formatLocations(reordered)).toBe(formatLocations([sfax]));
  });

  test('affiche un tiret sans localisation', () => {
    expect(formatLocations(null)).toBe('—');
  });
});
