package be.campusdetandem.preventieveiligheid.registratie;

public enum School {
    KA("KA"),
    HET_DROOMSCHIP("Het Droomschip"),
    BS_DE_TANDEM("BS De Tandem");

    private final String naam;

    School(String naam) {
        this.naam = naam;
    }

    public String getNaam() {
        return naam;
    }
}
