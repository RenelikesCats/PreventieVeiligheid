const API_URL = '/api/registraties/douches';
let bewerkId = null;

function wisselDoucheSchool() {
    const keuze = document.getElementById('doucheSchoolKeuze');
    const school = keuze.value;
    if (school === gekozenSchool) return;
    if (!Object.hasOwn(scholen, school)) {
        keuze.value = gekozenSchool;
        return;
    }
    const nietOpgeslagen = document.getElementById('tempHeen').value ||
        document.getElementById('tempTerug').value || bewerkId !== null;
    if (nietOpgeslagen && !window.confirm('Van school wisselen? Niet-opgeslagen wijzigingen gaan verloren.')) {
        keuze.value = gekozenSchool;
        return;
    }
    window.location.assign(`/douches.html?school=${encodeURIComponent(school)}`);
}

// --- MEDEWERKER LOGICA ---
function initialiseerTemperatuurkeuzes() {
    for (const id of ['tempHeen', 'tempTerug']) {
        const select = document.getElementById(id);
        for (let temperatuur = 40; temperatuur <= 80; temperatuur++) {
            const optie = document.createElement('option');
            optie.value = temperatuur;
            optie.textContent = temperatuur;
            select.appendChild(optie);
        }
    }
}

async function verstuurRegistratie(e) {
    e.preventDefault();
    const heen = parseFloat(document.getElementById('tempHeen').value);
    const terug = parseFloat(document.getElementById('tempTerug').value);
    const berichtDiv = document.getElementById('formBericht');

    const payload = {
        school: gekozenSchool,
        temperatuurHeen: heen,
        temperatuurTerug: terug
    };

    try {
        const csrf = await haalCsrfToken();

        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                [csrf.headerName]: csrf.token
            },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            throw new Error(`Opslaan mislukt (HTTP ${response.status}).`);
        }

        berichtDiv.innerText = "Registratie succesvol opgeslagen!";
        berichtDiv.className = "mt-4 p-3 rounded bg-green-100 text-green-700 block";
        document.getElementById('registratieForm').reset();
    } catch (error) {
        berichtDiv.innerText = error.message || "Kan de server niet bereiken. Draait Spring Boot?";
        berichtDiv.className = "mt-4 p-3 rounded bg-red-100 text-red-700 block";
        console.error(error);
    }
}

// --- BEHEERDER LOGICA ---
function csvVeld(waarde) {
    let tekst = typeof waarde === 'number' ? String(waarde).replace('.', ',') : String(waarde ?? '');
    if (typeof waarde === 'string' && (/^[\s]*[=+\-@]/.test(tekst) || /^[\t\r\n]/.test(tekst))) {
        tekst = "'" + tekst;
    }
    return `"${tekst.replace(/"/g, '""')}"`;
}

function maakRegistratiesCsv(registraties) {
    const rijen = [[
        'Registratie ID', 'School', 'Datum en tijd', 'Temperatuur HEEN (°C)', 'Temperatuur TERUG (°C)',
        'Medewerker ID', 'Geregistreerd door', 'Gewijzigd door', 'Gewijzigd op', 'Wijziging'
    ]];
    for (const registratie of registraties) {
        const wijzigingen = registratie.wijzigingen.length ? registratie.wijzigingen : [null];
        for (const wijziging of wijzigingen) {
            rijen.push([
                registratie.id, schoolNaam(registratie.school), registratie.datum.replace('T', ' '),
                registratie.temperatuurHeen, registratie.temperatuurTerug,
                registratie.ingevuldDoor?.id, registratie.ingevuldDoor?.naam,
                wijziging?.aangepastDoor, wijziging?.aangepastOp.replace('T', ' '), wijziging?.details
            ]);
        }
    }
    return '\uFEFF' + rijen.map(rij => rij.map(csvVeld).join(';')).join('\r\n') + '\r\n';
}

async function downloadRegistratiesCsv() {
    const knop = document.getElementById('downloadCsvKnop');
    const bericht = document.getElementById('downloadBericht');
    bericht.classList.add('hidden');
    knop.disabled = true;
    try {
        const response = await fetch(`${API_URL}?school=${encodeURIComponent(gekozenSchool)}`);
        if (!response.ok) {
            throw new Error(`Download mislukt (HTTP ${response.status}).`);
        }
        const registraties = await response.json();
        const bestand = new Blob([maakRegistratiesCsv(registraties)], { type: 'text/csv;charset=utf-8' });
        const url = URL.createObjectURL(bestand);
        try {
            const link = document.createElement('a');
            link.href = url;
            link.download = `doucheregistraties-${gekozenSchool}.csv`;
            document.body.appendChild(link);
            try {
                link.click();
            } finally {
                link.remove();
            }
        } finally {
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        }
    } catch (error) {
        bericht.textContent = error.message || 'Downloaden is niet gelukt.';
        bericht.classList.remove('hidden');
        console.error(error);
    } finally {
        knop.disabled = false;
    }
}

