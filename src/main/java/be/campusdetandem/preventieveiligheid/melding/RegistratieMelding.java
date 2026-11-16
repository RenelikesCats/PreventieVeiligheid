package be.campusdetandem.preventieveiligheid.melding;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "registratie_meldingen")
public class RegistratieMelding {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false)
    private String ontvanger;
    @Column(nullable = false)
    private String onderwerp;
    @Column(nullable = false, length = 4000)
    private String inhoud;
    private LocalDateTime volgendePoging;

    protected RegistratieMelding() {}
    public RegistratieMelding(String ontvanger, String onderwerp, String inhoud) {
        this.ontvanger = ontvanger;
        this.onderwerp = onderwerp;
        this.inhoud = inhoud;
    }
    public String getOntvanger() { return ontvanger; }
    public String getOnderwerp() { return onderwerp; }
    public String getInhoud() { return inhoud; }
    public LocalDateTime getVolgendePoging() { return volgendePoging; }
    public void setVolgendePoging(LocalDateTime volgendePoging) { this.volgendePoging = volgendePoging; }
}
