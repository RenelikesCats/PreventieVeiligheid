function initialiseerHerinneringen() {
    const form = document.getElementById('herinneringForm');
    const periode = document.getElementById('herinneringPeriode');
    const bericht = document.getElementById('herinneringBericht');
    const opslaan = document.getElementById('herinneringOpslaan');
    const verwijderen = document.getElementById('herinneringVerwijderen');
    const onderdeel = document.getElementById('herinneringOnderdeel');
    const veld = id => document.getElementById(id);
    let onderdelen = [];
    let ingesteld = false;

    function toonBericht(tekst, fout) {
        bericht.textContent = tekst;
        bericht.className = `mb-4 p-3 rounded ${fout ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`;
    }

    function wisselPeriode() {
        const week = periode.value === 'WEEK';
        veld('weekDagVak').classList.toggle('hidden', !week);
        veld('maandDagVak').classList.toggle('hidden', week);
        veld('maandDag').required = !week;
        veld('intervalDagen').max = week ? 7 : 31;
    }

    function toonInstelling(data) {
        const instelling = data.instelling;
        ingesteld = data.ingesteld;
        veld('herinneringEmail').value = instelling.email || '';
        periode.value = instelling.periode;
        if (instelling.periode === 'WEEK') veld('weekDag').value = instelling.startdag;
        else veld('maandDag').value = instelling.startdag;
        veld('intervalDagen').value = instelling.intervalDagen;
        veld('herinneringTijd').value = `${String(instelling.uur).padStart(2, '0')}:${String(instelling.minuut).padStart(2, '0')}`;
        veld('smtpBericht').classList.toggle('hidden', data.mailGeconfigureerd);
        wisselPeriode();
    }

    async function aanvraag(url, opties) {
        const response = await fetch(url, opties);
        if (!response.ok) throw new Error(`Instellingen verwerken mislukt (HTTP ${response.status}).`);
        return response.status === 204 ? null : response.json();
    }

    function urlVoorOnderdeel() {
        return `/api/herinneringen/${encodeURIComponent(onderdeel.value)}`;
    }

    function bezig(waarde, geladen = true) {
        onderdeel.disabled = waarde || onderdelen.length === 0;
        opslaan.disabled = waarde || !geladen;
        verwijderen.disabled = waarde || !geladen || !ingesteld;
    }

    async function laadInstelling(naVerwijderen = false) {
        bezig(true);
        ingesteld = false;
        veld('onderdeelUitleg').textContent = onderdelen.find(item => item.id === onderdeel.value)?.uitleg || '';
        try {
            toonInstelling(await aanvraag(urlVoorOnderdeel()));
            bezig(false);
        } catch (error) {
            bezig(false, false);
            const prefix = naVerwijderen ? 'Herinnering verwijderd, maar instellingen opnieuw laden is mislukt. ' : '';
            toonBericht(`${prefix}${error.message} Vernieuw de pagina om opnieuw te proberen.`, true);
            console.error(error);
        }
    }

    periode.addEventListener('change', wisselPeriode);
    onderdeel.addEventListener('change', () => {
        bericht.classList.add('hidden');
        laadInstelling();
    });
    form.addEventListener('submit', async event => {
        event.preventDefault();
        bezig(true);
        try {
            const csrf = await haalCsrfToken();
            const [uur, minuut] = veld('herinneringTijd').value.split(':').map(Number);
            const data = await aanvraag(urlVoorOnderdeel(), {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', [csrf.headerName]: csrf.token },
                body: JSON.stringify({
                    email: veld('herinneringEmail').value.trim(), periode: periode.value,
                    startdag: Number(veld(periode.value === 'WEEK' ? 'weekDag' : 'maandDag').value),
                    intervalDagen: Number(veld('intervalDagen').value), uur, minuut
                })
            });
            toonInstelling(data);
            toonBericht('Instellingen opgeslagen.', false);
        } catch (error) {
            toonBericht(error.message || 'Instellingen opslaan is niet gelukt.', true);
            console.error(error);
        } finally {
            bezig(false);
        }
    });

    verwijderen.addEventListener('click', async () => {
        const naam = onderdelen.find(item => item.id === onderdeel.value)?.naam || onderdeel.value;
        if (!window.confirm(`Herinnering voor ${naam} verwijderen? Er worden dan geen herinneringen meer voor dit onderdeel verstuurd.`)) return;
        bezig(true);
        try {
            const csrf = await haalCsrfToken();
            await aanvraag(urlVoorOnderdeel(), { method: 'DELETE', headers: { [csrf.headerName]: csrf.token } });
        } catch (error) {
            toonBericht(error.message || 'Herinnering verwijderen is niet gelukt.', true);
            console.error(error);
            bezig(false);
            return;
        }
        await laadInstelling(true);
        if (!opslaan.disabled) toonBericht('Herinnering verwijderd.', false);
    });

    bezig(true);
    aanvraag('/api/herinneringen/onderdelen').then(async data => {
        onderdelen = data;
        onderdeel.replaceChildren();
        for (const item of onderdelen) {
            const optie = document.createElement('option');
            optie.value = item.id;
            optie.textContent = item.naam;
            onderdeel.appendChild(optie);
        }
        if (!onderdelen.length) throw new Error('Geen registratieonderdelen beschikbaar.');
        onderdeel.value = onderdelen[0].id;
        await laadInstelling();
    }).catch(error => {
        bezig(false, false);
        toonBericht(error.message || 'Registratieonderdelen ophalen is niet gelukt.', true);
        console.error(error);
    });
}