async function laadRegistraties() {
    const tbody = document.getElementById('tabelBody');
    tbody.innerHTML = '<tr><td colspan="5" class="p-4 text-center text-gray-500">Laden...</td></tr>';

    try {
        const response = await fetch(`${API_URL}?school=${encodeURIComponent(gekozenSchool)}`);
        if (!response.ok) {
            throw new Error(`Ophalen mislukt (HTTP ${response.status}).`);
        }
        const data = await response.json();

        tbody.innerHTML = '';
        if (data.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" class="p-4 text-center text-gray-500">Geen registraties gevonden.</td></tr>';
            return;
        }

        data.forEach(reg => {
            const datum = new Date(reg.datum).toLocaleString('nl-BE');
            const tr = document.createElement('tr');

            tr.innerHTML = `
                    <td data-label="Datum &amp; tijd" class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${datum}</td>
                    <td data-label="HEEN (°C)" class="px-6 py-4 whitespace-nowrap text-sm font-bold ${reg.temperatuurHeen < 60 ? 'text-red-500' : 'text-green-600'}">${reg.temperatuurHeen}</td>
                    <td data-label="TERUG (°C)" class="px-6 py-4 whitespace-nowrap text-sm font-bold ${reg.temperatuurTerug < 55 ? 'text-red-500' : 'text-green-600'}">${reg.temperatuurTerug}</td>
                    <td data-label="Geregistreerd door / historiek" class="px-6 py-4 text-sm text-gray-700"></td>
                    <td data-label="Acties" class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        <div class="flex flex-wrap gap-3">
                            <button type="button" class="bewerkKnop min-h-[44px] bg-blue-600 hover:bg-blue-700 text-white font-semibold px-4 py-2 rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:opacity-50 disabled:cursor-not-allowed">Bewerken</button>
                            <button type="button" class="verwijderKnop min-h-[44px] bg-red-600 hover:bg-red-700 text-white font-semibold px-4 py-2 rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:opacity-50 disabled:cursor-not-allowed">Verwijderen</button>
                        </div>
                    </td>
                `;
            const wijzigingCel = tr.children[3];
            const medewerker = document.createElement('span');
            medewerker.textContent = `Geregistreerd door: ${reg.ingevuldDoor?.naam || 'onbekende medewerker'}`;
            wijzigingCel.appendChild(medewerker);
            if (reg.wijzigingen.length > 0) {
                const laatsteWijziging = document.createElement('span');
                laatsteWijziging.className = 'block';
                laatsteWijziging.textContent = `Laatst bijgewerkt door: ${reg.wijzigingen[0].aangepastDoor}`;
                wijzigingCel.appendChild(laatsteWijziging);
                const knop = document.createElement('button');
                knop.type = 'button';
                knop.className = 'block min-h-[44px] text-blue-600 hover:text-blue-900 underline';
                knop.textContent = 'Bewerkt (zie historiek)';
                knop.addEventListener('click', () => toonHistoriek(reg));
                wijzigingCel.appendChild(knop);
            }
            tr.querySelector('.bewerkKnop').addEventListener('click', () => bewerkRegistratie(reg));
            const verwijderKnop = tr.querySelector('.verwijderKnop');
            verwijderKnop.addEventListener('click', () => verwijderRegistratie(reg, verwijderKnop));
            tbody.appendChild(tr);
        });
    } catch (error) {
        tbody.innerHTML = `<tr><td colspan="5" class="p-4 text-center text-red-500">${error.message || "Kan data niet ophalen. Controleer of Spring Boot draait."}</td></tr>`;
        console.error(error);
    }
}

async function verwijderRegistratie(registratie, knop) {
    const datum = new Date(registratie.datum).toLocaleString('nl-BE');
    if (!window.confirm(`Registratie van ${datum} definitief verwijderen? Ook de bijbehorende wijzigingshistoriek wordt verwijderd. Dit kan niet ongedaan worden gemaakt.`)) {
        return;
    }
    const bericht = document.getElementById('verwijderBericht');
    bericht.classList.add('hidden');
    knop.disabled = true;
    try {
        const csrf = await haalCsrfToken();
        const response = await fetch(`${API_URL}/${registratie.id}`, {
            method: 'DELETE',
            headers: { [csrf.headerName]: csrf.token }
        });
        if (!response.ok) {
            throw new Error(`Verwijderen mislukt (HTTP ${response.status}).`);
        }
        if (bewerkId === registratie.id) {
            annuleerBewerking();
        }
        bericht.textContent = 'Registratie en bijbehorende historiek zijn verwijderd.';
        bericht.className = 'mt-4 p-3 rounded bg-green-100 text-green-700';
        await laadRegistraties();
    } catch (error) {
        bericht.textContent = error.message || 'Verwijderen is niet gelukt.';
        bericht.className = 'mt-4 p-3 rounded bg-red-100 text-red-700';
        console.error(error);
    } finally {
        knop.disabled = false;
    }
}

