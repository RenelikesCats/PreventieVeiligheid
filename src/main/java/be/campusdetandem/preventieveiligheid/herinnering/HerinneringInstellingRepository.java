package be.campusdetandem.preventieveiligheid.herinnering;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.Optional;

public interface HerinneringInstellingRepository extends JpaRepository<HerinneringInstelling, String> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select h from HerinneringInstelling h where h.onderdeel = :onderdeel")
    Optional<HerinneringInstelling> vergrendel(@Param("onderdeel") String onderdeel);
}
