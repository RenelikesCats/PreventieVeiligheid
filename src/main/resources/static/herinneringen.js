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
    const overzichten = new Map();
    let laden = true;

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

    function urlVoor(id) {
        return `/api/herinneringen/${encodeURIComponent(id)}`;
    }

    function tekstElement(tag, tekst, className) {
        const element = document.createElement(tag);
        element.textContent = tekst;
        element.className = className;
        return element;
    }

    function schemaTekst(instelling) {
        const dagen = ['maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag', 'zondag'];
        const start = instelling.periode === 'WEEK'
            ? `Vanaf ${dagen[instelling.startdag - 1]} van elke week`
            : `Vanaf dag ${instelling.startdag} van elke maand`;
        const tijd = `${String(instelling.uur).padStart(2, '0')}:${String(instelling.minuut).padStart(2, '0')}`;
        return `${start}, om ${tijd}; daarna om de ${instelling.intervalDagen} ${instelling.intervalDagen === 1 ? 'dag' : 'dagen'}.`;
    }

    function tekenOverzicht() {
        const lijst = veld('herinneringOverzicht');
        lijst.replaceChildren();
        let aantal = 0;
        let fouten = 0;
        for (const item of onderdelen) {
            const data = overzichten.get(item.id);
            const kaart = document.createElement('li');
            kaart.className = 'bg-white p-4 sm:p-5 rounded-lg shadow-md break-words';
            const titel = tekstElement('h4', item.naam, 'text-lg font-bold');
            kaart.appendChild(titel);
            if (!data) {
                fouten++;
                kaart.appendChild(tekstElement('p', 'Status niet beschikbaar. Vernieuw de pagina om opnieuw te proberen.', 'mt-2 text-red-700'));
            } else if (!data.ingesteld) {
                kaart.appendChild(tekstElement('p', 'Geen herinnering ingesteld', 'mt-2 font-semibold text-gray-600'));
            } else {
                aantal++;
                kaart.appendChild(tekstElement('p', data.mailGeconfigureerd ? 'Herinnering ingesteld' : 'Ingesteld - e-mailconfiguratie ontbreekt',
                    data.mailGeconfigureerd ? 'mt-2 font-semibold text-green-700' : 'mt-2 font-semibold text-yellow-800'));
                kaart.appendChild(tekstElement('p', `Ontvanger: ${data.instelling.email}`, 'mt-2 text-gray-700'));
                kaart.appendChild(tekstElement('p', schemaTekst(data.instelling), 'mt-1 text-gray-700'));
            }
            if (data) {
                const acties = document.createElement('div');
                acties.className = 'mt-3 flex flex-wrap gap-3';
                const bewerken = tekstElement('button', data.ingesteld ? 'Bewerken' : 'Herinnering instellen', 'min-h-[44px] text-blue-700 underline');
                bewerken.type = 'button';
                bewerken.disabled = laden;
                bewerken.setAttribute('aria-label', `${data.ingesteld ? 'Herinnering bewerken' : 'Herinnering instellen'} voor ${item.naam}`);
                bewerken.addEventListener('click', () => {
                    onderdeel.value = item.id;
                    bericht.classList.add('hidden');
                    laadInstelling().then(() => veld('herinneringEmail').focus());
                });
                acties.appendChild(bewerken);
                if (data.ingesteld) {
                    const knop = tekstElement('button', 'Verwijderen', 'min-h-[44px] text-red-700 underline');
                    knop.type = 'button';
                    knop.disabled = laden;
                    knop.setAttribute('aria-label', `Herinnering verwijderen voor ${item.naam}`);
                    knop.addEventListener('click', () => verwijderHerinnering(item.id));
                    acties.appendChild(knop);
                }
                kaart.appendChild(acties);
            }
            lijst.appendChild(kaart);
        }
        veld('overzichtStatus').textContent = laden ? 'Herinneringen laden...' :
            `${aantal} ${aantal === 1 ? 'herinnering ingesteld' : 'herinneringen ingesteld'}.${fouten ? ` Voor ${fouten} ${fouten === 1 ? 'registratie kon de status' : 'registraties konden de statussen'} niet worden opgehaald.` : ''}`;
    }

    async function aanvraag(url, opties) {
        const response = await fetch(url, opties);
        if (!response.ok) throw new Error(`Instellingen verwerken mislukt (HTTP ${response.status}).`);
        return response.status === 204 ? null : response.json();
    }

    function urlVoorOnderdeel() {
        return urlVoor(onderdeel.value);
    }

    function bezig(waarde, geladen = true) {
        laden = waarde;
        onderdeel.disabled = waarde || onderdelen.length === 0;
        opslaan.disabled = waarde || !geladen;
        verwijderen.disabled = waarde || !geladen || !ingesteld;
        tekenOverzicht();
    }

    async function laadInstelling(naVerwijderen = false) {
        bezig(true);
        ingesteld = false;
        veld('onderdeelUitleg').textContent = onderdelen.find(item => item.id === onderdeel.value)?.uitleg || '';
        try {
            const data = await aanvraag(urlVoorOnderdeel());
            overzichten.set(onderdeel.value, data);
            toonInstelling(data);
            bezig(false);
        } catch (error) {
            overzichten.delete(onderdeel.value);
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
            overzichten.set(onderdeel.value, data);
            toonInstelling(data);
            toonBericht('Instellingen opgeslagen.', false);
        } catch (error) {
            toonBericht(error.message || 'Instellingen opslaan is niet gelukt.', true);
            console.error(error);
        } finally {
            bezig(false);
        }
    });

    async function verwijderHerinnering(id) {
        const naam = onderdelen.find(item => item.id === id)?.naam || id;
        if (!window.confirm(`Herinnering voor ${naam} verwijderen? Er worden dan geen herinneringen meer voor dit onderdeel verstuurd.`)) return;
        bezig(true);
        try {
            const csrf = await haalCsrfToken();
            await aanvraag(urlVoor(id), { method: 'DELETE', headers: { [csrf.headerName]: csrf.token } });
        } catch (error) {
            toonBericht(error.message || 'Herinnering verwijderen is niet gelukt.', true);
            console.error(error);
            bezig(false);
            return;
        }
        const vorige = overzichten.get(id);
        overzichten.set(id, { ...vorige, ingesteld: false });
        if (id === onderdeel.value) {
            await laadInstelling(true);
            if (!opslaan.disabled) toonBericht('Herinnering verwijderd.', false);
        } else {
            bezig(false);
            toonBericht('Herinnering verwijderd.', false);
        }
    }
    verwijderen.addEventListener('click', () => verwijderHerinnering(onderdeel.value));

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
        const resultaten = await Promise.allSettled(onderdelen.map(item => aanvraag(urlVoor(item.id))));
        resultaten.forEach((resultaat, index) => {
            if (resultaat.status === 'fulfilled') overzichten.set(onderdelen[index].id, resultaat.value);
            else console.error(resultaat.reason);
        });
        const geselecteerd = overzichten.get(onderdeel.value);
        if (geselecteerd) {
            veld('onderdeelUitleg').textContent = onderdelen[0].uitleg;
            toonInstelling(geselecteerd);
            bezig(false);
        } else {
            bezig(false, false);
            toonBericht('Instellingen ophalen is niet gelukt. Vernieuw de pagina om opnieuw te proberen.', true);
        }
    }).catch(error => {
        bezig(false, false);
        toonBericht(error.message || 'Registratieonderdelen ophalen is niet gelukt.', true);
        console.error(error);
    });
}
