package be.campusdetandem.preventieveiligheid.melding;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping({"/api/registratiemeldingen", "/api/registratiemeldingen/douches"})
public class RegistratieMeldingController {
    private final RegistratieMeldingService service;

    public RegistratieMeldingController(RegistratieMeldingService service) {
        this.service = service;
    }

    @GetMapping
    public RegistratieMeldingService.Overzicht ophalen() {
        return service.ophalen();
    }

    @PutMapping
    public RegistratieMeldingService.Overzicht opslaan(@RequestBody RegistratieMeldingService.Aanvraag aanvraag) {
        return service.opslaan(aanvraag);
    }

    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void verwijderen() {
        service.verwijderen();
    }
}
