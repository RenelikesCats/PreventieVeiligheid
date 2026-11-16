# Preventie en veiligheid

## E-mailherinneringen voor registraties

Stel voor de draaiende applicatie `SPRING_MAIL_HOST`, `SPRING_MAIL_PORT`,
`SPRING_MAIL_USERNAME`, `SPRING_MAIL_PASSWORD` en `APP_HERINNERINGEN_AFZENDER`
in via de omgeving. Configureer indien nodig SMTP-authenticatie en STARTTLS,
volgens de vereisten van de mailprovider, bijvoorbeeld met de volgende
applicatie-eigenschappen:

```properties
spring.mail.properties[mail.smtp.auth]=true
spring.mail.properties[mail.smtp.starttls.enable]=true
```

Bewaar wachtwoorden niet in de broncode. De bestaande database wordt met
`spring.jpa.hibernate.ddl-auto=update` uitgebreid met de instellingentabel.
Bij een installatie die schemawijzigingen handmatig beheert, maak je de tabel
`herinnering_instellingen` aan volgens `database/reset-veiligheidsplatform.sql`;
voer het resetscript niet uit op een database waarvan de gegevens behouden moeten blijven.

De beheerder kiest onder **E-mailherinneringen** een beschikbaar registratieonderdeel
en stelt het ontvangstadres en schema ervoor in. Momenteel is alleen de
doucheregistratie beschikbaar. Het overzicht toont per onderdeel of een herinnering
is ingesteld, met de ontvanger, het schema en knoppen om te bewerken of te verwijderen.
Een ingestelde herinnering betekent niet dat al een e-mail is afgeleverd.
Met **Herinnering verwijderen** worden het
adres, schema en de verzendstatus van het gekozen onderdeel verwijderd; eerder
verstuurde e-mails en registraties blijven behouden. Zolang geen adres is opgeslagen worden geen
mails verstuurd. De standaard is vanaf de 28e dagelijks om 09:00 uur.
Nieuwe registratieonderdelen moeten in de applicatie worden toegevoegd, met
hun eigen controle op ontbrekende registraties en verwerking door de planner;
alleen een keuze toevoegen activeert nog geen herinneringen.
De controle gebruikt de lokale tijd en tijdzone van de server en kijkt elke
vijf minuten of er in de huidige kalendermaand een registratie bestaat,
ongeacht wie die heeft ingevuld. Het schema herbegint iedere week of maand;
gemiste momenten worden bij een volgende controle binnen die periode ingehaald.
Bij een verzendfout wordt die gelogd en opnieuw geprobeerd. De applicatie moet
blijven draaien om herinneringen te versturen. SMTP-acceptatie garandeert geen
uiteindelijke aflevering. Meerdere instanties gebruiken een databasevergrendeling
om gelijktijdige verzending te voorkomen; bij een storing tussen SMTP-acceptatie
en het opslaan van de verzendstatus kan een dubbele e-mail voorkomen.
