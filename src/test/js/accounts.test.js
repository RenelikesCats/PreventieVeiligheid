const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..', '..', 'main', 'resources', 'static');
const html = fs.readFileSync(path.join(root, 'accounts.html'), 'utf8');
const script = fs.readFileSync(path.join(root, 'js', 'accounts.js'), 'utf8');

function maakOmgeving() {
    const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]));
    const elementen = new Map();
    const requests = [];
    const navigatie = [];
    const meldingen = [];
    const state = {
        accounts: [
            { id: 1, naam: 'beheerder', role: 'BEHEERDER' },
            { id: 2, naam: '<medewerker>', role: 'MEDEWERKER' }
        ],
        bevestigen: true,
        fout: false
    };
    function nieuwElement() {
        const hidden = new Set();
        return {
            children: [], listeners: {}, value: '', textContent: '',
            classList: { add: x => hidden.add(x), remove: x => hidden.delete(x), contains: x => hidden.has(x) },
            append(...items) { this.children.push(...items); },
            appendChild(item) { this.children.push(item); },
            replaceChildren() { this.children = []; },
            addEventListener(type, fn) { this.listeners[type] = fn; },
            setAttribute(name, value) { this[name] = value; },
            focus() { this.focused = true; },
            reset() { element('accountNaam').value = ''; element('accountWachtwoord').value = ''; }
        };
    }
    function element(id) {
        assert.ok(ids.has(id), `Ontbrekend element: ${id}`);
        if (!elementen.has(id)) elementen.set(id, nieuwElement());
        return elementen.get(id);
    }
    const context = vm.createContext({
        document: { getElementById: element, createElement: nieuwElement },
        window: {
            confirm: () => state.bevestigen,
            alert: bericht => meldingen.push(bericht),
            location: { assign: url => navigatie.push(url) }
        },
        haalCsrfToken: async () => ({ headerName: 'X-CSRF', token: 'token' }),
        console: { error() {} },
        fetch: async (url, options = {}) => {
            requests.push({ url, options });
            if (state.fout) return { ok: false, status: 409, headers: new Headers({ 'content-type': 'application/json' }), json: async () => ({ message: 'Naam bezet' }) };
            const method = options.method || 'GET';
            const data = options.body ? JSON.parse(options.body) : null;
            if (method === 'POST') state.accounts.push({ id: 3, naam: data.naam, role: 'MEDEWERKER' });
            if (method === 'PUT') state.accounts.find(a => a.id === Number(url.split('/').at(-1))).naam = data.naam;
            if (method === 'DELETE') state.accounts = state.accounts.filter(a => a.id !== Number(url.split('/').at(-1)));
            return { ok: true, status: method === 'DELETE' ? 204 : 200, json: async () => state.accounts };
        }
    });
    vm.runInContext(script, context);
    context.initialiseerAccountbeheer({ id: 1, naam: 'beheerder', role: 'BEHEERDER' });
    return { element, state, requests, navigatie, meldingen };
}

test('beheerder kan medewerker aanmaken, bewerken en verwijderen', async () => {
    const app = maakOmgeving();
    await new Promise(resolve => setImmediate(resolve));
    const lijst = app.element('accountLijst');
    assert.equal(lijst.children[0].children[2].children.length, 1);
    assert.equal(lijst.children[1].children[0].textContent, '<medewerker>');
    app.element('accountToevoegen').listeners.click();
    app.element('accountNaam').value = 'nieuwe medewerker';
    app.element('accountWachtwoord').value = 'wachtwoord123';
    await app.element('accountForm').listeners.submit({ preventDefault() {} });
    const post = app.requests.find(r => r.options.method === 'POST');
    assert.equal(post.options.headers['X-CSRF'], 'token');
    assert.equal(JSON.parse(post.options.body).naam, 'nieuwe medewerker');
    const medewerker = lijst.children[2];
    medewerker.children[2].children[0].listeners.click();
    assert.equal(app.element('accountNaam').value, 'nieuwe medewerker');
    assert.equal(app.element('accountWachtwoord').required, false);
    app.element('accountNaam').value = 'aangepast';
    app.element('accountNaam').listeners.input();
    assert.equal(app.element('accountWachtwoord').required, true);
    app.element('accountWachtwoord').value = 'nieuwWachtwoord';
    await app.element('accountForm').listeners.submit({ preventDefault() {} });
    assert.equal(app.requests.find(r => r.options.method === 'PUT').url, '/api/users/3');
    assert.equal(lijst.children[2].children[0].textContent, 'aangepast');
    app.state.bevestigen = false;
    await lijst.children[2].children[2].children[1].listeners.click();
    assert.equal(app.requests.filter(r => r.options.method === 'DELETE').length, 0);
    app.state.bevestigen = true;
    await lijst.children[2].children[2].children[1].listeners.click();
    assert.equal(app.requests.find(r => r.options.method === 'DELETE').url, '/api/users/3');
    assert.equal(lijst.children.length, 2);
});

test('aanmaken is standaard verborgen en annuleren sluit het formulier', async () => {
    const app = maakOmgeving();
    await new Promise(resolve => setImmediate(resolve));
    assert.match(html, /id="accountFormulierVak" class="hidden /);
    assert.equal(app.element('accountFormulierVak').classList.contains('hidden'), true);
    assert.equal(app.element('accountToevoegen')['aria-expanded'], 'false');
    app.element('accountToevoegen').listeners.click();
    assert.equal(app.element('accountFormulierVak').classList.contains('hidden'), false);
    assert.equal(app.element('accountToevoegen')['aria-expanded'], 'true');
    assert.equal(app.element('accountNaam').focused, true);
    app.element('accountAnnuleren').listeners.click();
    assert.equal(app.element('accountFormulierVak').classList.contains('hidden'), true);
    assert.equal(app.element('accountToevoegen').focused, true);
    app.element('accountLijst').children[1].children[2].children[0].listeners.click();
    assert.equal(app.element('accountFormulierVak').classList.contains('hidden'), false);
    assert.equal(app.element('accountFormTitel').textContent, 'Account bewerken');
    app.element('accountToevoegen').listeners.click();
    assert.equal(app.element('accountFormTitel').textContent, 'Medewerker aanmaken');
    assert.equal(app.element('accountNaam').value, '');
    assert.equal(app.element('accountWachtwoord').required, true);
});

test('fout bij opslaan blijft zichtbaar en eigen wijziging leidt naar login', async () => {
    const app = maakOmgeving();
    await new Promise(resolve => setImmediate(resolve));
    app.state.fout = true;
    await app.element('accountForm').listeners.submit({ preventDefault() {} });
    assert.equal(app.element('accountBericht').textContent, 'Naam bezet');
    assert.equal(app.element('accountOpslaan').disabled, false);
    app.state.fout = false;
    app.element('accountLijst').children[0].children[2].children[0].listeners.click();
    app.element('accountWachtwoord').value = 'nieuwWachtwoord';
    await app.element('accountForm').listeners.submit({ preventDefault() {} });
    assert.deepEqual(app.navigatie, ['/']);
    assert.match(app.meldingen[0], /opnieuw in/);
});
