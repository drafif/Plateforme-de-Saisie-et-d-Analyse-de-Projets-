-- Un projet localisé cible une ou plusieurs municipalités : [{governorate, delegation, municipality}]
ALTER TABLE `projects` ADD COLUMN `locations` JSON NULL;

-- Reprise de la localisation unique existante ; updated_at reste inchangé
UPDATE `projects`
SET `locations` = JSON_ARRAY(JSON_OBJECT(
      'governorate', `governorate`,
      'delegation', COALESCE(`delegation`, ''),
      'municipality', COALESCE(`municipality`, '')
    ))
WHERE `type` = 'multilateral'
  AND `localization_type` = 'local'
  AND `governorate` IS NOT NULL
  AND `governorate` <> '';
