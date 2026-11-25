# Preventie en veiligheid

## Omgevingsvariabelen vóór het starten

Stel de volgende variabelen in voor het proces waarmee je de applicatie start.
Gebruik eigen waarden; zet echte wachtwoorden nooit in de broncode of in Git.

### Database

Zorg dat MySQL draait en dat de database en gebruiker bestaan.

| Variabele | Waarde |
|---|---|
| `SPRING_DATASOURCE_PASSWORD` | Het wachtwoord van de MySQL-gebruiker. |
| `SPRING_DATASOURCE_USERNAME` | De MySQL-gebruiker. Optioneel: standaard `root`. |
| `SPRING_DATASOURCE_URL` | De JDBC-URL van de database. Optioneel: standaard `jdbc:mysql://localhost/veiligheidsplatform`. |

### Startaccounts bij een nieuwe database

Het resetscript maakt geen accounts aan. Voor de eerste start met een lege
database stel je voor elk gewenst startaccount een eigen, sterk wachtwoord in:

| Variabele | Account |
|---|---|
| `APP_BOOTSTRAP_MANAGER_PASSWORD` | `beheerder` |
| `APP_BOOTSTRAP_EMPLOYEE_DAVID_PASSWORD` | `david` |
| `APP_BOOTSTRAP_EMPLOYEE_RENE_PASSWORD` | `rene` |

Stel minstens het beheerderswachtwoord in om als beheerder te kunnen inloggen.
De medewerkerswachtwoorden zijn optioneel; accounts zonder ingesteld wachtwoord
worden niet aangemaakt. Een opgegeven wachtwoord moet minstens 8 tekens lang zijn.
Stel de gewenste startaccounts samen in bij de eerste start: zodra er accounts
met een wachtwoord bestaan, worden ontbrekende startaccounts niet automatisch
bijgemaakt. Een beheerder kan daarna medewerkers aanmaken via accountbeheer.

Deze variabelen wijzigen geen bestaande wachtwoorden. Wijzig eerder gebruikte of
uitgelekte wachtwoorden afzonderlijk via accountbeheer. Zie ook
`database/useraccounts.md`.

### Optioneel: e-mail

Alleen nodig voor herinneringen en meldingen per e-mail:

| Variabele | Waarde |
|---|---|
| `SPRING_MAIL_HOST` | De SMTP-server van de mailprovider. |
| `SPRING_MAIL_PORT` | De SMTP-poort van de mailprovider. |
| `SPRING_MAIL_USERNAME` | De SMTP-gebruikersnaam, indien authenticatie nodig is. |
| `SPRING_MAIL_PASSWORD` | Het SMTP-wachtwoord of app-wachtwoord, indien authenticatie nodig is. |
| `APP_HERINNERINGEN_AFZENDER` | Het afzenderadres voor herinneringen en meldingen. |

Zonder mailconfiguratie kan de applicatie wel starten, maar worden er geen
e-mails verstuurd. Authenticatie en STARTTLS staan standaard ingeschakeld in
`application.properties`; pas die instellingen aan de mailprovider aan.

### Instellen in IntelliJ IDEA

1. Open **Run → Edit Configurations** en selecteer de Spring Boot-configuratie.
2. Voeg bij **Environment variables** de benodigde variabelen hierboven toe,
   elk met de waarde voor jouw omgeving.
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

Bestaande registraties krijgen niet automatisch een school. De beheerder vindt
ze via **Oude registraties zonder school** en kan ze daar stuk voor stuk bewerken
en toewijzen. Met `spring.jpa.hibernate.ddl-auto=update` wordt de kolom
automatisch toegevoegd. Bij handmatig schemabeheer voeg je deze toe zonder
gegevens te verwijderen:

```sql
ALTER TABLE douche_registraties ADD COLUMN school VARCHAR(255) NULL;
CREATE INDEX idx_douche_registraties_school_datum ON douche_registraties (school, datum);
```

De toegestane schoolcodes zijn `KA`, `HET_DROOMSCHIP` en `BS_DE_TANDEM`.
Voer het resetscript niet uit om een bestaande database te migreren.

## E-mailherinneringen voor registraties

