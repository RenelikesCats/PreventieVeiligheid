package be.campusdetandem.preventieveiligheid.registratie;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByNaamIgnoreCase(String naam);
}
