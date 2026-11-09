package be.campusdetandem.preventieveiligheid.auth;

import be.campusdetandem.preventieveiligheid.user.UserRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Objects;

public class AccountSessionFilter extends OncePerRequestFilter {
    static final String PASSWORD_HASH_ATTRIBUTE = AccountSessionFilter.class.getName() + ".passwordHash";
    private final UserRepository users;

    public AccountSessionFilter(UserRepository users) {
        this.users = users;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.isAuthenticated()) {
            HttpSession session = request.getSession(false);
            Object storedHash = session == null ? null : session.getAttribute(PASSWORD_HASH_ATTRIBUTE);
            boolean valid = storedHash instanceof String && users.findByNaamIgnoreCase(authentication.getName())
                    .filter(user -> !user.isDeleted() && Objects.equals(user.getPasswordHash(), storedHash))
                    .filter(user -> authentication.getAuthorities().stream()
                            .anyMatch(authority -> authority.getAuthority().equals(user.getRole().name())))
                    .isPresent();
            if (!valid) {
                SecurityContextHolder.clearContext();
                if (session != null) {
                    session.invalidate();
                }
            }
        }
        chain.doFilter(request, response);
    }
}
