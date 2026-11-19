package be.campusdetandem.preventieveiligheid.melding;

import be.campusdetandem.preventieveiligheid.herinnering.EmailValidatie;
import be.campusdetandem.preventieveiligheid.registratie.DoucheRegistratie;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

@Service
public class RegistratieMeldingService {
    private static final String DOUCHES = "douches";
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

    public record Aanvraag(String email) {}
    public record Overzicht(String email, boolean ingesteld, boolean mailGeconfigureerd) {}

    @Transactional(readOnly = true)
    public Overzicht ophalen() {
        var instelling = instellingen.findById(DOUCHES);
        return new Overzicht(instelling.map(RegistratieMeldingInstelling::getEmail).orElse(null),
                instelling.isPresent(), mailSender.getIfAvailable() != null && !afzender.isBlank());
    }

    @Transactional
    public Overzicht opslaan(Aanvraag aanvraag) {
        String email = EmailValidatie.valideer(aanvraag == null ? null : aanvraag.email());
        var instelling = instellingen.findById(DOUCHES).orElseGet(() -> new RegistratieMeldingInstelling(DOUCHES, email));
        instelling.setEmail(email);
        instellingen.save(instelling);
        return new Overzicht(email, true, mailSender.getIfAvailable() != null && !afzender.isBlank());
    }

    @Transactional
    public void verwijderen() {
        var instelling = instellingen.findById(DOUCHES)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Melding niet ingesteld."));
        instellingen.delete(instelling);
    }

    @Transactional(propagation = org.springframework.transaction.annotation.Propagation.MANDATORY)
    public void planDoucheMelding(DoucheRegistratie registratie) {
        instellingen.findById(DOUCHES).ifPresent(instelling -> {
            String tekst = "Een medewerker heeft een nieuwe doucheregistratie ingevuld.\n\n"
                    + "Datum en tijd: " + registratie.getDatum().format(DateTimeFormatter.ofPattern("dd-MM-yyyy HH:mm")) + "\n"
                    + "School: " + (registratie.getSchool() == null ? "Niet toegewezen" : registratie.getSchool().getNaam()) + "\n"
                    + "Medewerker: " + registratie.getIngevuldDoor().getNaam() + "\n"
                    + "Temperatuur HEEN: " + registratie.getTemperatuurHeen().toPlainString() + " °C\n"
                    + "Temperatuur TERUG: " + registratie.getTemperatuurTerug().toPlainString() + " °C";
            meldingen.save(new RegistratieMelding(instelling.getEmail(), "Nieuwe doucheregistratie", tekst));
        });
    }

    @Transactional
    public boolean verstuurVolgende() {
        LocalDateTime nu = LocalDateTime.now();
        var gevonden = meldingen.vergrendelOnverzonden(nu, PageRequest.of(0, 1));
        if (gevonden.isEmpty()) return false;
        RegistratieMelding melding = gevonden.getFirst();
        JavaMailSender sender = mailSender.getIfAvailable();
        if (sender == null || afzender.isBlank()) {
            LOG.error("SMTP of afzender voor registratiemeldingen is niet geconfigureerd; de melding wordt opnieuw geprobeerd.");
            melding.setVolgendePoging(nu.plusMinutes(5));
            meldingen.save(melding);
            return true;
        }
        SimpleMailMessage bericht = new SimpleMailMessage();
        bericht.setFrom(afzender);
        bericht.setTo(melding.getOntvanger());
        bericht.setSubject(melding.getOnderwerp());
        bericht.setText(melding.getInhoud());
        try {
            sender.send(bericht);
        } catch (MailException ex) {
            LOG.error("Registratiemelding versturen mislukt; de melding wordt opnieuw geprobeerd.", ex);
            melding.setVolgendePoging(nu.plusMinutes(5));
            meldingen.save(melding);
            return true;
        }
        meldingen.delete(melding);
        return true;
    }
}
