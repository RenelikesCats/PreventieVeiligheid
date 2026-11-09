package be.campusdetandem.preventieveiligheid.logs;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.EntityGraph;

import java.util.List;

public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {
    @EntityGraph(attributePaths = {"registratie", "aangepastDoor"})
    List<AuditLog> findAllByOrderByAangepastOpDescIdDesc();

    void deleteByRegistratieId(Long registratieId);
}
