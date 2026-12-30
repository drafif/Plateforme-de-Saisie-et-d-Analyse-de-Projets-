-- Date à laquelle le demandeur a consulté la décision (NULL = décision non vue)
ALTER TABLE `project_approval_requests` ADD COLUMN `requester_seen_at` DATETIME(3) NULL;
