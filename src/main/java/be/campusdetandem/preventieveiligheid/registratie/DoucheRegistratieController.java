package be.campusdetandem.preventieveiligheid.registratie;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.Authentication;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/registraties/douches")
public class DoucheRegistratieController {

    @Autowired
    private DoucheRegistratieService service;
    @GetMapping
    public List<DoucheRegistratieService.RegistratieOverzicht> getRegistraties(@RequestParam String school) {
        if ("NIET_TOEGEWEZEN".equals(school)) {
            return service.getRegistratiesVoorSchool(null);
        }
        try {
            return service.getRegistratiesVoorSchool(School.valueOf(school));
        } catch (IllegalArgumentException ex) {
            throw new org.springframework.web.server.ResponseStatusException(HttpStatus.BAD_REQUEST, "Ongeldige school.");
        }
    }

    @PostMapping
    public DoucheRegistratie create(@RequestBody DoucheRegistratie registratie, Authentication authentication) {
        return service.saveNieuweRegistratie(registratie, authentication.getName());
    }

    @PutMapping("/{id}")
    public DoucheRegistratie update(@PathVariable Long id, @RequestBody DoucheRegistratie nieuweData, Authentication authentication) {
        return service.updateRegistratie(id, nieuweData, authentication.getName());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.verwijderRegistratie(id);
    }
}