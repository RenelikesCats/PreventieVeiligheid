package be.campusdetandem.preventieveiligheid.melding;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "registratie_melding_instellingen")
public class RegistratieMeldingInstelling {
    @Id
    private String onderdeel;
    private String email;

    protected RegistratieMeldingInstelling() {}
    public RegistratieMeldingInstelling(String onderdeel, String email) {
        this.onderdeel = onderdeel;
        this.email = email;
    }
    public String getOnderdeel() { return onderdeel; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
}
