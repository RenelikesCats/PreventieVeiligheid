package be.campusdetandem.preventieveiligheid.logs;

import be.campusdetandem.preventieveiligheid.registratie.User;
import be.campusdetandem.preventieveiligheid.registratie.DoucheRegistratie;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;

import java.time.Instant;
import java.time.LocalDateTime;

@Entity
@Table(name = "audit_logs")
public class AuditLog {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false)
    private Long id;

    @NotNull
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "registratie_id", nullable = false)
    private DoucheRegistratie registratie;

    @NotNull
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "aangepast_door", nullable = false)
    private User aangepastDoor;

    @NotNull
    @Column(name = "aangepast_op", nullable = false)
    private LocalDateTime aangepastOp;

    @NotNull
    @Lob
    @Column(name = "wijziging_details", nullable = false)
    private String wijzigingDetails;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public DoucheRegistratie getRegistratie() {
        return registratie;
    }

    public void setRegistratie(DoucheRegistratie registratie) {
        this.registratie = registratie;
    }

    public User getAangepastDoor() {
        return aangepastDoor;
    }

    public void setAangepastDoor(User aangepastDoor) {
        this.aangepastDoor = aangepastDoor;
    }

    public LocalDateTime getAangepastOp() {
        return aangepastOp;
    }

    public void setAangepastOp(LocalDateTime aangepastOp) {
        this.aangepastOp = aangepastOp;
    }

    public String getWijzigingDetails() {
        return wijzigingDetails;
    }

    public void setWijzigingDetails(String wijzigingDetails) {
        this.wijzigingDetails = wijzigingDetails;
    }

}