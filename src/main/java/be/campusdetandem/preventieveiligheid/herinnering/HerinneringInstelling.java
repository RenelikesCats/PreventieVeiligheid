package be.campusdetandem.preventieveiligheid.herinnering;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDateTime;

@Entity
@Table(name = "herinnering_instellingen")
public class HerinneringInstelling {
    @Id
    private String onderdeel;
    private String email;
    private String periode;
    private int startdag;
    private int intervalDagen;
    private int uur;
    private int minuut;
    @Column(name = "laatst_verzonden")
    private LocalDateTime laatstVerzonden;

    protected HerinneringInstelling() {}

    public HerinneringInstelling(String onderdeel) {
        this.onderdeel = onderdeel;
        this.periode = "MAAND";
        this.startdag = 28;
        this.intervalDagen = 1;
        this.uur = 9;
    }

    public String getOnderdeel() { return onderdeel; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getPeriode() { return periode; }
    public void setPeriode(String periode) { this.periode = periode; }
    public int getStartdag() { return startdag; }
    public void setStartdag(int startdag) { this.startdag = startdag; }
    public int getIntervalDagen() { return intervalDagen; }
    public void setIntervalDagen(int intervalDagen) { this.intervalDagen = intervalDagen; }
    public int getUur() { return uur; }
    public void setUur(int uur) { this.uur = uur; }
    public int getMinuut() { return minuut; }
    public void setMinuut(int minuut) { this.minuut = minuut; }
    public LocalDateTime getLaatstVerzonden() { return laatstVerzonden; }
    public void setLaatstVerzonden(LocalDateTime laatstVerzonden) { this.laatstVerzonden = laatstVerzonden; }
}
