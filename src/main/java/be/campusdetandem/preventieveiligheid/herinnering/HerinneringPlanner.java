package be.campusdetandem.preventieveiligheid.herinnering;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import java.time.LocalDateTime;

@Component
public class HerinneringPlanner {
    private static final Logger LOG = LoggerFactory.getLogger(HerinneringPlanner.class);
    private final HerinneringService service;

    public HerinneringPlanner(HerinneringService service) { this.service = service; }

    @Scheduled(fixedDelayString = "${app.herinneringen.controle-interval-ms:300000}")
    public void controleer() {
        try {
            service.controleerEnVerstuur(LocalDateTime.now());
        } catch (RuntimeException ex) {
            LOG.error("Herinnering voor doucheregistratie kon niet worden verwerkt; de volgende controle probeert opnieuw.", ex);
        }
    }
}