Stel de optionele e-mailvariabelen hierboven in voordat je herinneringen gebruikt.
De bestaande database wordt met
`spring.jpa.hibernate.ddl-auto=update` uitgebreid met de instellingentabel.
Bij een installatie die schemawijzigingen handmatig beheert, maak je de tabel
`herinnering_instellingen` aan volgens `database/reset-veiligheidsplatform.sql`;
voer het resetscript niet uit op een database waarvan de gegevens behouden moeten blijven.

De beheerder kiest onder **E-mailmeldingen en herinneringen** een beschikbaar registratieonderdeel
en stelt het ontvangstadres en schema ervoor in. Momenteel is alleen de
doucheregistratie beschikbaar. Het overzicht toont per onderdeel of een herinnering
is ingesteld, met de ontvanger, het schema en knoppen om te bewerken of te verwijderen.
Een ingestelde herinnering betekent niet dat al een e-mail is afgeleverd.
Via **Herinnering toevoegen** kies je een onderdeel zonder herinnering;
bestaande herinneringen bewerk of verwijder je vanuit het overzicht.
Bij verwijderen worden het
adres, schema en de verzendstatus van het gekozen onderdeel verwijderd; eerder
verstuurde e-mails en registraties blijven behouden. Zolang geen adres is opgeslagen worden geen
mails verstuurd. De standaard is vanaf de 28e dagelijks om 09:00 uur.
Nieuwe registratieonderdelen moeten in de applicatie worden toegevoegd, met
hun eigen controle op ontbrekende registraties en verwerking door de planner;
alleen een keuze toevoegen activeert nog geen herinneringen.
De controle gebruikt de lokale tijd en tijdzone van de server en kijkt elke
vijf minuten of er in de huidige kalendermaand een registratie bestaat,
ongeacht wie die heeft ingevuld of voor welke school. Eén registratie voor
om het even welke school (ook een oude registratie zonder school) voorkomt dus
de centrale herinnering; er is geen afzonderlijke herinnering per school.
Het schema herbegint iedere week of maand;
gemiste momenten worden bij een volgende controle binnen die periode ingehaald.
Bij een verzendfout wordt die gelogd en opnieuw geprobeerd. De applicatie moet
blijven draaien om herinneringen te versturen. SMTP-acceptatie garandeert geen
uiteindelijke aflevering. Meerdere instanties gebruiken een databasevergrendeling
om gelijktijdige verzending te voorkomen; bij een storing tussen SMTP-acceptatie
en het opslaan van de verzendstatus kan een dubbele e-mail voorkomen.

## Meldingen bij nieuwe doucheregistraties

De beheerder kan op dezelfde pagina onder **Melding bij een nieuwe registratie**
afzonderlijk een ontvanger instellen voor nieuwe doucheregistraties. Dit staat los
van de herinnering bij een ontbrekende registratie: beide instellingen hebben een
eigen ontvanger en kunnen onafhankelijk worden in- of uitgeschakeld. De melding is
standaard uitgeschakeld. De twee onderdelen op de pagina kunnen worden open- en
dichtgeklapt; herinneringen bij ontbrekende registraties zijn eerst ingeklapt.
Bij een ingeschakelde melding staat het adres als tekst; via **Wijzigen** kan het
worden aangepast. Voor elke nieuwe registratie van een
medewerker wordt een e-mail ingepland met school, datum, medewerker en temperaturen.
De mail gebruikt dezelfde SMTP-configuratie en hetzelfde afzenderadres.

De registratie en de melding worden samen opgeslagen. De applicatie probeert
openstaande meldingen elke minuut te versturen en probeert een mislukte melding
na vijf minuten opnieuw, zonder andere meldingen tegen te houden;
controleer de applicatielogs als een melding uitblijft. Na uitschakelen blijven
eerder ingeplande meldingen in de wachtrij staan. Het ontvangstadres wordt op het
moment van registratie vastgelegd. Na acceptatie door SMTP wordt een melding uit
de wachtrij verwijderd. Bij een storing tussen acceptatie en het verwijderen kan
een dubbele e-mail ontstaan. SMTP-acceptatie garandeert geen aflevering.
De applicatie moet draaien om meldingen te versturen. Handmatig beheerde databases
hebben de tabellen `registratie_melding_instellingen` en `registratie_meldingen`
nodig zoals beschreven in het resetscript; voer dat script niet uit op bestaande data.
