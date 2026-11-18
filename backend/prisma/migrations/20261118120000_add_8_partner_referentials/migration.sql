-- Migration: add 8 partner referentials to admin_settings
ALTER TABLE `admin_settings`
  ADD COLUMN `tunisian_partners`       JSON NULL,
  ADD COLUMN `foreign_partners`        JSON NULL,
  ADD COLUMN `implementation_partners` JSON NULL,
  ADD COLUMN `financial_partners`      JSON NULL,
  ADD COLUMN `project_managers`        JSON NULL,
  ADD COLUMN `contact_names`           JSON NULL,
  ADD COLUMN `responsible_departments` JSON NULL,
  ADD COLUMN `multilateral_emails`     JSON NULL;
