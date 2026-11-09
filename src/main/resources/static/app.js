const API_URL = '/api/registraties/douches';
let huidigeGebruiker = null;

function toonDashboard(gebruiker) {
    huidigeGebruiker = gebruiker;
    document.getElementById('loginScherm').classList.add('hidden');
    document.getElementById('userInfo').classList.remove('hidden');
    document.getElementById('rolWeergave').innerText = `${gebruiker.naam} (${gebruiker.role})`;
    toonOverzicht();
}

function toonOverzicht() {
    document.getElementById('medewerkerScherm').classList.add('hidden');
    document.getElementById('beheerderScherm').classList.add('hidden');
    document.getElementById('overzichtScherm').classList.remove('hidden');
}

function openDoucheregistratie() {
    if (!huidigeGebruiker) {
        return;
    }
    if (huidigeGebruiker.role === 'MEDEWERKER') {
        document.getElementById('overzichtScherm').classList.add('hidden');
        document.getElementById('medewerkerScherm').classList.remove('hidden');
    } else if (huidigeGebruiker.role === 'BEHEERDER') {
        document.getElementById('overzichtScherm').classList.add('hidden');
        document.getElementById('beheerderScherm').classList.remove('hidden');
        laadRegistraties();
    }
}

function toonLogin() {
    huidigeGebruiker = null;
    document.getElementById('loginScherm').classList.remove('hidden');
    document.getElementById('userInfo').classList.add('hidden');
    document.getElementById('overzichtScherm').classList.add('hidden');
    document.getElementById('medewerkerScherm').classList.add('hidden');
    document.getElementById('beheerderScherm').classList.add('hidden');
    document.getElementById('registratieForm').reset();
    document.getElementById('formBericht').classList.add('hidden');
    document.getElementById('tabelBody').innerHTML = '';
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
        toonDashboard(result);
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
        toonLogin();
    } catch (error) {
        console.error(error);
    }
}

// --- MEDEWERKER LOGICA ---
async function verstuurRegistratie(e) {
    e.preventDefault();
    const heen = parseFloat(document.getElementById('tempHeen').value);
    const terug = parseFloat(document.getElementById('tempTerug').value);
    const berichtDiv = document.getElementById('formBericht');

    const payload = {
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
async function laadRegistraties() {
    const tbody = document.getElementById('tabelBody');
    tbody.innerHTML = '<tr><td colspan="4" class="p-4 text-center text-gray-500">Laden...</td></tr>';

    try {
        const response = await fetch(API_URL);
        if (!response.ok) {
            throw new Error(`Ophalen mislukt (HTTP ${response.status}).`);
        }
        const data = await response.json();

        tbody.innerHTML = '';
        if (data.length === 0) {
            tbody.innerHTML = '<tr><td colspan="4" class="p-4 text-center text-gray-500">Geen registraties gevonden.</td></tr>';
            return;
        }

        data.forEach(reg => {
            const datum = new Date(reg.datum).toLocaleString('nl-BE');
            const tr = document.createElement('tr');

            tr.innerHTML = `
                    <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${datum}</td>
                    <td class="px-6 py-4 whitespace-nowrap text-sm font-bold ${reg.temperatuurHeen < 60 ? 'text-orange-500' : 'text-green-600'}">${reg.temperatuurHeen}</td>
                    <td class="px-6 py-4 whitespace-nowrap text-sm font-bold ${reg.temperatuurTerug < 55 ? 'text-red-500' : 'text-green-600'}">${reg.temperatuurTerug}</td>
                    <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        <button type="button" class="text-blue-600 hover:text-blue-900">Bewerken</button>
                    </td>
                `;
            tr.querySelector('button').addEventListener('click', () => bewerkRegistratie(reg.id));
            tbody.appendChild(tr);
        });
    } catch (error) {
        tbody.innerHTML = `<tr><td colspan="4" class="p-4 text-center text-red-500">${error.message || "Kan data niet ophalen. Controleer of Spring Boot draait."}</td></tr>`;
        console.error(error);
    }
}

function bewerkRegistratie(id) {
    alert("Hier kan functionaliteit toegevoegd worden om record " + id + " te bewerken (PUT request naar de backend).");
}

async function herstelSessie() {
    try {
        const response = await fetch('/api/auth/me');
        if (response.ok) {
            toonDashboard(await response.json());
        }
    } catch (error) {
        console.error(error);
    }
}

document.getElementById('loginForm').addEventListener('submit', logIn);
document.getElementById('uitloggenKnop').addEventListener('click', logUit);
document.getElementById('doucheKnop').addEventListener('click', openDoucheregistratie);
document.querySelectorAll('.terugKnop').forEach(button => button.addEventListener('click', toonOverzicht));
document.getElementById('registratieForm').addEventListener('submit', verstuurRegistratie);
document.getElementById('verversKnop').addEventListener('click', laadRegistraties);

herstelSessie();
