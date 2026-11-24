function initialiseerRegistratieMeldingen() {
    const veld = id => document.getElementById(id);
    const form = veld('registratieMeldingForm');
    const opslaan = veld('registratieMeldingOpslaan');
    const verwijderen = veld('registratieMeldingVerwijderen');
    const wijzigen = veld('registratieMeldingWijzigen');
    const annuleren = veld('registratieMeldingAnnuleren');
    const email = veld('registratieMeldingEmail');
    const bericht = veld('registratieMeldingBericht');
    const url = '/api/registratiemeldingen';
    let ingesteld = false;
    let opgeslagenEmail = '';

    function bewerken(waarde) {
        veld('registratieMeldingOntvanger').classList.toggle('hidden', waarde || !ingesteld);
        veld('registratieMeldingEmailVeld').classList.toggle('hidden', !waarde);
        email.disabled = !waarde;
        wijzigen.classList.toggle('hidden', waarde || !ingesteld);
        opslaan.classList.toggle('hidden', !waarde);
        annuleren.classList.toggle('hidden', !waarde || !ingesteld);
        opslaan.textContent = ingesteld ? 'Wijzigingen opslaan' : 'Melding inschakelen';
    }

    function toonBericht(tekst, fout) {
        bericht.textContent = tekst;
        bericht.className = `mb-3 p-3 rounded ${fout ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`;
    }

    function toon(data) {
        ingesteld = data.ingesteld;
        opgeslagenEmail = data.email || '';
        email.value = opgeslagenEmail;
        veld('registratieMeldingEmailTekst').textContent = opgeslagenEmail;
        veld('registratieMeldingStatus').textContent = !ingesteld ? 'Uitgeschakeld' :
            data.mailGeconfigureerd ? 'Ingeschakeld' : 'Ingeschakeld - e-mailconfiguratie ontbreekt';
        bewerken(!ingesteld);
        form.classList.remove('hidden');
    }

    function bezig(waarde, geladen = true) {
        opslaan.disabled = waarde || !geladen;
        verwijderen.disabled = waarde || !geladen || !ingesteld;
        wijzigen.disabled = waarde || !geladen;
        annuleren.disabled = waarde || !geladen;
    }

    async function aanvraag(opties) {
        const response = await fetch(url, opties);
        if (!response.ok) throw new Error(`Aanvraag mislukt (HTTP ${response.status}).`);
        return response.status === 204 ? null : response.json();
    }

    wijzigen.addEventListener('click', () => {
        bericht.classList.add('hidden');
        bewerken(true);
        email.focus();
    });

    annuleren.addEventListener('click', () => {
        email.value = opgeslagenEmail;
        bericht.classList.add('hidden');
        bewerken(false);
        wijzigen.focus();
    });

    form.addEventListener('submit', async event => {
        event.preventDefault();
        bezig(true);
        let opgeslagen = false;
        try {
            const csrf = await haalCsrfToken();
            const data = await aanvraag({ method: 'PUT',
                headers: { 'Content-Type': 'application/json', [csrf.headerName]: csrf.token },
                body: JSON.stringify({ email: email.value.trim() }) });
            toon(data);
            toonBericht('Melding opgeslagen.', false);
            opgeslagen = true;
        } catch (error) {
            toonBericht(error.message || 'Melding opslaan is niet gelukt.', true);
            console.error(error);
        } finally {
            bezig(false);
        }
        if (opgeslagen) wijzigen.focus();
    });

    verwijderen.addEventListener('click', async () => {
        if (!window.confirm('Melding voor nieuwe registraties uitschakelen? Reeds ingeplande e-mails worden nog verstuurd.')) return;
        bezig(true);
        try {
            const csrf = await haalCsrfToken();
            await aanvraag({ method: 'DELETE', headers: { [csrf.headerName]: csrf.token } });
            toon({ ingesteld: false });
            toonBericht('Melding uitgeschakeld.', false);
            email.focus();
        } catch (error) {
            toonBericht(error.message || 'Melding uitschakelen is niet gelukt.', true);
            console.error(error);
        } finally {
            bezig(false);
        }
    });

    aanvraag().then(data => {
        toon(data);
        bezig(false);
    }).catch(error => {
        bezig(false, false);
        veld('registratieMeldingStatus').textContent = 'Status niet beschikbaar';
        toonBericht(`${error.message} Vernieuw de pagina om opnieuw te proberen.`, true);
        console.error(error);
    });
}
