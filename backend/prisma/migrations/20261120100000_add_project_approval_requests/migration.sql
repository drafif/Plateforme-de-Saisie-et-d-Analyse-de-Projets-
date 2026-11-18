-- CreateTable
CREATE TABLE `project_approval_requests` (
    `id` VARCHAR(191) NOT NULL,
    `action_type` ENUM('CREATE', 'UPDATE', 'DELETE') NOT NULL,
    `status` ENUM('PENDING', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
    `project_id` VARCHAR(191) NULL,
    `project_display_code` VARCHAR(20) NULL,
    `project_name` VARCHAR(500) NOT NULL,
    `project_type` ENUM('bilateral', 'multilateral') NOT NULL,
    `requested_by` VARCHAR(191) NOT NULL,
    `reviewed_by` VARCHAR(191) NULL,
    `reviewed_at` DATETIME(3) NULL,
    `payload` JSON NOT NULL,
    `review_notes` JSON NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `idx_approval_status_created`(`status`, `created_at`),
    INDEX `idx_approval_requester_status`(`requested_by`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `project_approval_requests` ADD CONSTRAINT `project_approval_requests_project_id_fkey` FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `project_approval_requests` ADD CONSTRAINT `project_approval_requests_requested_by_fkey` FOREIGN KEY (`requested_by`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `project_approval_requests` ADD CONSTRAINT `project_approval_requests_reviewed_by_fkey` FOREIGN KEY (`reviewed_by`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
