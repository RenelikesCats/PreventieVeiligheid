package be.campusdetandem.preventieveiligheid.registratie;

import jakarta.persistence.*;

@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String naam;

    @Enumerated(EnumType.STRING)
    private Role role;

    // Lege constructor vereist door JPA
    public User() {
    }

    // Constructor voor het makkelijk aanmaken van een referentie (gebruikt in de controller)
    public User(Long id) {
        this.id = id;
    }

    // Getters en Setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getNaam() { return naam; }
    public void setNaam(String naam) { this.naam = naam; }

    public Role getRole() { return role; }
    public void setRole(Role role) { this.role = role; }
}