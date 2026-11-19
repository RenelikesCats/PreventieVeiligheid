package be.campusdetandem.preventieveiligheid.melding;

import be.campusdetandem.preventieveiligheid.registratie.DoucheRegistratie;
import be.campusdetandem.preventieveiligheid.registratie.DoucheRegistratieRepository;
import be.campusdetandem.preventieveiligheid.registratie.DoucheRegistratieService;
import be.campusdetandem.preventieveiligheid.registratie.School;
import be.campusdetandem.preventieveiligheid.user.Role;
import be.campusdetandem.preventieveiligheid.user.User;
import be.campusdetandem.preventieveiligheid.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.MailSendException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.support.TransactionTemplate;
import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@SpringBootTest
@TestPropertySource(properties = {
        "spring.datasource.url=jdbc:h2:mem:meldingen;MODE=MySQL;DB_CLOSE_DELAY=-1",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "app.herinneringen.afzender=platform@example.com",
        "app.herinneringen.controle-interval-ms=3600000",
        "app.registratiemeldingen.controle-interval-ms=3600000"
})
class RegistratieMeldingIntegratieTest {
    @Autowired private UserRepository users;
    @Autowired private DoucheRegistratieRepository registraties;
    @Autowired private DoucheRegistratieService registratieService;
    @Autowired private RegistratieMeldingService meldingService;
    @Autowired private RegistratieMeldingRepository meldingen;
    @Autowired private TransactionTemplate transacties;
    @MockitoBean private JavaMailSender sender;

    @Test
    void registratieEnMeldingCommittenEnRollenSamenTerug() {
        User medewerker = new User();
        medewerker.setNaam("medewerker-test");
        medewerker.setRole(Role.MEDEWERKER);
        medewerker.setPasswordHash("test");
        users.saveAndFlush(medewerker);
        meldingService.opslaan(new RegistratieMeldingService.Aanvraag("admin@example.com"));

        transacties.executeWithoutResult(status -> {
            registratieService.saveNieuweRegistratie(nieuweRegistratie(), medewerker.getNaam());
            assertEquals(1, meldingen.count());
            status.setRollbackOnly();
        });
        assertEquals(0, registraties.count());
        assertEquals(0, meldingen.count());

        registratieService.saveNieuweRegistratie(nieuweRegistratie(), medewerker.getNaam());
        assertEquals(1, registraties.count());
        assertEquals(1, meldingen.count());
        assertEquals("Nieuwe registratie", meldingen.findAll().getFirst().getOnderwerp());
        assertTrue(meldingen.findAll().getFirst().getInhoud().contains("Onderdeel: Doucheregistratie"));
        doThrow(new MailSendException("tijdelijke fout")).doNothing().when(sender).send(any(SimpleMailMessage.class));
        assertTrue(meldingService.verstuurVolgende());
        assertEquals(1, meldingen.count());
        assertFalse(meldingService.verstuurVolgende());
        registratieService.saveNieuweRegistratie(nieuweRegistratie(), medewerker.getNaam());
        assertTrue(meldingService.verstuurVolgende());
        verify(sender, times(2)).send(any(SimpleMailMessage.class));
        assertEquals(1, meldingen.count());
        assertEquals(2, registraties.count());
    }

    private DoucheRegistratie nieuweRegistratie() {
        DoucheRegistratie registratie = new DoucheRegistratie();
        registratie.setSchool(School.KA);
        registratie.setTemperatuurHeen(new BigDecimal("60"));
        registratie.setTemperatuurTerug(new BigDecimal("55"));
        return registratie;
    }
}
