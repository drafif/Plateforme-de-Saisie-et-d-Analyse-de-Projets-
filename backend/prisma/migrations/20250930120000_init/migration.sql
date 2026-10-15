-- CreateTable
CREATE TABLE `users` (
    `id` VARCHAR(191) NOT NULL,
    `last_name` VARCHAR(191) NOT NULL,
    `first_name` VARCHAR(191) NOT NULL,
    `position` VARCHAR(191) NOT NULL,
    `profile` ENUM('admin', 'user') NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `password_hash` VARCHAR(191) NOT NULL,
    `active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `users_email_key`(`email`),
    INDEX `users_email_idx`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `projects` (
    `id` VARCHAR(191) NOT NULL,
    `type` ENUM('bilateral', 'multilateral') NOT NULL,
    `name` VARCHAR(500) NOT NULL,
    `start_date` DATETIME(3) NOT NULL,
    `end_date` DATETIME(3) NOT NULL,
    `duration_string` VARCHAR(191) NOT NULL,
    `budget_tnd` DECIMAL(15, 2) NULL,
    `budget_devise` DECIMAL(15, 2) NULL,
    `budget_currency_symbol` VARCHAR(10) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `created_by` VARCHAR(191) NOT NULL,
    `acronym` VARCHAR(191) NULL,
    `description` TEXT NULL,
    `project_type_bilateral` VARCHAR(191) NULL,
    `continent` VARCHAR(191) NULL,
    `country` VARCHAR(191) NULL,
    `tunisian_partner` VARCHAR(191) NULL,
    `foreign_partner` VARCHAR(191) NULL,
    `domains_bilateral` JSON NULL,
    `acronym_multilateral` VARCHAR(191) NULL,
    `program_name` VARCHAR(191) NULL,
    `localization_type` ENUM('national', 'local') NULL,
    `governorate` VARCHAR(191) NULL,
    `delegation` VARCHAR(191) NULL,
    `municipality` VARCHAR(191) NULL,
    `implementation_partner` VARCHAR(191) NULL,
    `financial_partner` VARCHAR(191) NULL,
    `project_manager` VARCHAR(191) NULL,
    `contact_name` VARCHAR(191) NULL,
    `responsible_department` VARCHAR(191) NULL,
    `email_multilateral` VARCHAR(191) NULL,
    `project_type_multilateral` VARCHAR(191) NULL,
    `target_groups` JSON NULL,
    `summary` TEXT NULL,
    `objective` TEXT NULL,
    `results` JSON NULL,
    `completion_percentage` INTEGER NULL,

    INDEX `idx_projects_created_by`(`created_by`),
    INDEX `idx_projects_type_dates`(`type`, `start_date`, `end_date`),
    INDEX `idx_projects_name`(`name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `activities` (
    `id` VARCHAR(191) NOT NULL,
    `project_id` VARCHAR(191) NOT NULL,
    `activity_index` INTEGER NOT NULL,
    `label` VARCHAR(1000) NOT NULL,
    `status` ENUM('planifiee', 'realisee') NOT NULL,
    `beneficiaries` JSON NOT NULL,
    `result` TEXT NOT NULL,
    `start_date` DATETIME(3) NOT NULL,
    `end_date` DATETIME(3) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `idx_activities_project`(`project_id`),
    INDEX `idx_activities_status`(`status`),
    UNIQUE INDEX `unique_project_activity_index`(`project_id`, `activity_index`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `materials` (
    `id` VARCHAR(191) NOT NULL,
    `project_id` VARCHAR(191) NOT NULL,
    `reference` VARCHAR(100) NOT NULL,
    `label` VARCHAR(500) NOT NULL,
    `quantity` INTEGER NOT NULL,
    `price` DECIMAL(15, 2) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `idx_materials_project`(`project_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `admin_settings` (
    `id` VARCHAR(191) NOT NULL,
    `bilateral_types` JSON NOT NULL,
    `bilateral_domains` JSON NOT NULL,
    `multilateral_types` JSON NOT NULL,
    `multilateral_target_groups` JSON NOT NULL,
    `updated_at` DATETIME(3) NOT NULL,
    `updated_by` VARCHAR(191) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `audit_logs` (
    `id` VARCHAR(191) NOT NULL,
    `timestamp` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `user_id` VARCHAR(191) NOT NULL,
    `user_display_name` VARCHAR(191) NOT NULL,
    `action_type` ENUM('creation', 'modification', 'suppression', 'exportation') NOT NULL,
    `project_id` VARCHAR(191) NULL,
    `project_label` VARCHAR(191) NULL,
    `description` TEXT NOT NULL,

    INDEX `idx_audit_user`(`user_id`),
    INDEX `idx_audit_timestamp`(`timestamp`),
    INDEX `idx_audit_project`(`project_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `jwt_blacklist` (
    `token_id` VARCHAR(36) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `token_hash` VARCHAR(64) NOT NULL,
    `expires_at` DATETIME(3) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `idx_blacklist_token_hash`(`token_hash`),
    INDEX `idx_blacklist_expires`(`expires_at`),
    PRIMARY KEY (`token_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `projects` ADD CONSTRAINT `projects_created_by_fkey` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `activities` ADD CONSTRAINT `activities_project_id_fkey` FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `materials` ADD CONSTRAINT `materials_project_id_fkey` FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `audit_logs` ADD CONSTRAINT `audit_logs_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `jwt_blacklist` ADD CONSTRAINT `jwt_blacklist_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
