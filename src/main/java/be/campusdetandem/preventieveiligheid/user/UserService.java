package be.campusdetandem.preventieveiligheid.user;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.util.List;

@Service
public class UserService {
    private final UserRepository users;
    private final PasswordEncoder encoder;

    public UserService(UserRepository users, PasswordEncoder encoder) {
        this.users = users;
        this.encoder = encoder;
    }

    @Transactional(readOnly = true)
    public List<Account> list() {
        return users.findAll().stream().filter(user -> !user.isDeleted())
                .map(UserService::account).toList();
    }

    @Transactional
    public Account create(AccountRequest request) {
        String naam = valideerNaam(request.naam());
        valideerWachtwoord(request.wachtwoord(), true);
        controleerNaam(naam, null);
        User user = new User();
        user.setNaam(naam);
        user.setRole(request.role() == null ? Role.MEDEWERKER : request.role());
        user.setPasswordHash(encoder.encode(request.wachtwoord()));
        return account(bewaar(user));
    }

    @Transactional
    public Account update(Long id, AccountRequest request) {
        User user = vind(id);
        String naam = valideerNaam(request.naam());
        valideerWachtwoord(request.wachtwoord(), !user.getNaam().equals(naam));
        controleerNaam(naam, id);
        user.setNaam(naam);
        if (request.wachtwoord() != null && !request.wachtwoord().isEmpty()) {
            user.setPasswordHash(encoder.encode(request.wachtwoord()));
        }
        return account(bewaar(user));
    }

    @Transactional
    public void delete(Long id) {
        User user = vind(id);
        if (user.getRole() == Role.BEHEERDER) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "De beheerder kan niet worden verwijderd.");
        }
        user.setPasswordHash(User.DELETED_PASSWORD_HASH);
        users.saveAndFlush(user);
    }

    private User vind(Long id) {
        return users.findById(id).filter(user -> !user.isDeleted())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Account niet gevonden."));
    }

    private String valideerNaam(String naam) {
        if (naam == null || naam.isBlank() || naam.trim().length() > 255) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Vul een gebruikersnaam van maximaal 255 tekens in.");
        }
        return naam.trim();
    }

    private void valideerWachtwoord(String wachtwoord, boolean verplicht) {
        if (!verplicht && (wachtwoord == null || wachtwoord.isEmpty())) {
            return;
        }
        if (wachtwoord == null || wachtwoord.isBlank() || wachtwoord.length() < 8
                || wachtwoord.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Het wachtwoord moet minstens 8 tekens en maximaal 72 UTF-8 bytes bevatten.");
        }
    }

    private void controleerNaam(String naam, Long id) {
        users.findByNaamIgnoreCase(naam).filter(user -> !user.getId().equals(id)).ifPresent(user -> {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Deze gebruikersnaam is al in gebruik of is gereserveerd.");
        });
    }

    private User bewaar(User user) {
        try {
            return users.saveAndFlush(user);
        } catch (DataIntegrityViolationException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Deze gebruikersnaam is al in gebruik of is gereserveerd.", exception);
        }
    }

    private static Account account(User user) {
        return new Account(user.getId(), user.getNaam(), user.getRole());
    }

    public record Account(Long id, String naam, Role role) {}
    public record AccountRequest(String naam, String wachtwoord, Role role) {}
}
