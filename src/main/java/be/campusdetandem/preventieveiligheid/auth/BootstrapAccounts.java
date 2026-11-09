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

import java.util.List;

@Component
public class BootstrapAccounts implements ApplicationRunner {
    private static final Logger logger = LoggerFactory.getLogger(BootstrapAccounts.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final List<AccountSetup> accounts;

    public BootstrapAccounts(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            @Value("${app.bootstrap.employee.david.password:}") String davidPassword,
            @Value("${app.bootstrap.employee.rene.password:}") String renePassword,
            @Value("${app.bootstrap.manager.password:}") String managerPassword) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.accounts = List.of(
                new AccountSetup("david", Role.MEDEWERKER, davidPassword),
                new AccountSetup("rene", Role.MEDEWERKER, renePassword),
                new AccountSetup("beheerder", Role.BEHEERDER, managerPassword));
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        boolean existingAccounts = userRepository.findAll().stream()
                .anyMatch(user -> user.getPasswordHash() != null && !user.getPasswordHash().isBlank());
        for (AccountSetup setup : accounts) {
            User account = userRepository.findByNaamIgnoreCase(setup.username()).orElse(null);
            if (setup.password().isBlank()) {
                if (account == null || account.getPasswordHash() == null || account.getPasswordHash().isBlank()) {
                    logger.warn("Geen wachtwoord ingesteld voor account '{}'; dit account kan niet inloggen.", setup.username());
                }
                continue;
            }
            if (setup.password().length() < 8) {
                throw new IllegalStateException("Het wachtwoord voor account '" + setup.username()
                        + "' moet minstens 8 tekens lang zijn.");
            }

            if (account == null && existingAccounts) {
                continue;
            }
            if (account == null) {
                account = userRepository.findAll().stream()
                            .filter(user -> user.getRole() == setup.role()
                                    && (user.getPasswordHash() == null || user.getPasswordHash().isBlank()))
                            .findFirst()
                            .orElseGet(User::new);
            }
            if (account.getPasswordHash() == null || account.getPasswordHash().isBlank()) {
                account.setNaam(setup.username());
                account.setRole(setup.role());
                account.setPasswordHash(passwordEncoder.encode(setup.password()));
                userRepository.save(account);
                logger.info("Account '{}' is ingesteld.", setup.username());
            }
        }
    }

    private record AccountSetup(String username, Role role, String password) {
    }
}
