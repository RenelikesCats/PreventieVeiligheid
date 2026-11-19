package be.campusdetandem.preventieveiligheid.melding;

import be.campusdetandem.preventieveiligheid.registratie.DoucheRegistratie;
import be.campusdetandem.preventieveiligheid.registratie.School;
import be.campusdetandem.preventieveiligheid.user.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.data.domain.Pageable;
import org.springframework.mail.MailSendException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class RegistratieMeldingServiceTest {
    private final RegistratieMeldingInstellingRepository instellingen = mock(RegistratieMeldingInstellingRepository.class);
    private final RegistratieMeldingRepository meldingen = mock(RegistratieMeldingRepository.class);
    @SuppressWarnings("unchecked")
    private final ObjectProvider<JavaMailSender> provider = mock(ObjectProvider.class);
    private final JavaMailSender mail = mock(JavaMailSender.class);
    private final RegistratieMeldingService service = new RegistratieMeldingService(instellingen, meldingen, provider, "platform@example.com");

    @BeforeEach
    void start() { when(provider.getIfAvailable()).thenReturn(mail); }

    @Test
    void planMeldingMetMedewerkerDatumEnTemperaturen() throws Exception {
        when(instellingen.findById("douches")).thenReturn(Optional.of(new RegistratieMeldingInstelling("douches", "admin@example.com")));
        User user = new User();
        user.setNaam("medewerker");
        DoucheRegistratie registratie = new DoucheRegistratie();
        registratie.setSchool(School.HET_DROOMSCHIP);
        registratie.setIngevuldDoor(user);
        registratie.setDatum(LocalDateTime.of(2026, 11, 16, 15, 5));
        registratie.setTemperatuurHeen(new BigDecimal("60"));
        registratie.setTemperatuurTerug(new BigDecimal("55"));
        service.planDoucheMelding(registratie);
        ArgumentCaptor<RegistratieMelding> melding = ArgumentCaptor.forClass(RegistratieMelding.class);
        verify(meldingen).save(melding.capture());
        assertEquals("admin@example.com", melding.getValue().getOntvanger());
        assertTrue(melding.getValue().getInhoud().contains("medewerker"));
        assertTrue(melding.getValue().getInhoud().contains("School: Het Droomschip"));
        assertTrue(melding.getValue().getInhoud().contains("16-11-2026 15:05"));
        assertTrue(melding.getValue().getInhoud().contains("HEEN: 60"));
        assertTrue(melding.getValue().getInhoud().contains("TERUG: 55"));
        assertEquals(Propagation.MANDATORY, RegistratieMeldingService.class.getMethod("planDoucheMelding", DoucheRegistratie.class)
                .getAnnotation(Transactional.class).propagation());
        verifyNoInteractions(mail);
    }

    @Test
    void geenIngesteldeOntvangerPlantGeenMelding() {
        when(instellingen.findById("douches")).thenReturn(Optional.empty());
        service.planDoucheMelding(new DoucheRegistratie());
        verifyNoInteractions(meldingen, mail);
    }

    @Test
    void verstuurtEnVerwijdertPasNaAcceptatie() {
        var melding = new RegistratieMelding("admin@example.com", "Onderwerp", "Inhoud");
        when(meldingen.vergrendelOnverzonden(any(), any(Pageable.class))).thenReturn(List.of(melding));
        assertTrue(service.verstuurVolgende());
        ArgumentCaptor<SimpleMailMessage> bericht = ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(mail).send(bericht.capture());
        assertEquals("platform@example.com", bericht.getValue().getFrom());
        assertArrayEquals(new String[]{"admin@example.com"}, bericht.getValue().getTo());
        assertEquals("Inhoud", bericht.getValue().getText());
        verify(meldingen).delete(melding);
    }

    @Test
    void verzendfoutLaatMeldingInWachtrij() {
        var melding = new RegistratieMelding("admin@example.com", "Onderwerp", "Inhoud");
        when(meldingen.vergrendelOnverzonden(any(), any(Pageable.class))).thenReturn(List.of(melding));
        doThrow(new MailSendException("fout")).when(mail).send(any(SimpleMailMessage.class));
        assertTrue(service.verstuurVolgende());
        verify(meldingen, never()).delete(any());
        assertNotNull(melding.getVolgendePoging());
        verify(meldingen).save(melding);
    }

    @Test
    void instellingenKunnenWordenGewijzigdEnUitgeschakeld() {
        assertThrows(ResponseStatusException.class, () -> service.opslaan(new RegistratieMeldingService.Aanvraag("fout")));
        assertFalse(service.ophalen().ingesteld());
        var resultaat = service.opslaan(new RegistratieMeldingService.Aanvraag(" admin@example.com "));
        assertEquals("admin@example.com", resultaat.email());
        assertTrue(resultaat.ingesteld());
        when(instellingen.findById("douches")).thenReturn(Optional.of(new RegistratieMeldingInstelling("douches", resultaat.email())));
        service.verwijderen();
        verify(instellingen).delete(any());
    }
}
