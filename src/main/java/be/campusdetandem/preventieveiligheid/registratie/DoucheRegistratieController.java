package be.campusdetandem.preventieveiligheid.registratie;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/registraties/douches")
public class DoucheRegistratieController {

    @Autowired
    private DoucheRegistratieService service;
    @Autowired
    private DoucheRegistratieRepository repository;

    @GetMapping
    public List<DoucheRegistratie> getAllRegistraties() {
        return repository.findAllByOrderByDatumDesc();
    }

    @PostMapping
    public DoucheRegistratie create(@RequestBody DoucheRegistratie registratie, Authentication authentication) {
        return service.saveNieuweRegistratie(registratie, authentication.getName());
    }

    @PutMapping("/{id}")
    public DoucheRegistratie update(@PathVariable Long id, @RequestBody DoucheRegistratie nieuweData, Authentication authentication) {
        return service.updateRegistratie(id, nieuweData, authentication.getName());
    }
}