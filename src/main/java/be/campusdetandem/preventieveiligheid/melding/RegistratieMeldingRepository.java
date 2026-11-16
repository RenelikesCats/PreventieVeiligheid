package be.campusdetandem.preventieveiligheid.melding;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.domain.Pageable;
import org.springframework.data.repository.query.Param;
import java.time.LocalDateTime;
import java.util.List;

public interface RegistratieMeldingRepository extends JpaRepository<RegistratieMelding, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select m from RegistratieMelding m where m.volgendePoging is null or m.volgendePoging <= :nu order by m.id")
    List<RegistratieMelding> vergrendelOnverzonden(@Param("nu") LocalDateTime nu, Pageable pageable);
}
