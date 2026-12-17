# Startaccounts

Bij een nieuwe, lege database kan de applicatie alleen het startaccount
`beheerder` aanmaken. Stel daarvoor vóór de eerste start de volgende
omgevingsvariabele in met een uniek, sterk wachtwoord:

- `APP_BOOTSTRAP_MANAGER_PASSWORD`

Wachtwoorden worden gehasht opgeslagen. Het resetscript maakt zelf geen accounts
aan. Voor bestaande accounts wijzigt deze variabele het wachtwoord niet; wijzig
eerder gebruikte wachtwoorden via accountbeheer. Een beheerder kan medewerkers
aanmaken via accountbeheer.
