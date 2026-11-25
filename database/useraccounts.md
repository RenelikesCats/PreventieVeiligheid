# Startaccounts

Bij een nieuwe, lege database kan de applicatie de startaccounts `david`,
`rene` en `beheerder` aanmaken. Stel daarvoor vóór de eerste start de volgende
omgevingsvariabelen in met unieke, sterke wachtwoorden:

- `APP_BOOTSTRAP_EMPLOYEE_DAVID_PASSWORD`
- `APP_BOOTSTRAP_EMPLOYEE_RENE_PASSWORD`
- `APP_BOOTSTRAP_MANAGER_PASSWORD`

Wachtwoorden worden gehasht opgeslagen. Het resetscript maakt zelf geen accounts
aan. Voor bestaande accounts wijzigen deze variabelen het wachtwoord niet; wijzig
eerder gebruikte wachtwoorden via accountbeheer.
