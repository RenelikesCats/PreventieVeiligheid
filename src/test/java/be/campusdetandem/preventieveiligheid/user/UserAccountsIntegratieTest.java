package be.campusdetandem.preventieveiligheid.user;

import be.campusdetandem.preventieveiligheid.registratie.DoucheRegistratie;
import be.campusdetandem.preventieveiligheid.registratie.DoucheRegistratieRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;
import java.time.LocalDateTime;
import java.math.BigDecimal;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
@TestPropertySource(properties = {
        "spring.jpa.hibernate.ddl-auto=none",
        "app.bootstrap.employee.david.password=",
        "app.bootstrap.employee.rene.password=",
        "app.bootstrap.manager.password="
})
class UserAccountsIntegratieTest {
    @Autowired MockMvc mvc;
    @Autowired UserRepository users;
    @Autowired PasswordEncoder encoder;
    @Autowired DoucheRegistratieRepository registraties;
    private User admin;
    private User medewerker;

    @BeforeEach
    void setup() {
        admin = maakUser(Role.BEHEERDER);
        medewerker = maakUser(Role.MEDEWERKER);
    }

    private User maakUser(Role role) {
        User user = new User();
        user.setNaam("test-" + UUID.randomUUID());
        user.setRole(role);
        user.setPasswordHash(encoder.encode("wachtwoord123"));
        return users.saveAndFlush(user);
    }

    private MockHttpSession login(User user) throws Exception {
        return (MockHttpSession) mvc.perform(post("/api/auth/login").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + user.getNaam() + "\",\"password\":\"wachtwoord123\"}"))
                .andExpect(status().isOk()).andReturn().getRequest().getSession(false);
    }

    @Test
    void alleenBeheerderKanAccountsBeherenEnCsrfIsVerplicht() throws Exception {
        MockHttpSession medewerkerSessie = login(medewerker);
        MockHttpSession adminSessie = login(admin);
        mvc.perform(get("/api/users")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/users").session(medewerkerSessie)).andExpect(status().isForbidden());
        mvc.perform(post("/api/users").session(medewerkerSessie).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"naam\":\"nieuw\",\"wachtwoord\":\"wachtwoord123\"}"))
                .andExpect(status().isForbidden());
        mvc.perform(put("/api/users/" + medewerker.getId()).session(medewerkerSessie).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"naam\":\"nieuw\",\"wachtwoord\":\"wachtwoord123\"}"))
                .andExpect(status().isForbidden());
        mvc.perform(delete("/api/users/" + medewerker.getId()).session(medewerkerSessie).with(csrf()))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/users").session(adminSessie)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"naam\":\"nieuw\",\"wachtwoord\":\"wachtwoord123\"}"))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/users").session(adminSessie)).andExpect(status().isOk())
                .andExpect(content().string(containsString(medewerker.getNaam())))
                .andExpect(content().string(org.hamcrest.Matchers.not(containsString("passwordHash"))));
    }

    @Test
    void aanmakenWijzigenEnVerwijderenBlokkerenOudeSessies() throws Exception {
        MockHttpSession adminSessie = login(admin);
        MockHttpSession oudeSessie = login(medewerker);
        String naam = "nieuw-" + UUID.randomUUID();
        mvc.perform(post("/api/users").session(adminSessie).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"naam\":\"" + naam + "\",\"wachtwoord\":\"wachtwoord123\",\"role\":\"BEHEERDER\"}"))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.role").value("MEDEWERKER"));
        org.junit.jupiter.api.Assertions.assertTrue(encoder.matches("wachtwoord123",
                users.findByNaamIgnoreCase(naam).orElseThrow().getPasswordHash()));
        mvc.perform(post("/api/users").session(adminSessie).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"naam\":\"" + naam.toUpperCase() + "\",\"wachtwoord\":\"wachtwoord123\"}"))
                .andExpect(status().isConflict());
        mvc.perform(post("/api/users").session(adminSessie).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"naam\":\"kort\",\"wachtwoord\":\"kort\"}"))
                .andExpect(status().isBadRequest());
        mvc.perform(put("/api/users/" + medewerker.getId()).session(adminSessie).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"naam\":\"" + medewerker.getNaam() + "\",\"wachtwoord\":\"nieuwWachtwoord123\"}"))
                .andExpect(status().isOk());
        mvc.perform(get("/api/auth/me").session(oudeSessie)).andExpect(status().isUnauthorized());
        MockHttpSession nieuweSessie = (MockHttpSession) mvc.perform(post("/api/auth/login").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + medewerker.getNaam() + "\",\"password\":\"nieuwWachtwoord123\"}"))
                .andExpect(status().isOk()).andReturn().getRequest().getSession(false);
        DoucheRegistratie registratie = new DoucheRegistratie();
        registratie.setDatum(LocalDateTime.now());
        registratie.setIngevuldDoor(medewerker);
        registratie.setTemperatuurHeen(new BigDecimal("60"));
        registratie.setTemperatuurTerug(new BigDecimal("55"));
        registraties.saveAndFlush(registratie);
        mvc.perform(delete("/api/users/" + medewerker.getId()).session(adminSessie).with(csrf()))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/auth/me").session(nieuweSessie)).andExpect(status().isUnauthorized());
        org.junit.jupiter.api.Assertions.assertEquals(medewerker.getId(),
                registraties.findById(registratie.getId()).orElseThrow().getIngevuldDoor().getId());
        mvc.perform(post("/api/users").session(adminSessie).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"naam\":\"" + medewerker.getNaam() + "\",\"wachtwoord\":\"wachtwoord123\"}"))
                .andExpect(status().isConflict());
        mvc.perform(post("/api/auth/login").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + medewerker.getNaam() + "\",\"password\":\"nieuwWachtwoord123\"}"))
                .andExpect(status().isUnauthorized());
        mvc.perform(delete("/api/users/" + admin.getId()).session(adminSessie).with(csrf()))
                .andExpect(status().isConflict());
    }

    @Test
    void wijzigenVanEigenNaamMeldtBeheerderAf() throws Exception {
        MockHttpSession sessie = login(admin);
        String nieuweNaam = "gewijzigd-" + UUID.randomUUID();
        mvc.perform(put("/api/users/" + admin.getId()).session(sessie).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"naam\":\"" + nieuweNaam + "\",\"wachtwoord\":\"\"}"))
                .andExpect(status().isBadRequest());
        mvc.perform(put("/api/users/" + admin.getId()).session(sessie).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"naam\":\"" + nieuweNaam + "\",\"wachtwoord\":\"nieuwWachtwoord123\"}"))
                .andExpect(status().isOk());
        org.junit.jupiter.api.Assertions.assertTrue(sessie.isInvalid());
    }
}
