package be.campusdetandem.preventieveiligheid.registratie;

import be.campusdetandem.preventieveiligheid.logs.AuditLog;
import be.campusdetandem.preventieveiligheid.logs.AuditLogRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Service
public class DoucheRegistratieService {

    @Autowired
    private DoucheRegistratieRepository registratieRepository;
    @Autowired
    private AuditLogRepository auditLogRepository;
    @Autowired
    private UserRepository userRepository;

    public DoucheRegistratie saveNieuweRegistratie(DoucheRegistratie registratie, String medewerkerNaam) {
        if (registratie.getTemperatuurHeen() == null || registratie.getTemperatuurTerug() == null) {
            throw new IllegalArgumentException("Beide temperaturen zijn verplicht.");
        }
        User medewerker = userRepository.findByNaamIgnoreCase(medewerkerNaam)
                .orElseThrow(() -> new IllegalStateException("De ingelogde medewerker bestaat niet meer."));
        registratie.setIngevuldDoor(medewerker);
        registratie.setDatum(LocalDateTime.now());
        if (registratie.getTemperatuurTerug().compareTo(new BigDecimal("55.0")) < 0) {
            triggerAlarm("Temperatuur TERUG is onder de 55°C!");
        }
        return registratieRepository.save(registratie);
    }

    public DoucheRegistratie updateRegistratie(Long id, DoucheRegistratie nieuweData, String beheerderNaam) {
        DoucheRegistratie bestaand = registratieRepository.findById(id).orElseThrow();
        User beheerder = userRepository.findByNaamIgnoreCase(beheerderNaam)
                .orElseThrow(() -> new IllegalStateException("De ingelogde beheerder bestaat niet meer."));

        String logDetails = String.format("Aangepast van HEEN:%s TERUG:%s naar HEEN:%s TERUG:%s",
                bestaand.getTemperatuurHeen(), bestaand.getTemperatuurTerug(),
                nieuweData.getTemperatuurHeen(), nieuweData.getTemperatuurTerug());

        bestaand.setTemperatuurHeen(nieuweData.getTemperatuurHeen());
        bestaand.setTemperatuurTerug(nieuweData.getTemperatuurTerug());
        registratieRepository.save(bestaand);

        AuditLog log = new AuditLog();
        log.setRegistratie(bestaand);
        log.setAangepastDoor(beheerder);
        log.setAangepastOp(LocalDateTime.now());
        log.setWijzigingDetails(logDetails);
        auditLogRepository.save(log); // Logboek dat audit-klaar is

        return bestaand;
    }

    private void triggerAlarm(String message) {
        // Logica voor directe alarmering bij afwijkingen
        System.out.println("ALARM: " + message);
    }
}