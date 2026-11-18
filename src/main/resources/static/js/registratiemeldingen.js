function initialiseerRegistratieMeldingen() {
    const veld = id => document.getElementById(id);
    const form = veld('registratieMeldingForm');
    const opslaan = veld('registratieMeldingOpslaan');
    const verwijderen = veld('registratieMeldingVerwijderen');
    const bericht = veld('registratieMeldingBericht');
    const url = '/api/registratiemeldingen/douches';
    let ingesteld = false;

    function toonBericht(tekst, fout) {
        bericht.textContent = tekst;
        bericht.className = `mb-3 p-3 rounded ${fout ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`;
    }

    function toon(data) {
        ingesteld = data.ingesteld;
        veld('registratieMeldingEmail').value = data.email || '';
        veld('registratieMeldingStatus').textContent = !ingesteld ? 'Uitgeschakeld' :
            data.mailGeconfigureerd ? 'Ingeschakeld' : 'Ingeschakeld - e-mailconfiguratie ontbreekt';
    }

    function bezig(waarde, geladen = true) {
        opslaan.disabled = waarde || !geladen;
        verwijderen.disabled = waarde || !geladen || !ingesteld;
    }

    async function aanvraag(opties) {
        const response = await fetch(url, opties);
        if (!response.ok) throw new Error(`Aanvraag mislukt (HTTP ${response.status}).`);
        return response.status === 204 ? null : response.json();
    }

    form.addEventListener('submit', async event => {
        event.preventDefault();
        bezig(true);
        try {
            const csrf = await haalCsrfToken();
            const data = await aanvraag({ method: 'PUT',
                headers: { 'Content-Type': 'application/json', [csrf.headerName]: csrf.token },
                body: JSON.stringify({ email: veld('registratieMeldingEmail').value.trim() }) });
            toon(data);
            toonBericht('Melding opgeslagen.', false);
        } catch (error) {
            toonBericht(error.message || 'Melding opslaan is niet gelukt.', true);
            console.error(error);
        } finally {
            bezig(false);
        }
    });

    verwijderen.addEventListener('click', async () => {
        if (!window.confirm('Melding voor nieuwe doucheregistraties uitschakelen? Reeds ingeplande e-mails worden nog verstuurd.')) return;
        bezig(true);
        try {
            const csrf = await haalCsrfToken();
            await aanvraag({ method: 'DELETE', headers: { [csrf.headerName]: csrf.token } });
            toon({ ingesteld: false });
            toonBericht('Melding uitgeschakeld.', false);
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
