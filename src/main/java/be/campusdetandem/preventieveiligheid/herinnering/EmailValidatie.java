package be.campusdetandem.preventieveiligheid.herinnering;

import jakarta.mail.internet.AddressException;
import jakarta.mail.internet.InternetAddress;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

public final class EmailValidatie {
    private EmailValidatie() {}

    public static String valideer(String email) {
        if (email == null || email.isBlank() || email.length() > 255) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Een geldig e-mailadres is verplicht.");
        }
        try {
            InternetAddress adres = new InternetAddress(email.trim(), true);
            adres.validate();
            if (adres.getPersonal() != null || !adres.getAddress().contains("@")) throw new AddressException();
            return email.trim();
        } catch (AddressException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Een geldig e-mailadres is verplicht.");
        }
    }
}
