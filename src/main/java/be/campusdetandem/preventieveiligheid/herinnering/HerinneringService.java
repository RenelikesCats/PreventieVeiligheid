package be.campusdetandem.preventieveiligheid.herinnering;

import be.campusdetandem.preventieveiligheid.registratie.DoucheRegistratieRepository;
import jakarta.mail.internet.AddressException;
import jakarta.mail.internet.InternetAddress;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Service
public class HerinneringService {
    static final String DOUCHES = "douches";
    private final HerinneringInstellingRepository instellingen;
    private final DoucheRegistratieRepository registraties;
    private final ObjectProvider<JavaMailSender> mailSender;
    private final String afzender;

    public HerinneringService(HerinneringInstellingRepository instellingen, DoucheRegistratieRepository registraties,
                             ObjectProvider<JavaMailSender> mailSender,
                             @Value("${app.herinneringen.afzender:}") String afzender) {
        this.instellingen = instellingen;
        this.registraties = registraties;
        this.mailSender = mailSender;
        this.afzender = afzender;
    }

    public record Aanvraag(String email, String periode, Integer startdag, Integer intervalDagen, Integer uur, Integer minuut) {}
    public record Onderdeel(String id, String naam, String uitleg) {}
    public record Overzicht(HerinneringInstelling instelling, boolean mailGeconfigureerd, boolean ingesteld) {}

    private static final List<Onderdeel> ONDERDELEN = List.of(new Onderdeel(DOUCHES, "Doucheregistratie",
            "Een herinnering wordt alleen verstuurd als er deze kalendermaand nog geen doucheregistratie is."));

    public List<Onderdeel> onderdelen() {
        return ONDERDELEN;
    }

    @Transactional(readOnly = true)
    public Overzicht ophalen(String onderdeel) {
        controleerOnderdeel(onderdeel);
        var instelling = instellingen.findById(onderdeel);
        return new Overzicht(instelling.orElseGet(() -> new HerinneringInstelling(onderdeel)),
                mailSender.getIfAvailable() != null && !afzender.isBlank(), instelling.isPresent());
    }

    @Transactional
    public Overzicht opslaan(String onderdeel, Aanvraag aanvraag) {
        controleerOnderdeel(onderdeel);
        valideer(aanvraag);
        HerinneringInstelling instelling = instellingen.vergrendel(onderdeel)
                .orElseGet(() -> new HerinneringInstelling(onderdeel));
        instelling.setEmail(aanvraag.email().trim());
        instelling.setPeriode(aanvraag.periode());
        instelling.setStartdag(aanvraag.startdag());
        instelling.setIntervalDagen(aanvraag.intervalDagen());
        instelling.setUur(aanvraag.uur());
        instelling.setMinuut(aanvraag.minuut());
        instellingen.save(instelling);
        return new Overzicht(instelling, mailSender.getIfAvailable() != null && !afzender.isBlank(), true);
    }

    @Transactional
    public void verwijderen(String onderdeel) {
        controleerOnderdeel(onderdeel);
        HerinneringInstelling instelling = instellingen.vergrendel(onderdeel)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Herinnering niet gevonden."));
        instellingen.delete(instelling);
    }

    @Transactional
    public void controleerEnVerstuur(LocalDateTime nu) {
        HerinneringInstelling instelling = instellingen.vergrendel(DOUCHES).orElse(null);
        if (instelling == null) return;
        LocalDateTime moment = laatsteMoment(instelling, nu);
        if (moment == null || (instelling.getLaatstVerzonden() != null
                && !instelling.getLaatstVerzonden().isBefore(moment))) return;
        LocalDate begin = nu.toLocalDate().withDayOfMonth(1);
        if (registraties.existsByDatumGreaterThanEqualAndDatumLessThan(begin.atStartOfDay(), begin.plusMonths(1).atStartOfDay())) return;
        JavaMailSender sender = mailSender.getIfAvailable();
        if (sender == null || afzender.isBlank()) {
            throw new IllegalStateException("SMTP of de afzender voor herinneringen is niet geconfigureerd.");
        }
        SimpleMailMessage bericht = new SimpleMailMessage();
        bericht.setFrom(afzender);
        bericht.setTo(instelling.getEmail());
        bericht.setSubject("Herinnering: doucheregistratie ontbreekt");
        bericht.setText("Er is deze kalendermaand nog geen doucheregistratie uitgevoerd. Gelieve een registratie uit te voeren.");
        sender.send(bericht);
        instelling.setLaatstVerzonden(nu);
        instellingen.save(instelling);
    }

    static LocalDateTime laatsteMoment(HerinneringInstelling instelling, LocalDateTime nu) {
        LocalDate dag = nu.toLocalDate();
        LocalDate begin = instelling.getPeriode().equals("WEEK")
                ? dag.minusDays(dag.getDayOfWeek().getValue() - 1L) : dag.withDayOfMonth(1);
        LocalDate eerste = begin.plusDays(instelling.getStartdag() - 1L);
        if (dag.isBefore(eerste)) return null;
        long stappen = ChronoUnit.DAYS.between(eerste, dag) / instelling.getIntervalDagen();
        LocalDateTime moment = eerste.plusDays(stappen * instelling.getIntervalDagen())
                .atTime(instelling.getUur(), instelling.getMinuut());
        if (moment.isAfter(nu)) {
            moment = moment.minusDays(instelling.getIntervalDagen());
        }
        return moment.toLocalDate().isBefore(eerste) ? null : moment;
    }

    private void controleerOnderdeel(String onderdeel) {
        if (ONDERDELEN.stream().noneMatch(item -> item.id().equals(onderdeel))) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Onbekend registratieonderdeel.");
        }
    }

    private void valideer(Aanvraag a) {
        if (a == null || a.email() == null || a.email().isBlank() || a.email().length() > 255) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Een geldig e-mailadres is verplicht.");
        }
        try {
            InternetAddress adres = new InternetAddress(a.email().trim(), true);
            adres.validate();
            if (adres.getPersonal() != null || !adres.getAddress().contains("@")) throw new AddressException();
        } catch (AddressException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Een geldig e-mailadres is verplicht.");
        }
        if ((!("WEEK".equals(a.periode()) || "MAAND".equals(a.periode())))
                || a.startdag() == null || a.startdag() < 1
                || a.startdag() > ("WEEK".equals(a.periode()) ? 7 : 28)
                || a.intervalDagen() == null || a.intervalDagen() < 1
                || a.intervalDagen() > ("WEEK".equals(a.periode()) ? 7 : 31)
                || a.uur() == null || a.uur() < 0 || a.uur() > 23
                || a.minuut() == null || a.minuut() < 0 || a.minuut() > 59) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ongeldig herinneringsschema.");
        }
    }
}
