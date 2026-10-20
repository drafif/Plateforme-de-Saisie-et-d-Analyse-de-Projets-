-- Idempotent: n'ajoute la colonne que si elle n'existe pas déjà
SET @col_exists := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'admin_settings'
    AND COLUMN_NAME = 'budget_currencies'
);
SET @sql := IF(
  @col_exists = 0,
  'ALTER TABLE `admin_settings` ADD COLUMN `budget_currencies` JSON NULL',
  'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
