const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..', '..', 'main', 'resources', 'static');
const html = fs.readFileSync(path.join(root, 'herinneringen.html'), 'utf8');
const script = fs.readFileSync(path.join(root, 'js', 'registratiemeldingen.js'), 'utf8');

function omgeving() {
    const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]));
    const elementen = new Map();
    const requests = [];
    const state = { instelling: null, fout: false, bevestigen: true };
    function element(id) {
        assert.ok(ids.has(id), `Ontbrekend element: ${id}`);
        if (!elementen.has(id)) elementen.set(id, {
            listeners: {}, value: '', textContent: '',
            addEventListener(type, fn) { this.listeners[type] = fn; }
        });
        return elementen.get(id);
    }
    const context = vm.createContext({
        document: { getElementById: element },
        window: { confirm: () => state.bevestigen },
        haalCsrfToken: async () => ({ headerName: 'X-CSRF', token: 'token' }),
        console: { error() {} },
        fetch: async (url, opties = {}) => {
            requests.push({ url, opties });
            if (state.fout) return { ok: false, status: 500 };
            if (opties.method === 'PUT') state.instelling = JSON.parse(opties.body).email;
            if (opties.method === 'DELETE') {
                state.instelling = null;
                return { ok: true, status: 204 };
            }
            return { ok: true, json: async () => ({ email: state.instelling, ingesteld: !!state.instelling, mailGeconfigureerd: true }) };
        }
    });
    vm.runInContext(script, context);
    context.initialiseerRegistratieMeldingen();
    return { element, state, requests };
}

test('beheerder kan melding bij registratie inschakelen en uitschakelen', async () => {
    const app = omgeving();
    await new Promise(resolve => setImmediate(resolve));
    assert.ok(app.requests.some(request => request.url === '/api/registratiemeldingen'));
    assert.match(html, /Melding bij een nieuwe registratie/);
    assert.equal(app.element('registratieMeldingStatus').textContent, 'Uitgeschakeld');
    app.element('registratieMeldingEmail').value = 'admin@example.com';
    await app.element('registratieMeldingForm').listeners.submit({ preventDefault() {} });
    assert.equal(app.requests.at(-1).url, '/api/registratiemeldingen');
    assert.equal(app.element('registratieMeldingStatus').textContent, 'Ingeschakeld');
    assert.equal(app.requests.at(-1).opties.headers['X-CSRF'], 'token');
    app.state.bevestigen = false;
    await app.element('registratieMeldingVerwijderen').listeners.click();
    assert.equal(app.state.instelling, 'admin@example.com');
    app.state.bevestigen = true;
    await app.element('registratieMeldingVerwijderen').listeners.click();
    assert.equal(app.requests.at(-1).opties.method, 'DELETE');
    assert.equal(app.requests.at(-1).url, '/api/registratiemeldingen');
    assert.equal(app.element('registratieMeldingStatus').textContent, 'Uitgeschakeld');
});

test('fout bij opslaan is zichtbaar en bewaart de invoer', async () => {
    const app = omgeving();
    await new Promise(resolve => setImmediate(resolve));
    app.state.fout = true;
    app.element('registratieMeldingEmail').value = 'admin@example.com';
    await app.element('registratieMeldingForm').listeners.submit({ preventDefault() {} });
    assert.match(app.element('registratieMeldingBericht').textContent, /HTTP 500/);
    assert.equal(app.element('registratieMeldingEmail').value, 'admin@example.com');
    assert.equal(app.element('registratieMeldingOpslaan').disabled, false);
});
