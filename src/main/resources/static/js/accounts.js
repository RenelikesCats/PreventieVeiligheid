function initialiseerAccountbeheer(huidigeGebruiker) {
    const form = document.getElementById('accountForm');
    const naam = document.getElementById('accountNaam');
    const rol = document.getElementById('accountRol');
    const rolVak = document.getElementById('accountRolVak');
    const wachtwoord = document.getElementById('accountWachtwoord');
    const bericht = document.getElementById('accountBericht');
    const lijst = document.getElementById('accountLijst');
    const opslaan = document.getElementById('accountOpslaan');
    const annuleren = document.getElementById('accountAnnuleren');
    const toevoegen = document.getElementById('accountToevoegen');
    const formulierVak = document.getElementById('accountFormulierVak');
    let bewerktAccount = null;

    function melding(tekst, fout = false) {
        bericht.textContent = tekst;
        bericht.className = `mb-4 p-3 rounded ${fout ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`;
    }

    function resetFormulier() {
        bewerktAccount = null;
        form.reset();
        rol.value = 'MEDEWERKER';
        rolVak.classList.remove('hidden');
        wachtwoord.required = true;
        document.getElementById('accountFormTitel').textContent = 'Gebruiker aanmaken';
        opslaan.textContent = 'Account aanmaken';
        formulierVak.classList.add('hidden');
        toevoegen.setAttribute('aria-expanded', 'false');
    }

    function openFormulier() {
        formulierVak.classList.remove('hidden');
        toevoegen.setAttribute('aria-expanded', 'true');
        naam.focus();
    }

    async function aanvraag(url, opties) {
        const response = await fetch(url, opties);
        if (!response.ok) {
            let bericht = `Aanvraag mislukt (HTTP ${response.status}).`;
            if (response.headers.get('content-type')?.includes('application/json')) {
                const fout = await response.json();
                bericht = fout.message || bericht;
            }
            throw new Error(bericht);
        }
        return response.status === 204 ? null : response.json();
    }

    async function wijziging(url, method, data) {
        const csrf = await haalCsrfToken();
        const headers = { [csrf.headerName]: csrf.token };
        if (data) headers['Content-Type'] = 'application/json';
        return aanvraag(url, { method, headers, body: data ? JSON.stringify(data) : undefined });
    }

    async function laadAccounts() {
        const accounts = await aanvraag('/api/users');
        lijst.replaceChildren();
        for (const account of accounts) {
            const item = document.createElement('li');
            item.className = 'bg-white p-4 rounded-lg shadow-md break-words';
            const titel = document.createElement('p');
            titel.className = 'font-bold';
            titel.textContent = account.naam;
            const rol = document.createElement('p');
            rol.className = 'text-sm text-gray-600';
            rol.textContent = account.role === 'BEHEERDER' ? 'Beheerder' : 'Medewerker';
            const acties = document.createElement('div');
            acties.className = 'flex flex-wrap gap-3 mt-2';
            const bewerken = document.createElement('button');
            bewerken.type = 'button';
            bewerken.className = 'min-h-[44px] bg-blue-600 hover:bg-blue-700 text-white font-semibold px-4 py-2 rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:opacity-50 disabled:cursor-not-allowed';
            bewerken.textContent = 'Bewerken';
            bewerken.addEventListener('click', () => {
                bewerktAccount = account;
                naam.value = account.naam;
                rol.value = account.role;
                rolVak.classList.add('hidden');
                wachtwoord.value = '';
                wachtwoord.required = false;
                document.getElementById('accountFormTitel').textContent = 'Account bewerken';
                opslaan.textContent = 'Wijzigingen opslaan';
                bericht.classList.add('hidden');
                openFormulier();
            });
            acties.appendChild(bewerken);
            if (account.role !== 'BEHEERDER') {
                const verwijderen = document.createElement('button');
                verwijderen.type = 'button';
                verwijderen.className = 'min-h-[44px] bg-red-600 hover:bg-red-700 text-white font-semibold px-4 py-2 rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:opacity-50 disabled:cursor-not-allowed';
                verwijderen.textContent = 'Verwijderen';
                verwijderen.addEventListener('click', async () => {
                    if (!window.confirm(`Account "${account.naam}" verwijderen? De registraties blijven bewaard.`)) return;
                    verwijderen.disabled = true;
                    try {
                        await wijziging(`/api/users/${account.id}`, 'DELETE');
                        if (bewerktAccount?.id === account.id) resetFormulier();
                        try {
                            await laadAccounts();
                            melding('Account verwijderd.');
                        } catch (error) {
                            melding(`Account verwijderd, maar de lijst vernieuwen is niet gelukt: ${error.message}`, true);
                            console.error(error);
                        }
                    } catch (error) {
                        melding(error.message || 'Account verwijderen is niet gelukt.', true);
                        console.error(error);
                    } finally {
                        verwijderen.disabled = false;
                    }
                });
                acties.appendChild(verwijderen);
            }
            item.append(titel, rol, acties);
            lijst.appendChild(item);
        }
    }

    form.addEventListener('submit', async event => {
        event.preventDefault();
        opslaan.disabled = true;
        bericht.classList.add('hidden');
        const account = bewerktAccount;
        const nieuweNaam = naam.value.trim();
        const nieuwWachtwoord = wachtwoord.value;
        const gegevens = { naam: nieuweNaam, wachtwoord: nieuwWachtwoord };
        if (!account) gegevens.role = rol.value;
        try {
            await wijziging(account ? `/api/users/${account.id}` : '/api/users',
                account ? 'PUT' : 'POST', gegevens);
            if (account?.id === huidigeGebruiker.id && (nieuweNaam !== huidigeGebruiker.naam || nieuwWachtwoord)) {
                window.alert('Je account is gewijzigd. Log opnieuw in met je nieuwe gegevens.');
                window.location.assign('/');
                return;
            }
            resetFormulier();
            try {
                await laadAccounts();
                melding(account ? 'Account aangepast.' : 'Gebruiker aangemaakt.');
            } catch (error) {
                melding(`Account opgeslagen, maar de lijst vernieuwen is niet gelukt: ${error.message}`, true);
                console.error(error);
            }
        } catch (error) {
            melding(error.message || 'Account opslaan is niet gelukt.', true);
            console.error(error);
        } finally {
            opslaan.disabled = false;
        }
    });
    naam.addEventListener('input', () => {
        wachtwoord.required = !bewerktAccount || naam.value.trim() !== bewerktAccount.naam;
    });
    toevoegen.addEventListener('click', () => {
        resetFormulier();
        bericht.classList.add('hidden');
        openFormulier();
    });
    annuleren.addEventListener('click', () => {
        resetFormulier();
        toevoegen.focus();
    });
    resetFormulier();
    laadAccounts().catch(error => {
        melding(error.message || 'Accounts ophalen is niet gelukt.', true);
        console.error(error);
    });
}
