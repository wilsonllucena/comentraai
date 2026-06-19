CREATE TABLE IF NOT EXISTS `users` (
  `id`            INT          NOT NULL AUTO_INCREMENT,
  `name`          VARCHAR(255) NOT NULL,
  `email`         VARCHAR(255) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `credits`       INT          NOT NULL DEFAULT 0,
  `created_at`    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `videos_analisados` (
  `id`             INT          NOT NULL AUTO_INCREMENT,
  `video_id`       VARCHAR(20)  NOT NULL,
  `video_url`      VARCHAR(500) NOT NULL,
  `video_title`    VARCHAR(500) NOT NULL,
  `language`       VARCHAR(50)  NOT NULL DEFAULT 'Portuguese (Brazil)',
  `report`         JSON         NOT NULL,
  `total_comments` INT          NOT NULL DEFAULT 0,
  `created_at`     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_video_language` (`video_id`, `language`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `credit_transactions` (
  `id`          INT                          NOT NULL AUTO_INCREMENT,
  `user_id`     INT                          NOT NULL,
  `package_id`  VARCHAR(50)                  NOT NULL,
  `credits`     INT                          NOT NULL,
  `amount_cents` INT                         NOT NULL,
  `status`      ENUM('pending','paid','expired') NOT NULL DEFAULT 'pending',
  `charge_id`   VARCHAR(255)                 NOT NULL,
  `pix_code`    TEXT                         NOT NULL,
  `expires_at`  TIMESTAMP                    NOT NULL,
  `paid_at`     TIMESTAMP                    NULL DEFAULT NULL,
  `created_at`  TIMESTAMP                    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_charge_id` (`charge_id`),
  KEY `idx_user_id` (`user_id`),
  CONSTRAINT `fk_ct_user_id` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
