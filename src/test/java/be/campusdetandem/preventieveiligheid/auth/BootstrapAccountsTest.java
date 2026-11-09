package be.campusdetandem.preventieveiligheid.auth;

import be.campusdetandem.preventieveiligheid.user.Role;
import be.campusdetandem.preventieveiligheid.user.User;
import be.campusdetandem.preventieveiligheid.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.boot.ApplicationArguments;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.List;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class BootstrapAccountsTest {
    @Test
    void maaktOntbrekendeStartaccountsNietOpnieuwAan() {
        UserRepository users = mock(UserRepository.class);
        PasswordEncoder encoder = mock(PasswordEncoder.class);
        User verwijderd = new User();
        verwijderd.setNaam("david");
        verwijderd.setRole(Role.MEDEWERKER);
        verwijderd.setPasswordHash(User.DELETED_PASSWORD_HASH);
        when(users.findAll()).thenReturn(List.of(verwijderd));
        when(users.findByNaamIgnoreCase("david")).thenReturn(Optional.of(verwijderd));
        new BootstrapAccounts(users, encoder, "wachtwoord123", "wachtwoord123", "wachtwoord123")
                .run(mock(ApplicationArguments.class));
        verify(users, never()).save(any());
        verify(encoder, never()).encode(any());
    }

    @Test
    void maaktStartaccountsAanBijLegeDatabase() {
        UserRepository users = mock(UserRepository.class);
        PasswordEncoder encoder = mock(PasswordEncoder.class);
        when(users.findAll()).thenReturn(List.of());
        when(encoder.encode(any())).thenReturn("hash");
        new BootstrapAccounts(users, encoder, "wachtwoord123", "wachtwoord123", "wachtwoord123")
                .run(mock(ApplicationArguments.class));
        verify(users, times(3)).save(any());
    }
}
