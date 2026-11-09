package be.campusdetandem.preventieveiligheid.registratie;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@CrossOrigin(origins = "*")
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
    public DoucheRegistratie create(@RequestBody DoucheRegistratie registratie) {
        return service.saveNieuweRegistratie(registratie);
    }

    @PutMapping("/{id}")
    public DoucheRegistratie update(@PathVariable Long id, @RequestBody DoucheRegistratie nieuweData, @RequestParam Long beheerderId) {
        // In een echte applicatie haal je de beheerder uit de SecurityContext (JWT)
        User beheerder = new User(beheerderId);
        return service.updateRegistratie(id, nieuweData, beheerder);
    }
}