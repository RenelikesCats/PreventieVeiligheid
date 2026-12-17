package be.campusdetandem.preventieveiligheid.auth;

import be.campusdetandem.preventieveiligheid.user.Role;
import be.campusdetandem.preventieveiligheid.user.User;
import be.campusdetandem.preventieveiligheid.user.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class BootstrapAccounts implements ApplicationRunner {
    private static final Logger logger = LoggerFactory.getLogger(BootstrapAccounts.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final String managerPassword;

    public BootstrapAccounts(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            @Value("${app.bootstrap.manager.password:}") String managerPassword) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.managerPassword = managerPassword;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        boolean existingAccounts = userRepository.findAll().stream()
                .anyMatch(user -> user.getPasswordHash() != null && !user.getPasswordHash().isBlank());
        User account = userRepository.findByNaamIgnoreCase("beheerder").orElse(null);
        if (managerPassword.isBlank()) {
            if (account == null || account.getPasswordHash() == null || account.getPasswordHash().isBlank()) {
                logger.warn("Geen wachtwoord ingesteld voor account 'beheerder'; dit account kan niet inloggen.");
            }
            return;
        }
        if (managerPassword.length() < 8) {
            throw new IllegalStateException("Het wachtwoord voor account 'beheerder' moet minstens 8 tekens lang zijn.");
        }
        if (account == null && existingAccounts) {
            return;
        }
        if (account == null) {
            account = userRepository.findAll().stream()
                    .filter(user -> user.getRole() == Role.BEHEERDER
                            && (user.getPasswordHash() == null || user.getPasswordHash().isBlank()))
                    .findFirst()
                    .orElseGet(User::new);
        }
        if (account.getPasswordHash() == null || account.getPasswordHash().isBlank()) {
            account.setNaam("beheerder");
            account.setRole(Role.BEHEERDER);
            account.setPasswordHash(passwordEncoder.encode(managerPassword));
            userRepository.save(account);
            logger.info("Account 'beheerder' is ingesteld.");
        }
    }
}
