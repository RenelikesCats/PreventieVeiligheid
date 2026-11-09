package be.campusdetandem.preventieveiligheid.auth;

import be.campusdetandem.preventieveiligheid.user.Role;
import be.campusdetandem.preventieveiligheid.user.User;
import be.campusdetandem.preventieveiligheid.user.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.AuthenticationServiceException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.security.web.authentication.session.SessionAuthenticationStrategy;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.util.Objects;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthenticationManager authenticationManager;
    private final SecurityContextRepository securityContextRepository;
    private final SessionAuthenticationStrategy sessionAuthenticationStrategy;
    private final UserRepository userRepository;

    public AuthController(AuthenticationManager authenticationManager,
                          SecurityContextRepository securityContextRepository,
                          SessionAuthenticationStrategy sessionAuthenticationStrategy,
                          UserRepository userRepository) {
        this.authenticationManager = authenticationManager;
        this.securityContextRepository = securityContextRepository;
        this.sessionAuthenticationStrategy = sessionAuthenticationStrategy;
        this.userRepository = userRepository;
    }

    @GetMapping("/csrf")
    public CsrfToken csrfToken(CsrfToken csrfToken) {
        return csrfToken;
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest request,
                                   HttpServletRequest httpRequest,
                                   HttpServletResponse httpResponse) {
        if (request.username() == null || request.username().isBlank()
                || request.password() == null || request.password().isBlank()) {
            return ResponseEntity.badRequest().body(new ErrorResponse("Vul gebruikersnaam en wachtwoord in."));
        }

        try {
            User beforeLogin = userRepository.findByNaamIgnoreCase(request.username().trim()).orElse(null);
            String originalHash = beforeLogin == null ? null : beforeLogin.getPasswordHash();
            Authentication authentication = authenticationManager.authenticate(
                    UsernamePasswordAuthenticationToken.unauthenticated(
                            request.username().trim(), request.password()));
            User account = userRepository.findByNaamIgnoreCase(authentication.getName()).orElseThrow(
                    () -> new BadCredentialsException("Account niet meer beschikbaar."));
            if (account.isDeleted() || !Objects.equals(originalHash, account.getPasswordHash())
                    || authentication.getAuthorities().stream()
                    .noneMatch(authority -> authority.getAuthority().equals(account.getRole().name()))) {
                throw new BadCredentialsException("Account is gewijzigd.");
            }
            sessionAuthenticationStrategy.onAuthentication(authentication, httpRequest, httpResponse);
            SecurityContext context = SecurityContextHolder.createEmptyContext();
            context.setAuthentication(authentication);
            SecurityContextHolder.setContext(context);
            securityContextRepository.saveContext(context, httpRequest, httpResponse);
            httpRequest.getSession().setAttribute(AccountSessionFilter.PASSWORD_HASH_ATTRIBUTE, account.getPasswordHash());
            return ResponseEntity.ok(userResponse(authentication.getName()));
        } catch (BadCredentialsException exception) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new ErrorResponse("Gebruikersnaam of wachtwoord is onjuist."));
        } catch (AuthenticationServiceException exception) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new ErrorResponse("Inloggen is niet gelukt."));
        }
    }

    @GetMapping("/me")
    public UserResponse currentUser(@AuthenticationPrincipal UserDetails principal) {
        return userResponse(principal.getUsername());
    }

    private UserResponse userResponse(String username) {
        User user = userRepository.findByNaamIgnoreCase(username)
                .orElseThrow(() -> new IllegalStateException("De ingelogde gebruiker bestaat niet meer."));
        return new UserResponse(user.getId(), user.getNaam(), user.getRole());
    }

    public record LoginRequest(String username, String password) {
    }

    public record UserResponse(Long id, String naam, Role role) {
    }

    public record ErrorResponse(String message) {
    }
}
