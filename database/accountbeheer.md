# Gebruikersaccounts beheren

Een aangemelde beheerder vindt **Gebruikersaccounts beheren** op het dashboard.
Daar kunnen medewerkers worden aangemaakt, hun gebruikersnaam of wachtwoord worden
gewijzigd en accounts worden verwijderd. Nieuwe accounts zijn altijd medewerkers;
het bestaande beheerdersaccount kan worden aangepast, maar niet worden verwijderd.
Het formulier voor een nieuw account is standaard verborgen en opent via
**Medewerker aanmaken**. Via **Bewerken** bij een account opent hetzelfde formulier
voor die gebruiker; **Annuleren** sluit het formulier.

Een wachtwoord moet minstens 8 tekens en maximaal 72 UTF-8 bytes bevatten.
Laat het wachtwoord leeg bij het bewerken om het bestaande wachtwoord te behouden.
Bij een nieuwe gebruikersnaam is ook een nieuw wachtwoord verplicht.
Na een wijziging van de gebruikersnaam of het wachtwoord moet de betrokken gebruiker
opnieuw inloggen.

Verwijderen deactiveert een medewerker in plaats van registraties of historiek te
wissen. De oude gebruikersnaam blijft gereserveerd. De gegevens zijn dus geen
volledige verwijdering van de persoonsgegevens.

De bootstrapinstellingen zijn bedoeld voor de eerste inrichting en maken geen
ontbrekende startaccounts opnieuw aan als er al ingerichte accounts bestaan.
Het resetscript in deze map verwijdert **alle** gegevens en maakt de startaccounts
opnieuw aan; gebruik dit alleen wanneer een volledige reset gewenst is.
