package be.campusdetandem.preventieveiligheid.registratie;

import be.campusdetandem.preventieveiligheid.user.User;
import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "douche_registraties")
public class DoucheRegistratie {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private LocalDateTime datum;
    @Column(name = "temperatuur_heen")
    private BigDecimal temperatuurHeen;

    @Column(name = "temperatuur_terug")
    private BigDecimal temperatuurTerug;

    @Enumerated(EnumType.STRING)
    @Column(name = "school")
    private School school;

    @ManyToOne
    @JoinColumn(name = "ingevuld_door")
    private User ingevuldDoor;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public LocalDateTime getDatum() { return datum; }
    public void setDatum(LocalDateTime datum) { this.datum = datum; }

    public BigDecimal getTemperatuurHeen() { return temperatuurHeen; }
    public void setTemperatuurHeen(BigDecimal temperatuurHeen) { this.temperatuurHeen = temperatuurHeen; }

    public BigDecimal getTemperatuurTerug() { return temperatuurTerug; }
    public void setTemperatuurTerug(BigDecimal temperatuurTerug) { this.temperatuurTerug = temperatuurTerug; }

    public School getSchool() { return school; }
    public void setSchool(School school) { this.school = school; }

    public User getIngevuldDoor() { return ingevuldDoor; }
    public void setIngevuldDoor(User ingevuldDoor) { this.ingevuldDoor = ingevuldDoor; }
}