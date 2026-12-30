-- L'acronyme devient facultatif pour les projets bilatéraux
ALTER TABLE `projects` DROP CONSTRAINT `chk_bilateral_acronym`;
