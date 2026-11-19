package be.campusdetandem.preventieveiligheid.registratie;

import be.campusdetandem.preventieveiligheid.logs.AuditLog;
import be.campusdetandem.preventieveiligheid.logs.AuditLogRepository;
import be.campusdetandem.preventieveiligheid.melding.RegistratieMeldingService;
import be.campusdetandem.preventieveiligheid.user.User;
import be.campusdetandem.preventieveiligheid.user.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class DoucheRegistratieService {

    private static final DateTimeFormatter MELDING_DATUM_FORMAT =
            DateTimeFormatter.ofPattern("dd-MM-yyyy HH:mm");

    private final DoucheRegistratieRepository registratieRepository;
    private final AuditLogRepository auditLogRepository;
    private final UserRepository userRepository;
    private final RegistratieMeldingService meldingService;

    public DoucheRegistratieService(DoucheRegistratieRepository registratieRepository,
                                   AuditLogRepository auditLogRepository,
                                   UserRepository userRepository,
                                   RegistratieMeldingService meldingService) {
        this.registratieRepository = registratieRepository;
        this.auditLogRepository = auditLogRepository;
        this.userRepository = userRepository;
        this.meldingService = meldingService;
    }

    @Transactional(readOnly = true)
    public List<RegistratieOverzicht> getRegistraties() {
        return maakOverzicht(registratieRepository.findAllByOrderByDatumDesc());
    }

    @Transactional(readOnly = true)
    public List<RegistratieOverzicht> getRegistratiesVoorSchool(School school) {
        return maakOverzicht(registratieRepository.findBySchoolOrderByDatumDesc(school));
    }

    private List<RegistratieOverzicht> maakOverzicht(List<DoucheRegistratie> registraties) {
        Map<Long, List<Wijziging>> wijzigingenPerRegistratie = new HashMap<>();
        for (AuditLog log : auditLogRepository.findAllByOrderByAangepastOpDescIdDesc()) {
            wijzigingenPerRegistratie.computeIfAbsent(log.getRegistratie().getId(), key -> new ArrayList<>())
                    .add(new Wijziging(log.getAangepastDoor().getNaam(), log.getAangepastOp(), log.getWijzigingDetails()));
        }
        return registraties.stream()
                .map(registratie -> new RegistratieOverzicht(
                        registratie.getId(), registratie.getDatum(), registratie.getTemperatuurHeen(),
                        registratie.getTemperatuurTerug(), registratie.getSchool(), registratie.getIngevuldDoor(),
                        wijzigingenPerRegistratie.getOrDefault(registratie.getId(), List.of())))
                .toList();
    }

    @Transactional
    public DoucheRegistratie saveNieuweRegistratie(DoucheRegistratie registratie, String medewerkerNaam) {
        valideerTemperaturen(registratie);
        if (registratie.getSchool() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Een school is verplicht.");
        }
        User medewerker = userRepository.findByNaamIgnoreCase(medewerkerNaam)
                .orElseThrow(() -> new IllegalStateException("De ingelogde medewerker bestaat niet meer."));
        registratie.setId(null);
        registratie.setIngevuldDoor(medewerker);
        registratie.setDatum(LocalDateTime.now());
        if (registratie.getTemperatuurTerug().compareTo(new BigDecimal("55.0")) < 0) {
            triggerAlarm("Temperatuur TERUG is onder de 55°C!");
        }
        DoucheRegistratie opgeslagen = registratieRepository.save(registratie);
        meldingService.planMelding("Doucheregistratie", maakMeldingDetails(opgeslagen));
        return opgeslagen;
    }

    private String maakMeldingDetails(DoucheRegistratie registratie) {
        return "Datum en tijd: " + registratie.getDatum().format(MELDING_DATUM_FORMAT) + "\n"
                + "School: " + registratie.getSchool().getNaam() + "\n"
                + "Medewerker: " + registratie.getIngevuldDoor().getNaam() + "\n"
                + "Temperatuur HEEN: " + registratie.getTemperatuurHeen().toPlainString() + " °C\n"
                + "Temperatuur TERUG: " + registratie.getTemperatuurTerug().toPlainString() + " °C";
    }

    @Transactional
    public DoucheRegistratie updateRegistratie(Long id, DoucheRegistratie nieuweData, String beheerderNaam) {
        valideerTemperaturen(nieuweData);
        if (nieuweData.getSchool() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Een school is verplicht.");
        }
        DoucheRegistratie bestaand = registratieRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Registratie niet gevonden."));
        User beheerder = userRepository.findByNaamIgnoreCase(beheerderNaam)
                .orElseThrow(() -> new IllegalStateException("De ingelogde beheerder bestaat niet meer."));
        School nieuweSchool = nieuweData.getSchool();

        String logDetails = String.format("Aangepast van HEEN:%s TERUG:%s school:%s naar HEEN:%s TERUG:%s school:%s",
                bestaand.getTemperatuurHeen(), bestaand.getTemperatuurTerug(),
                bestaand.getSchool() == null ? "Niet toegewezen" : bestaand.getSchool().getNaam(),
                nieuweData.getTemperatuurHeen(), nieuweData.getTemperatuurTerug(),
                nieuweSchool == null ? "Niet toegewezen" : nieuweSchool.getNaam());

        bestaand.setTemperatuurHeen(nieuweData.getTemperatuurHeen());
        bestaand.setTemperatuurTerug(nieuweData.getTemperatuurTerug());
        bestaand.setSchool(nieuweSchool);
        registratieRepository.save(bestaand);

        AuditLog log = new AuditLog();
        log.setRegistratie(bestaand);
        log.setAangepastDoor(beheerder);
        log.setAangepastOp(LocalDateTime.now());
        log.setWijzigingDetails(logDetails);
        auditLogRepository.save(log);

        return bestaand;
    }

    @Transactional
    public void verwijderRegistratie(Long id) {
        DoucheRegistratie registratie = registratieRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Registratie niet gevonden."));
        auditLogRepository.deleteByRegistratieId(id);
        registratieRepository.delete(registratie);
    }

    private void valideerTemperaturen(DoucheRegistratie registratie) {
        if (registratie.getTemperatuurHeen() == null || registratie.getTemperatuurTerug() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Beide temperaturen zijn verplicht.");
        }
    }

    public record Wijziging(String aangepastDoor, LocalDateTime aangepastOp, String details) {}

    public record RegistratieOverzicht(Long id, LocalDateTime datum, BigDecimal temperatuurHeen,
                                      BigDecimal temperatuurTerug, School school, User ingevuldDoor, List<Wijziging> wijzigingen) {}

    private void triggerAlarm(String message) {
        // Logica voor directe alarmering bij afwijkingen
        System.out.println("ALARM: " + message);
    }
}