function toonHistoriek(registratie) {
    const dialog = document.getElementById('historiekDialog');
    const lijst = document.getElementById('historiekLijst');
    document.getElementById('historiekRegistratie').textContent =
        `Geregistreerd door ${registratie.ingevuldDoor?.naam || 'onbekende medewerker'} op ${new Date(registratie.datum).toLocaleString('nl-BE')}`;
    lijst.replaceChildren();
    registratie.wijzigingen.forEach(wijziging => {
        const regel = document.createElement('li');
        regel.className = 'rounded-lg border border-gray-200 border-l-4 border-l-indigo-600 bg-gray-50 p-4 break-words';
        const titel = document.createElement('p');
        titel.className = 'font-semibold text-indigo-900';
        titel.textContent = `Bijgewerkt door: ${wijziging.aangepastDoor}`;
        const datum = document.createElement('p');
        datum.className = 'mt-1 text-sm text-gray-600';
        datum.textContent = `Datum en tijd: ${new Date(wijziging.aangepastOp).toLocaleString('nl-BE')}`;
        const details = document.createElement('p');
        details.className = 'mt-3 whitespace-pre-wrap text-sm text-gray-900';
        details.textContent = wijziging.details;
        regel.appendChild(titel);
        regel.appendChild(datum);
        regel.appendChild(details);
        lijst.appendChild(regel);
    });
    dialog.showModal();
}

function sluitHistoriek() {
    const dialog = document.getElementById('historiekDialog');
    if (dialog.open) {
        dialog.close();
    }
}

function bewerkRegistratie(registratie) {
    bewerkId = registratie.id;
    document.getElementById('bewerkSchool').value = registratie.school || '';
    document.getElementById('bewerkTempHeen').value = registratie.temperatuurHeen;
    document.getElementById('bewerkTempTerug').value = registratie.temperatuurTerug;
    document.getElementById('bewerkBericht').classList.add('hidden');
    document.getElementById('bewerkScherm').classList.remove('hidden');
    document.getElementById('bewerkTempHeen').focus();
}

function annuleerBewerking() {
    bewerkId = null;
    document.getElementById('bewerkScherm').classList.add('hidden');
    document.getElementById('bewerkForm').reset();
    document.getElementById('bewerkBericht').classList.add('hidden');
}

async function slaBewerkingOp(event) {
    event.preventDefault();
    if (bewerkId === null) {
        return;
    }
    const bericht = document.getElementById('bewerkBericht');
    const opslaanKnop = document.getElementById('bewerkOpslaanKnop');
    opslaanKnop.disabled = true;
    try {
        const csrf = await haalCsrfToken();
        const response = await fetch(`${API_URL}/${bewerkId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                [csrf.headerName]: csrf.token
            },
            body: JSON.stringify({
                school: document.getElementById('bewerkSchool').value,
                temperatuurHeen: parseFloat(document.getElementById('bewerkTempHeen').value),
                temperatuurTerug: parseFloat(document.getElementById('bewerkTempTerug').value)
            })
        });
        if (!response.ok) {
            throw new Error(`Wijzigen mislukt (HTTP ${response.status}).`);
        }
        annuleerBewerking();
        await laadRegistraties();
    } catch (error) {
        bericht.innerText = error.message || 'Wijzigen is niet gelukt.';
        bericht.className = 'mt-4 p-3 rounded bg-red-100 text-red-700 block';
        console.error(error);
    } finally {
        opslaanKnop.disabled = false;
    }
}

if (document.body.dataset.pagina === 'douches') {
    document.getElementById('doucheSchoolKeuze').addEventListener('change', wisselDoucheSchool);
    initialiseerTemperatuurkeuzes();
    document.getElementById('registratieForm').addEventListener('submit', verstuurRegistratie);
    document.getElementById('verversKnop').addEventListener('click', laadRegistraties);
    document.getElementById('downloadCsvKnop').addEventListener('click', downloadRegistratiesCsv);
    document.getElementById('bewerkForm').addEventListener('submit', slaBewerkingOp);
    document.getElementById('bewerkAnnuleerKnop').addEventListener('click', annuleerBewerking);
    document.getElementById('historiekSluitenKnop').addEventListener('click', sluitHistoriek);
}
