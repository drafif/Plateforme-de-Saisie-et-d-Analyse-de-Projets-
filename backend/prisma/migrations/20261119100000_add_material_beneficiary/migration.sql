ALTER TABLE `materials` ADD COLUMN `beneficiary` VARCHAR(255) NOT NULL DEFAULT 'Autre';
ALTER TABLE `materials` ADD INDEX `idx_materials_beneficiary` (`beneficiary`);
ALTER TABLE `admin_settings` ADD COLUMN `material_beneficiaries` JSON NULL;
