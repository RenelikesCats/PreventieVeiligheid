const API_URL = '/api/registraties/douches';
const pagina = document.body.dataset.pagina;
let bewerkId = null;
const scholen = {
    KA: 'KA',
    HET_DROOMSCHIP: 'Het Droomschip',
    BS_DE_TANDEM: 'BS De Tandem'
};
const nietToegewezen = 'NIET_TOEGEWEZEN';
const gekozenSchool = new URLSearchParams(window.location.search).get('school');

function schoolNaam(school) {
    return school === nietToegewezen || school == null ? 'Niet toegewezen' : scholen[school];
}

function werkSchoolKeuzeBij() {
    const school = document.getElementById('schoolKeuze').value;
    const onderdelen = document.getElementById('registratieOnderdelen');
    if (Object.hasOwn(scholen, school) || school === nietToegewezen) {
        document.getElementById('doucheLink').href = `/douches.html?school=${encodeURIComponent(school)}`;
        onderdelen.classList.remove('hidden');
    } else {
        onderdelen.classList.add('hidden');
    }
}

function toonDashboard(gebruiker) {
    document.getElementById('userInfo').classList.remove('hidden');
    document.getElementById('rolWeergave').innerText = `${gebruiker.naam} (${gebruiker.role})`;
    if (pagina === 'dashboard') {
        document.getElementById('overzichtScherm').classList.remove('hidden');
        if (gebruiker.role === 'BEHEERDER') {
            document.getElementById('accountBeheerLink').classList.remove('hidden');
            const optie = document.createElement('option');
            optie.value = nietToegewezen;
            optie.textContent = 'Oude registraties zonder school';
            document.getElementById('schoolKeuze').appendChild(optie);
        }
        if (Object.hasOwn(scholen, gekozenSchool) || (gebruiker.role === 'BEHEERDER' && gekozenSchool === nietToegewezen)) {
            document.getElementById('schoolKeuze').value = gekozenSchool;
        }
        werkSchoolKeuzeBij();
    } else if (pagina === 'accounts') {
        if (gebruiker.role === 'BEHEERDER') {
            document.getElementById('accountScherm').classList.remove('hidden');
            initialiseerAccountbeheer(gebruiker);
        } else {
            window.location.replace('/dashboard.html');
        }
    } else if (pagina === 'herinneringen') {
        if (gebruiker.role === 'BEHEERDER') {
            document.getElementById('herinneringenScherm').classList.remove('hidden');
            initialiseerHerinneringen();
            initialiseerRegistratieMeldingen();
        } else {
            window.location.replace('/dashboard.html');
        }
    } else if (pagina === 'douches') {
        if (!Object.hasOwn(scholen, gekozenSchool) && !(gebruiker.role === 'BEHEERDER' && gekozenSchool === nietToegewezen)) {
            window.location.replace('/dashboard.html');
            return;
        }
        document.querySelectorAll('a[href="/dashboard.html"]').forEach(link => {
            link.href = `/dashboard.html?school=${encodeURIComponent(gekozenSchool)}`;
        });
        if (gebruiker.role === 'MEDEWERKER') {
            document.getElementById('medewerkerSchool').textContent = `School: ${schoolNaam(gekozenSchool)}`;
            document.getElementById('medewerkerScherm').classList.remove('hidden');
        } else if (gebruiker.role === 'BEHEERDER') {
            document.getElementById('beheerderSchool').textContent = `School: ${schoolNaam(gekozenSchool)}`;
            document.getElementById('beheerderScherm').classList.remove('hidden');
            laadRegistraties();
        }
    }
}

async function haalCsrfToken() {
    const response = await fetch('/api/auth/csrf');
    if (!response.ok) {
        throw new Error(`Beveiligingstoken ophalen mislukt (HTTP ${response.status}).`);
    }
    return response.json();
}

async function logIn(event) {
    event.preventDefault();
    const bericht = document.getElementById('loginBericht');
    bericht.classList.add('hidden');

    try {
        const csrf = await haalCsrfToken();
        const response = await fetch('/api/auth/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                [csrf.headerName]: csrf.token
            },
            body: JSON.stringify({
                username: document.getElementById('gebruikersnaam').value,
                password: document.getElementById('wachtwoord').value
            })
        });
        const result = await response.json();
        if (!response.ok) {
            throw new Error(result.message || `Inloggen mislukt (HTTP ${response.status}).`);
        }
        document.getElementById('loginForm').reset();
        window.location.assign('/dashboard.html');
    } catch (error) {
        bericht.innerText = error.message || 'Inloggen is niet gelukt.';
        bericht.className = 'mt-4 p-3 rounded bg-red-100 text-red-700 block';
    }
}

async function logUit() {
    try {
        const csrf = await haalCsrfToken();
        const response = await fetch('/api/auth/logout', {
            method: 'POST',
            headers: { [csrf.headerName]: csrf.token }
        });
        if (!response.ok) {
            throw new Error(`Uitloggen mislukt (HTTP ${response.status}).`);
        }
        window.location.assign('/');
    } catch (error) {
        document.getElementById('sessieBericht').textContent = error.message || 'Uitloggen is niet gelukt.';
        document.getElementById('sessieBericht').classList.remove('hidden');
        console.error(error);
    }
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
            medewerker.textContent = reg.ingevuldDoor?.naam || 'Onbekende medewerker';
            wijzigingCel.appendChild(medewerker);
            if (reg.wijzigingen.length > 0) {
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
        regel.className = 'border-l-4 border-blue-500 pl-3 break-words';
        const titel = document.createElement('p');
        titel.className = 'font-semibold';
        titel.textContent = `${wijziging.aangepastDoor} - ${new Date(wijziging.aangepastOp).toLocaleString('nl-BE')}`;
        const details = document.createElement('p');
        details.textContent = wijziging.details;
        regel.appendChild(titel);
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

async function herstelSessie() {
    try {
        const response = await fetch('/api/auth/me');
        if (response.ok) {
            const gebruiker = await response.json();
            if (pagina === 'login') {
                window.location.replace('/dashboard.html');
            } else {
                toonDashboard(gebruiker);
            }
        } else if (response.status === 401) {
            if (pagina === 'login') {
                document.getElementById('loginScherm').classList.remove('hidden');
            } else {
                window.location.replace('/');
            }
        } else {
            throw new Error(`Sessie ophalen mislukt (HTTP ${response.status}).`);
        }
    } catch (error) {
        document.getElementById('sessieBericht').textContent = error.message || 'Sessie ophalen mislukt.';
        document.getElementById('sessieBericht').classList.remove('hidden');
        console.error(error);
    }
}

document.getElementById('uitloggenKnop').addEventListener('click', logUit);
if (pagina === 'login') {
    document.getElementById('loginForm').addEventListener('submit', logIn);
} else if (pagina === 'dashboard') {
    document.getElementById('schoolKeuze').addEventListener('change', werkSchoolKeuzeBij);
} else if (pagina === 'douches') {
    initialiseerTemperatuurkeuzes();
    document.getElementById('registratieForm').addEventListener('submit', verstuurRegistratie);
    document.getElementById('verversKnop').addEventListener('click', laadRegistraties);
    document.getElementById('downloadCsvKnop').addEventListener('click', downloadRegistratiesCsv);
    document.getElementById('bewerkForm').addEventListener('submit', slaBewerkingOp);
    document.getElementById('bewerkAnnuleerKnop').addEventListener('click', annuleerBewerking);
    document.getElementById('historiekSluitenKnop').addEventListener('click', sluitHistoriek);
}

 herstelSessie();