package be.campusdetandem.preventieveiligheid.melding;

import be.campusdetandem.preventieveiligheid.herinnering.EmailValidatie;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
public class RegistratieMeldingService {
    private static final String INSTELLING_REGISTRATIES = "registraties";
    private static final String OUDE_INSTELLING_DOUCHES = "douches";
    private static final String ONDERWERP = "Nieuwe registratie";
    private static final int MINUTEN_TOT_VOLGENDE_POGING = 5;
    private static final Logger LOG = LoggerFactory.getLogger(RegistratieMeldingService.class);

    private final RegistratieMeldingInstellingRepository instellingen;
    private final RegistratieMeldingRepository meldingen;
    private final ObjectProvider<JavaMailSender> mailSender;
    private final String afzender;

    public RegistratieMeldingService(RegistratieMeldingInstellingRepository instellingen, RegistratieMeldingRepository meldingen,
                                     ObjectProvider<JavaMailSender> mailSender,
                                     @Value("${app.herinneringen.afzender:}") String afzender) {
        this.instellingen = instellingen;
        this.meldingen = meldingen;
        this.mailSender = mailSender;
        this.afzender = afzender;
    }

    public record Aanvraag(String email) {
    }

    public record Overzicht(String email, boolean ingesteld, boolean mailGeconfigureerd) {
    }

    @Transactional(readOnly = true)
    public Overzicht ophalen() {
        return maakOverzicht(haalInstellingOp());
    }

    @Transactional
    public Overzicht opslaan(Aanvraag aanvraag) {
        String email = EmailValidatie.valideer(aanvraag == null ? null : aanvraag.email());
        RegistratieMeldingInstelling instelling = instellingen.findById(INSTELLING_REGISTRATIES)
                .orElseGet(() -> new RegistratieMeldingInstelling(
                        INSTELLING_REGISTRATIES,
                        instellingen.findById(OUDE_INSTELLING_DOUCHES)
                                .map(RegistratieMeldingInstelling::getEmail)
                                .orElse(email)));
        instelling.setEmail(email);
        instellingen.save(instelling);
        verwijderOudeInstelling();
        return maakOverzicht(Optional.of(instelling));
    }

    @Transactional
    public void verwijderen() {
        RegistratieMeldingInstelling instelling = haalInstellingOp()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Melding niet ingesteld."));
        instellingen.delete(instelling);
        verwijderOudeInstelling();
    }

    @Transactional(propagation = org.springframework.transaction.annotation.Propagation.MANDATORY)
    public void planMelding(String registratieonderdeel, String details) {
        haalInstellingOp().ifPresent(instelling -> {
            String tekst = "Er is een nieuwe registratie ingevuld.\n\n"
                    + "Onderdeel: " + registratieonderdeel + "\n\n" + details;
            meldingen.save(new RegistratieMelding(instelling.getEmail(), ONDERWERP, tekst));
        });
    }

    private Optional<RegistratieMeldingInstelling> haalInstellingOp() {
        return instellingen.findById(INSTELLING_REGISTRATIES)
                .or(() -> instellingen.findById(OUDE_INSTELLING_DOUCHES));
    }

    private Overzicht maakOverzicht(Optional<RegistratieMeldingInstelling> instelling) {
        return new Overzicht(
                instelling.map(RegistratieMeldingInstelling::getEmail).orElse(null),
                instelling.isPresent(),
                mailSender.getIfAvailable() != null && !afzender.isBlank());
    }

    private void verwijderOudeInstelling() {
        instellingen.deleteById(OUDE_INSTELLING_DOUCHES);
    }

    @Transactional
    public boolean verstuurVolgende() {
        LocalDateTime nu = LocalDateTime.now();
        List<RegistratieMelding> gevonden = meldingen.vergrendelOnverzonden(nu, PageRequest.of(0, 1));
        if (gevonden.isEmpty()) {
            return false;
        }

        RegistratieMelding melding = gevonden.getFirst();
        JavaMailSender sender = mailSender.getIfAvailable();
        if (sender == null || afzender.isBlank()) {
            LOG.error("SMTP of afzender voor registratiemeldingen is niet geconfigureerd; de melding wordt opnieuw geprobeerd.");
            planVolgendePoging(melding, nu);
            return true;
        }

        try {
            sender.send(maakBericht(melding));
        } catch (MailException ex) {
            LOG.error("Registratiemelding versturen mislukt; de melding wordt opnieuw geprobeerd.", ex);
            planVolgendePoging(melding, nu);
            return true;
        }

        meldingen.delete(melding);
        return true;
    }

    private SimpleMailMessage maakBericht(RegistratieMelding melding) {
        SimpleMailMessage bericht = new SimpleMailMessage();
        bericht.setFrom(afzender);
        bericht.setTo(melding.getOntvanger());
        bericht.setSubject(melding.getOnderwerp());
        bericht.setText(melding.getInhoud());
        return bericht;
    }

    private void planVolgendePoging(RegistratieMelding melding, LocalDateTime nu) {
        melding.setVolgendePoging(nu.plusMinutes(MINUTEN_TOT_VOLGENDE_POGING));
        meldingen.save(melding);
    }
}
