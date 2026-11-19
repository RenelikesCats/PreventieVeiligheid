package be.campusdetandem.preventieveiligheid.registratie;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.time.LocalDateTime;

@Repository
public interface DoucheRegistratieRepository extends JpaRepository<DoucheRegistratie, Long> {
    List<DoucheRegistratie> findAllByOrderByDatumDesc();
    List<DoucheRegistratie> findBySchoolOrderByDatumDesc(School school);
    boolean existsByDatumGreaterThanEqualAndDatumLessThan(LocalDateTime begin, LocalDateTime einde);
}
