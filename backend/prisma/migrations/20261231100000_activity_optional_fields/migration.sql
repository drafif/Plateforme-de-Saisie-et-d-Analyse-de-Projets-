-- Seul le libellé d'une activité reste obligatoire ; l'état vaut « planifiee » par défaut
ALTER TABLE `activities`
  MODIFY `status` ENUM('planifiee', 'realisee') NOT NULL DEFAULT 'planifiee',
  MODIFY `result` TEXT NULL,
  MODIFY `start_date` DATETIME(3) NULL,
  MODIFY `end_date` DATETIME(3) NULL;
