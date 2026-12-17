const pagina = document.body.dataset.pagina;
const scholen = {
    KA: 'KA',
    HET_DROOMSCHIP: 'Het Droomschip',
    BS_DE_TANDEM: 'BS De Tandem',
};
const gekozenSchool = new URLSearchParams(window.location.search).get('school');

function schoolNaam(school) {
    return scholen[school];
}

function werkSchoolKeuzeBij() {
    const school = document.getElementById('schoolKeuze').value;
    const onderdelen = document.getElementById('registratieOnderdelen');
    if (Object.hasOwn(scholen, school)) {
        document.getElementById('doucheLink').href = `/douches.html?school=${encodeURIComponent(school)}`;
        onderdelen.classList.remove('hidden');
    } else {
        onderdelen.classList.add('hidden');
    }
    const koelkastDiepvries = document.getElementById('koelkastDiepvriesOnderdeel');
    if (school === 'KA') {
        koelkastDiepvries.classList.remove('hidden');
    } else {
        koelkastDiepvries.classList.add('hidden');
    }
}

function toonDashboard(gebruiker) {
    document.getElementById('userInfo').classList.remove('hidden');
    document.getElementById('rolWeergave').innerText = `${gebruiker.naam} (${gebruiker.role})`;
    if (pagina === 'dashboard') {
        document.getElementById('overzichtScherm').classList.remove('hidden');
        if (gebruiker.role === 'BEHEERDER') {
            document.getElementById('accountBeheerLink').classList.remove('hidden');
        }
        if (Object.hasOwn(scholen, gekozenSchool)) {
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
        if (!Object.hasOwn(scholen, gekozenSchool)) {
            window.location.replace('/dashboard.html');
            return;
        }
        document.querySelectorAll('a[href="/dashboard.html"]').forEach(link => {
            link.href = `/dashboard.html?school=${encodeURIComponent(gekozenSchool)}`;
        });
        document.getElementById('doucheSchoolKeuze').value = gekozenSchool;
        document.getElementById('doucheSchoolKeuzeVak').classList.remove('hidden');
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
}

herstelSessie();