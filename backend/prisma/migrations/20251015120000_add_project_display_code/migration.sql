-- AlterTable
ALTER TABLE `projects` ADD COLUMN `display_code` VARCHAR(20) NULL;

-- Backfill bilateral projects (oldest first)
UPDATE `projects` p
INNER JOIN (
  SELECT `id`, ROW_NUMBER() OVER (ORDER BY `created_at` ASC) AS rn
  FROM `projects`
  WHERE `type` = 'bilateral'
) ordered ON p.`id` = ordered.`id`
SET p.`display_code` = CONCAT('BILL-', ordered.rn);

-- Backfill multilateral projects (oldest first)
UPDATE `projects` p
INNER JOIN (
  SELECT `id`, ROW_NUMBER() OVER (ORDER BY `created_at` ASC) AS rn
  FROM `projects`
  WHERE `type` = 'multilateral'
) ordered ON p.`id` = ordered.`id`
SET p.`display_code` = CONCAT('MULT-', ordered.rn);

-- Enforce NOT NULL and uniqueness
ALTER TABLE `projects` MODIFY `display_code` VARCHAR(20) NOT NULL;
CREATE UNIQUE INDEX `projects_display_code_key` ON `projects`(`display_code`);
