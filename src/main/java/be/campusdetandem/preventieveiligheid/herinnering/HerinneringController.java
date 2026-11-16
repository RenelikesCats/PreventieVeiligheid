package be.campusdetandem.preventieveiligheid.herinnering;

import org.springframework.web.bind.annotation.*;
import org.springframework.http.HttpStatus;
import java.util.List;

@RestController
@RequestMapping("/api/herinneringen")
public class HerinneringController {
    private final HerinneringService service;

    public HerinneringController(HerinneringService service) {
        this.service = service;
    }

    @GetMapping("/onderdelen")
    public List<HerinneringService.Onderdeel> onderdelen() {
        return service.onderdelen();
    }

    @GetMapping("/{onderdeel}")
    public HerinneringService.Overzicht ophalen(@PathVariable String onderdeel) {
        return service.ophalen(onderdeel);
    }

    @PutMapping("/{onderdeel}")
    public HerinneringService.Overzicht opslaan(@PathVariable String onderdeel, @RequestBody HerinneringService.Aanvraag aanvraag) {
        return service.opslaan(onderdeel, aanvraag);
    }

    @DeleteMapping("/{onderdeel}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void verwijderen(@PathVariable String onderdeel) {
        service.verwijderen(onderdeel);
    }
}
