-- Validation email
ALTER TABLE `users` ADD CONSTRAINT `chk_email_format`
  CHECK (`email` REGEXP '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$');

-- Format devise ISO 4217 (3 lettres majuscules)
ALTER TABLE `projects` ADD CONSTRAINT `chk_currency_format`
  CHECK (`budget_currency_symbol` IS NULL OR `budget_currency_symbol` REGEXP '^[A-Z]{3}$');

-- Budget TND obligatoire pour multilateral
ALTER TABLE `projects` ADD CONSTRAINT `chk_multilateral_budget`
  CHECK (`type` != 'multilateral' OR `budget_tnd` IS NOT NULL);

-- Résumé obligatoire pour multilateral
ALTER TABLE `projects` ADD CONSTRAINT `chk_multilateral_summary`
  CHECK (`type` != 'multilateral' OR (`summary` IS NOT NULL AND CHAR_LENGTH(`summary`) > 0));

-- Objectifs obligatoires pour multilateral
ALTER TABLE `projects` ADD CONSTRAINT `chk_multilateral_objective`
  CHECK (`type` != 'multilateral' OR (`objective` IS NOT NULL AND CHAR_LENGTH(`objective`) > 0));

-- Acronyme obligatoire pour bilateral
ALTER TABLE `projects` ADD CONSTRAINT `chk_bilateral_acronym`
  CHECK (`type` != 'bilateral' OR (`acronym` IS NOT NULL AND CHAR_LENGTH(`acronym`) > 0));

-- Pourcentage d'avancement 0–100
ALTER TABLE `projects` ADD CONSTRAINT `chk_completion_percentage`
  CHECK (`completion_percentage` IS NULL OR (`completion_percentage` >= 0 AND `completion_percentage` <= 100));
