package be.campusdetandem.preventieveiligheid.registratie;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DoucheRegistratieRepository extends JpaRepository<DoucheRegistratie, Long> {
    List<DoucheRegistratie> findAllByOrderByDatumDesc();
}
