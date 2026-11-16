package be.campusdetandem.preventieveiligheid.melding;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class RegistratieMeldingPlanner {
    private static final Logger LOG = LoggerFactory.getLogger(RegistratieMeldingPlanner.class);
    private final RegistratieMeldingService service;

    public RegistratieMeldingPlanner(RegistratieMeldingService service) { this.service = service; }

    @Scheduled(fixedDelayString = "${app.registratiemeldingen.controle-interval-ms:60000}")
    public void verstuur() {
        try {
            int aantal = 0;
            while (aantal++ < 50 && service.verstuurVolgende()) {}
        } catch (RuntimeException ex) {
            LOG.error("Registratiemelding versturen mislukt; bij de volgende controle wordt opnieuw geprobeerd.", ex);
        }
    }
}
