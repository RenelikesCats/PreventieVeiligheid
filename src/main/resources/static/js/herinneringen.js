function initialiseerHerinneringen() {
    const form = document.getElementById('herinneringForm');
    const periode = document.getElementById('herinneringPeriode');
    const bericht = document.getElementById('herinneringBericht');
    const opslaan = document.getElementById('herinneringOpslaan');
    const toevoegen = document.getElementById('herinneringToevoegen');
    const annuleren = document.getElementById('herinneringAnnuleren');
    const onderdeel = document.getElementById('herinneringOnderdeel');
    const veld = id => document.getElementById(id);
    let onderdelen = [];
    let modus = 'toevoegen';
    const overzichten = new Map();
    let laden = true;

    function sluitFormulier() {
        veld('herinneringInstellingen').classList.add('hidden');
        toevoegen.setAttribute('aria-expanded', 'false');
    }

    async function openFormulier(id, bewerken) {
        modus = bewerken ? 'bewerken' : 'toevoegen';
        const keuzes = bewerken ? onderdelen.filter(item => item.id === id) :
            onderdelen.filter(item => overzichten.get(item.id)?.ingesteld === false);
        onderdeel.replaceChildren();
        for (const item of keuzes) {
            const optie = document.createElement('option');
            optie.value = item.id;
            optie.textContent = item.naam;
            onderdeel.appendChild(optie);
        }
        if (!bewerken) {
            const binnenkort = document.createElement('option');
            binnenkort.value = '';
            binnenkort.textContent = 'Temperatuur koelkast/diepvries (binnenkort beschikbaar)';
            binnenkort.disabled = true;
            onderdeel.appendChild(binnenkort);
        }
        onderdeel.value = id;
        veld('instellingenTitel').textContent = bewerken ? 'Herinnering bewerken' : 'Herinnering toevoegen';
        opslaan.textContent = bewerken ? 'Wijzigingen opslaan' : 'Herinnering toevoegen';
        bericht.classList.add('hidden');
        veld('herinneringInstellingen').classList.remove('hidden');
        toevoegen.setAttribute('aria-expanded', 'true');
        await laadInstelling();
        if (!opslaan.disabled) veld('herinneringEmail').focus();
    }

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
            if (data?.ingesteld === false) continue;
            const kaart = document.createElement('li');
            kaart.className = 'bg-white p-4 sm:p-5 rounded-lg shadow-md break-words';
            const titel = tekstElement('h5', item.naam, 'text-lg font-bold');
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
                const bewerken = tekstElement('button', data.ingesteld ? 'Bewerken' : 'Herinnering instellen', 'min-h-[44px] bg-blue-600 hover:bg-blue-700 text-white font-semibold px-4 py-2 rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:opacity-50 disabled:cursor-not-allowed');
                bewerken.type = 'button';
                bewerken.disabled = laden;
                bewerken.setAttribute('aria-label', `${data.ingesteld ? 'Herinnering bewerken' : 'Herinnering instellen'} voor ${item.naam}`);
                bewerken.addEventListener('click', () => openFormulier(item.id, data.ingesteld));
                acties.appendChild(bewerken);
                if (data.ingesteld) {
                    const knop = tekstElement('button', 'Verwijderen', 'min-h-[44px] bg-red-600 hover:bg-red-700 text-white font-semibold px-4 py-2 rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:opacity-50 disabled:cursor-not-allowed');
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
            (aantal || fouten ? `${aantal} ${aantal === 1 ? 'herinnering ingesteld' : 'herinneringen ingesteld'}.${fouten ? ` Voor ${fouten} ${fouten === 1 ? 'registratie kon de status' : 'registraties konden de statussen'} niet worden opgehaald.` : ''}` : '');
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
        const beschikbare = onderdelen.filter(item => overzichten.get(item.id)?.ingesteld === false);
        onderdeel.disabled = waarde || modus === 'bewerken' || onderdeel.children.length === 0;
        toevoegen.disabled = waarde || onderdelen.length === 0;
        veld('herinneringToevoegenStatus').className = 'mt-2 text-sm text-gray-700';
        veld('herinneringToevoegenStatus').textContent = !waarde && onderdelen.length && beschikbare.length === 0
            ? (onderdelen.some(item => !overzichten.has(item.id))
                ? 'Geen onderdelen beschikbaar om toe te voegen; sommige statussen konden niet worden opgehaald.'
                : 'Voor alle beschikbare onderdelen is al een herinnering ingesteld. Gebruik Bewerken in het overzicht.')
            : '';
        opslaan.disabled = waarde || !geladen;
        annuleren.disabled = waarde;
        tekenOverzicht();
    }

    async function laadInstelling() {
        bezig(true);
        veld('onderdeelUitleg').textContent = onderdelen.find(item => item.id === onderdeel.value)?.uitleg || '';
        try {
            const data = await aanvraag(urlVoorOnderdeel());
            overzichten.set(onderdeel.value, data);
            toonInstelling(data);
            if ((modus === 'toevoegen' && data.ingesteld) || (modus === 'bewerken' && !data.ingesteld)) {
                bezig(false, false);
                toonBericht('De herinnering is intussen gewijzigd. Kies opnieuw een actie in het overzicht.', true);
                return;
            }
            bezig(false);
        } catch (error) {
            overzichten.delete(onderdeel.value);
            bezig(false, false);
            toonBericht(`${error.message} Vernieuw de pagina om opnieuw te proberen.`, true);
            console.error(error);
        }
    }

    periode.addEventListener('change', wisselPeriode);
    toevoegen.addEventListener('click', () => {
        const beschikbaar = onderdelen.find(item => overzichten.get(item.id)?.ingesteld === false);
        if (beschikbaar) {
            openFormulier(beschikbaar.id, false);
        } else {
            sluitFormulier();
            veld('herinneringToevoegenStatus').textContent = onderdelen.some(item => !overzichten.has(item.id))
                ? 'Toevoegen is niet mogelijk omdat de status van sommige onderdelen niet kon worden opgehaald. Vernieuw de pagina.'
                : 'Toevoegen is niet mogelijk: voor elk beschikbaar onderdeel bestaat al een herinnering. Gebruik Bewerken of Verwijderen in het overzicht.';
            veld('herinneringToevoegenStatus').className = 'mt-2 p-3 rounded bg-yellow-100 text-yellow-800';
            veld('herinneringToevoegenStatus').focus();
        }
    });
    annuleren.addEventListener('click', () => {
        sluitFormulier();
        bericht.classList.add('hidden');
        toevoegen.focus();
    });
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
            sluitFormulier();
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
            sluitFormulier();
        }
        bezig(false);
        toonBericht('Herinnering verwijderd.', false);
    }
    bezig(true);
    aanvraag('/api/herinneringen/onderdelen').then(async data => {
        onderdelen = data;
        if (!onderdelen.length) throw new Error('Geen registratieonderdelen beschikbaar.');
        const resultaten = await Promise.allSettled(onderdelen.map(item => aanvraag(urlVoor(item.id))));
        resultaten.forEach((resultaat, index) => {
            if (resultaat.status === 'fulfilled') overzichten.set(onderdelen[index].id, resultaat.value);
            else console.error(resultaat.reason);
        });
        const geselecteerd = overzichten.get(onderdelen[0].id);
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
