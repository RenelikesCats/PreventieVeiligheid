package be.campusdetandem.preventieveiligheid.melding;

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
    void planMeldingHeeftGeneriekOnderwerpEnOnderdeelDetails() throws Exception {
        when(instellingen.findById("registraties")).thenReturn(Optional.of(new RegistratieMeldingInstelling("registraties", "admin@example.com")));
        service.planMelding("Koelkastregistratie", "Temperatuur: 4 °C");
        ArgumentCaptor<RegistratieMelding> melding = ArgumentCaptor.forClass(RegistratieMelding.class);
        verify(meldingen).save(melding.capture());
        assertEquals("admin@example.com", melding.getValue().getOntvanger());
        assertEquals("Nieuwe registratie", melding.getValue().getOnderwerp());
        assertTrue(melding.getValue().getInhoud().contains("Er is een nieuwe registratie ingevuld."));
        assertTrue(melding.getValue().getInhoud().contains("Onderdeel: Koelkastregistratie"));
        assertTrue(melding.getValue().getInhoud().contains("Temperatuur: 4 °C"));
        assertEquals(Propagation.MANDATORY, RegistratieMeldingService.class.getMethod("planMelding", String.class, String.class)
                .getAnnotation(Transactional.class).propagation());
        verifyNoInteractions(mail);
    }

    @Test
    void bestaandeDouchesInstellingWerktVoorGeneriekeMeldingen() {
        when(instellingen.findById("registraties")).thenReturn(Optional.empty());
        when(instellingen.findById("douches"))
                .thenReturn(Optional.of(new RegistratieMeldingInstelling("douches", "admin@example.com")));
        service.planMelding("Doucheregistratie", "School: KA");
        ArgumentCaptor<RegistratieMelding> melding = ArgumentCaptor.forClass(RegistratieMelding.class);
        verify(meldingen).save(melding.capture());
        assertEquals("admin@example.com", melding.getValue().getOntvanger());
    }

    @Test
    void geenIngesteldeOntvangerPlantGeenMelding() {
        when(instellingen.findById("registraties")).thenReturn(Optional.empty());
        when(instellingen.findById("douches")).thenReturn(Optional.empty());
        service.planMelding("Doucheregistratie", "Details");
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

    @Test
    void oudeDouchesInstellingWordtGemigreerdBijOpslaan() {
        when(instellingen.findById("registraties")).thenReturn(Optional.empty());
        when(instellingen.findById("douches"))
                .thenReturn(Optional.of(new RegistratieMeldingInstelling("douches", "oud@example.com")));

        service.opslaan(new RegistratieMeldingService.Aanvraag("nieuw@example.com"));

        ArgumentCaptor<RegistratieMeldingInstelling> instelling =
                ArgumentCaptor.forClass(RegistratieMeldingInstelling.class);
        verify(instellingen).save(instelling.capture());
        assertEquals("registraties", instelling.getValue().getOnderdeel());
        assertEquals("nieuw@example.com", instelling.getValue().getEmail());
        verify(instellingen).deleteById("douches");
    }
}
