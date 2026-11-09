package be.campusdetandem.preventieveiligheid.user;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/users")
public class UserController {
    private final UserService service;
    private final UserRepository users;

    public UserController(UserService service, UserRepository users) {
        this.service = service;
        this.users = users;
    }

    @GetMapping
    public List<UserService.Account> list() {
        return service.list();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public UserService.Account create(@RequestBody UserService.AccountRequest request) {
        return service.create(request);
    }

    @PutMapping("/{id}")
    public UserService.Account update(@PathVariable Long id, @RequestBody UserService.AccountRequest request,
                                      Authentication authentication, HttpServletRequest httpRequest) {
        Long currentId = users.findByNaamIgnoreCase(authentication.getName()).orElseThrow().getId();
        UserService.Account account = service.update(id, request);
        if (currentId.equals(id) && (!authentication.getName().equals(account.naam())
                || request.wachtwoord() != null && !request.wachtwoord().isEmpty())) {
            httpRequest.getSession().invalidate();
            SecurityContextHolder.clearContext();
        }
        return account;
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<ErrorResponse> handleError(ResponseStatusException exception) {
        return ResponseEntity.status(exception.getStatusCode()).body(new ErrorResponse(exception.getReason()));
    }

    public record ErrorResponse(String message) {}
}
