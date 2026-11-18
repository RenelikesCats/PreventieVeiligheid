package be.campusdetandem.preventieveiligheid.auth;

import be.campusdetandem.preventieveiligheid.user.User;
import be.campusdetandem.preventieveiligheid.user.UserRepository;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.authentication.session.ChangeSessionIdAuthenticationStrategy;
import org.springframework.security.web.authentication.session.SessionAuthenticationStrategy;
import org.springframework.security.web.context.SecurityContextHolderFilter;

import jakarta.servlet.http.HttpServletResponse;

@Configuration
public class SecurityConfig {

    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http, UserRepository userRepository) throws Exception {
        return http
                .csrf(csrf -> csrf
                        .csrfTokenRepository(CookieCsrfTokenRepository.withHttpOnlyFalse())
                        .csrfTokenRequestHandler(new CsrfTokenRequestAttributeHandler()))
                .authorizeHttpRequests(authorize -> authorize
                        .requestMatchers("/", "/index.html", "/dashboard.html", "/douches.html", "/accounts.html",
                                "/herinneringen.html", "/js/app.js", "/js/accounts.js", "/js/herinneringen.js", "/js/registratiemeldingen.js", "/error", "/api/auth/csrf", "/api/auth/login").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/registraties/douches").hasAuthority("BEHEERDER")
                        .requestMatchers(HttpMethod.POST, "/api/registraties/douches").hasAuthority("MEDEWERKER")
                        .requestMatchers(HttpMethod.PUT, "/api/registraties/douches/**").hasAuthority("BEHEERDER")
                        .requestMatchers(HttpMethod.DELETE, "/api/registraties/douches/**").hasAuthority("BEHEERDER")
                        .requestMatchers("/api/users", "/api/users/**").hasAuthority("BEHEERDER")
                        .requestMatchers("/api/herinneringen", "/api/herinneringen/**").hasAuthority("BEHEERDER")
                        .requestMatchers("/api/registratiemeldingen", "/api/registratiemeldingen/**").hasAuthority("BEHEERDER")
                        .requestMatchers("/api/auth/me", "/api/auth/logout").authenticated()
                        .anyRequest().authenticated())
                .formLogin(form -> form.disable())
                .httpBasic(basic -> basic.disable())
                .exceptionHandling(exceptions -> exceptions
                        .authenticationEntryPoint((request, response, exception) ->
                                response.sendError(HttpServletResponse.SC_UNAUTHORIZED)))
                .logout(logout -> logout
                        .logoutUrl("/api/auth/logout")
                        .logoutSuccessHandler((request, response, authentication) ->
                                response.setStatus(HttpServletResponse.SC_NO_CONTENT)))
                .securityContext(context -> context.securityContextRepository(securityContextRepository()))
                .addFilterAfter(new AccountSessionFilter(userRepository), SecurityContextHolderFilter.class)
                .build();
    }

    @Bean
    UserDetailsService userDetailsService(UserRepository userRepository) {
        return username -> {
            User user = userRepository.findByNaamIgnoreCase(username)
                    .filter(account -> account.getPasswordHash() != null && !account.getPasswordHash().isBlank() && !account.isDeleted())
                    .orElseThrow(() -> new UsernameNotFoundException("Onbekende gebruikersnaam of wachtwoord."));
            return org.springframework.security.core.userdetails.User
                    .withUsername(user.getNaam())
                    .password(user.getPasswordHash())
                    .authorities(user.getRole().name())
                    .build();
        };
    }

    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    AuthenticationManager authenticationManager(AuthenticationConfiguration configuration) throws Exception {
        return configuration.getAuthenticationManager();
    }

    @Bean
    SecurityContextRepository securityContextRepository() {
        return new HttpSessionSecurityContextRepository();
    }

    @Bean
    SessionAuthenticationStrategy sessionAuthenticationStrategy() {
        return new ChangeSessionIdAuthenticationStrategy();
    }
}
