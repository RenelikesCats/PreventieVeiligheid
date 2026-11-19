-- WAARSCHUWING: dit script verwijdert alle bestaande registraties en auditlogs.
-- Voer dit alleen uit wanneer je de database volledig opnieuw wilt initialiseren.
--
-- Lokale startaccounts:
-- Medewerker: david / DavidDouches!26
-- Medewerker: rene / ReneDouches!26
-- Beheerder:  beheerder / Beheerder!26
-- Deze wachtwoorden zijn alleen bedoeld voor lokaal gebruik.

CREATE DATABASE IF NOT EXISTS veiligheidsplatform
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_0900_ai_ci;

USE veiligheidsplatform;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS audit_logs;
DROP TABLE IF EXISTS registratie_meldingen;
DROP TABLE IF EXISTS registratie_melding_instellingen;
DROP TABLE IF EXISTS herinnering_instellingen;
DROP TABLE IF EXISTS douche_registraties;
DROP TABLE IF EXISTS users;
SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE registratie_melding_instellingen (
    onderdeel VARCHAR(255) NOT NULL PRIMARY KEY,
    email VARCHAR(255)
) ENGINE = InnoDB;

CREATE TABLE registratie_meldingen (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    ontvanger VARCHAR(255) NOT NULL,
    onderwerp VARCHAR(255) NOT NULL,
    inhoud VARCHAR(4000) NOT NULL,
    volgende_poging DATETIME(6)
) ENGINE = InnoDB;

CREATE TABLE herinnering_instellingen (
    onderdeel VARCHAR(255) NOT NULL PRIMARY KEY,
    email VARCHAR(255),
    periode VARCHAR(255),
    startdag INT NOT NULL,
    interval_dagen INT NOT NULL,
    uur INT NOT NULL,
    minuut INT NOT NULL,
    laatst_verzonden DATETIME(6)
) ENGINE = InnoDB;

CREATE TABLE users (
    id BIGINT NOT NULL AUTO_INCREMENT,
    naam VARCHAR(255) NOT NULL,
    `role` VARCHAR(255) NOT NULL,
    password_hash VARCHAR(100) NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_users_naam (naam)
) ENGINE = InnoDB;

CREATE TABLE douche_registraties (
    id BIGINT NOT NULL AUTO_INCREMENT,
    datum DATETIME(6) NOT NULL,
    school VARCHAR(255),
    temperatuur_heen DECIMAL(5, 2) NOT NULL,
    temperatuur_terug DECIMAL(5, 2) NOT NULL,
    ingevuld_door BIGINT NOT NULL,
    PRIMARY KEY (id),
    KEY idx_douche_registraties_datum (datum),
    KEY idx_douche_registraties_school_datum (school, datum),
    KEY idx_douche_registraties_ingevuld_door (ingevuld_door),
    CONSTRAINT fk_douche_registraties_ingevuld_door
        FOREIGN KEY (ingevuld_door) REFERENCES users (id)
) ENGINE = InnoDB;

CREATE TABLE audit_logs (
    id BIGINT NOT NULL AUTO_INCREMENT,
    registratie_id BIGINT NOT NULL,
    aangepast_door BIGINT NOT NULL,
    aangepast_op DATETIME(6) NOT NULL,
    wijziging_details LONGTEXT NOT NULL,
    PRIMARY KEY (id),
    KEY idx_audit_logs_registratie_id (registratie_id),
    KEY idx_audit_logs_aangepast_door (aangepast_door),
    CONSTRAINT fk_audit_logs_registratie
        FOREIGN KEY (registratie_id) REFERENCES douche_registraties (id),
    CONSTRAINT fk_audit_logs_aangepast_door
        FOREIGN KEY (aangepast_door) REFERENCES users (id)
) ENGINE = InnoDB;

INSERT INTO users (id, naam, `role`, password_hash) VALUES
    (1, 'david', 'MEDEWERKER', '$2a$10$raxE/wefrKOFnk8eBhDNzuZ0PN5jtUgPy5lAGph9zWE1kxCLgggzK'),
    (2, 'rene', 'MEDEWERKER', '$2a$10$u8CINBs1KkAwD.b0GSCPE.2ZCSVyjziYeqiDKYSvC1b4ytHg3lcBu'),
    (3, 'beheerder', 'BEHEERDER', '$2a$10$1.UoZUizlwHfdfKm6Uhvje4zSIDI4PSvhT/ujlR.z77Qts8Mc2OXq');
