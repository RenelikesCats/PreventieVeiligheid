# Preventie en veiligheid

Webapplicatie voor het registreren en beheren van preventie- en
veiligheidsgegevens op scholen.

## Tech stack

- **Backend:** Java 21, Spring Boot, Spring Security en Spring Data JPA/JDBC.
- **Database:** MySQL.
- **Frontend:** HTML, Tailwind CSS en vanilla JavaScript.
- **Build:** Maven.

## Functionaliteiten

- Doucheregistraties per school, met beheer, historiek en CSV-export.
- Beheer van medewerkers- en beheerdersaccounts met rolgebaseerde toegang.
- Instelbare e-mailherinneringen en meldingen voor registraties.
- Dashboard met toegang tot registraties en beheerfuncties.

## Omgevingsvariabelen vóór het starten

Stel de volgende variabelen in voor het proces waarmee je de applicatie start.

### Verplicht

Zorg dat MySQL draait en dat de database en gebruiker bestaan. Stel deze
variabelen in bij het proces waarmee je de applicatie start:

| Omgevingsvariabele | Waarde |
|---|---|
| `SPRING_DATASOURCE_PASSWORD` | Het wachtwoord van de MySQL-gebruiker. |
| `APP_BOOTSTRAP_MANAGER_PASSWORD` | Een sterk wachtwoord van minstens 8 tekens voor het startaccount `beheerder`. |

### Optioneel

Pas de databaseverbinding aan als je andere waarden gebruikt dan de defaults.
Configureer e-mail alleen als je herinneringen en meldingen wilt versturen.

| Omgevingsvariabele | Waarde |
|---|---|
| `SPRING_DATASOURCE_USERNAME` | MySQL-gebruiker; standaard `root`. |
| `SPRING_DATASOURCE_URL` | JDBC-URL; standaard `jdbc:mysql://localhost/veiligheidsplatform`. |
| `SPRING_MAIL_HOST` | SMTP-server van de mailprovider. |
| `SPRING_MAIL_PORT` | SMTP-poort van de mailprovider. |
| `SPRING_MAIL_USERNAME` | SMTP-gebruikersnaam, indien authenticatie nodig is. |
| `SPRING_MAIL_PASSWORD` | SMTP-wachtwoord of app-wachtwoord, indien authenticatie nodig is. |
| `APP_HERINNERINGEN_AFZENDER` | Afzenderadres voor herinneringen en meldingen. |

Bij een nieuwe, lege database wordt alleen het account `beheerder` aangemaakt.
Een beheerder kan medewerkers daarna aanmaken via accountbeheer. De
variabele `APP_BOOTSTRAP_MANAGER_PASSWORD` wijzigt geen bestaand wachtwoord.
Gebruik eigen waarden en zet echte wachtwoorden nooit in de broncode of in Git.
Zie ook `database/useraccounts.md`.

Zonder mailconfiguratie kan de applicatie wel starten, maar worden er geen
e-mails verstuurd. Authenticatie en STARTTLS staan standaard ingeschakeld in
`application.properties`; pas die instellingen aan de mailprovider aan.

### Instellen in IntelliJ IDEA

1. Open **Run → Edit Configurations** en selecteer de Spring Boot-configuratie.
2. Voeg bij **Environment variables** de benodigde variabelen hierboven toe,
   elk met de waarde voor jouw omgeving. Gebruik de optionele variabelen alleen
   als je de bijbehorende instellingen nodig hebt.
3. Sla de configuratie op en start de applicatie opnieuw. Controleer bij problemen
   de applicatielogs en de MySQL- en SMTP-instellingen.

## Registraties per school

Kies op het dashboard eerst **KA**, **Het Droomschip** of **BS De Tandem**.
De doucheregistratie, het beheeroverzicht en de CSV-download gebruiken die school.
Op de pagina voor doucheregistratie kun je ook rechtstreeks een andere school
kiezen; het formulier en het overzicht worden dan voor die school geopend.
De beheerder kan bij het bewerken een registratie aan een andere school toewijzen;
de wijziging wordt in de historiek bijgehouden. Accounts en e-mailinstellingen
blijven centraal en gebruikers hebben toegang tot alle scholen.
