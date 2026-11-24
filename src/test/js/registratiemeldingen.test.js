const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..', '..', 'main', 'resources', 'static');
const html = fs.readFileSync(path.join(root, 'herinneringen.html'), 'utf8');
const script = fs.readFileSync(path.join(root, 'js', 'registratiemeldingen.js'), 'utf8');

test('pagina onderscheidt meldingen van herinneringen per registratieonderdeel', () => {
    assert.match(html, /<section aria-labelledby="registratieMeldingTitel"/);
    assert.match(html, /<section aria-labelledby="herinneringenTitel"/);
    assert.match(html, /Melding bij een nieuwe registratie/);
    assert.match(html, /Herinneringen bij ontbrekende registraties/);
    assert.match(html, /Herinneringen per registratieonderdeel/);
    assert.match(html, /In- of uitschakelen van de ene verandert de andere niet/);
    assert.match(html, /E-mailadres voor meldingen/);
    assert.match(html, /E-mailadres voor deze herinnering/);
    assert.match(html, /aria-labelledby="registratieMeldingTitel"[^>]*>\s*<details open>/);
    assert.match(html, /aria-labelledby="herinneringenTitel"[^>]*>\s*<details>/);
    assert.equal((html.match(/<summary\b/g) || []).length, 2);
});

function omgeving(instelling = null) {
    const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]));
    const elementen = new Map();
    const requests = [];
    const state = { instelling, fout: false, bevestigen: true };
    function element(id) {
        assert.ok(ids.has(id), `Ontbrekend element: ${id}`);
        if (!elementen.has(id)) {
            const hidden = new Set();
            elementen.set(id, {
                listeners: {}, value: '', textContent: '',
                classList: {
                    add(name) { hidden.add(name); },
                    remove(name) { hidden.delete(name); },
                    toggle(name, force) { if (force) hidden.add(name); else hidden.delete(name); },
                    contains(name) { return hidden.has(name); }
                },
                focus() { this.focused = true; },
                addEventListener(type, fn) { this.listeners[type] = fn; }
            });
        }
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
    assert.equal(app.element('registratieMeldingEmailTekst').textContent, 'admin@example.com');
    assert.equal(app.element('registratieMeldingEmailVeld').classList.contains('hidden'), true);
    assert.equal(app.element('registratieMeldingOntvanger').classList.contains('hidden'), false);
    assert.equal(app.requests.at(-1).opties.headers['X-CSRF'], 'token');
    app.state.bevestigen = false;
    await app.element('registratieMeldingVerwijderen').listeners.click();
    assert.equal(app.state.instelling, 'admin@example.com');
    app.state.bevestigen = true;
    await app.element('registratieMeldingVerwijderen').listeners.click();
    assert.equal(app.requests.at(-1).opties.method, 'DELETE');
    assert.equal(app.requests.at(-1).url, '/api/registratiemeldingen');
    assert.equal(app.element('registratieMeldingStatus').textContent, 'Uitgeschakeld');
    assert.equal(app.element('registratieMeldingEmailVeld').classList.contains('hidden'), false);
    assert.equal(app.element('registratieMeldingEmail').value, '');
});

test('ingeschakeld adres is tekst totdat wijzigen wordt gekozen en annuleren herstelt het adres', async () => {
    const app = omgeving('admin@example.com');
    await new Promise(resolve => setImmediate(resolve));
    const email = app.element('registratieMeldingEmail');
    assert.equal(app.element('registratieMeldingEmailTekst').textContent, 'admin@example.com');
    assert.equal(app.element('registratieMeldingEmailVeld').classList.contains('hidden'), true);
    assert.equal(email.disabled, true);
    assert.equal(app.element('registratieMeldingWijzigen').classList.contains('hidden'), false);
    app.element('registratieMeldingWijzigen').listeners.click();
    assert.equal(app.element('registratieMeldingOntvanger').classList.contains('hidden'), true);
    assert.equal(app.element('registratieMeldingEmailVeld').classList.contains('hidden'), false);
    assert.equal(email.disabled, false);
    assert.equal(email.focused, true);
    email.value = 'anders@example.com';
    app.element('registratieMeldingAnnuleren').listeners.click();
    assert.equal(email.value, 'admin@example.com');
    assert.equal(app.element('registratieMeldingEmailTekst').textContent, 'admin@example.com');
    assert.equal(app.element('registratieMeldingEmailVeld').classList.contains('hidden'), true);
    assert.equal(app.requests.filter(request => request.opties.method === 'PUT').length, 0);
    assert.equal(app.element('registratieMeldingWijzigen').focused, true);
});

test('wijziging bewaart het nieuwe adres en toont het weer als tekst', async () => {
    const app = omgeving('admin@example.com');
    await new Promise(resolve => setImmediate(resolve));
    app.element('registratieMeldingWijzigen').listeners.click();
    app.element('registratieMeldingEmail').value = 'nieuw@example.com';
    app.state.fout = true;
    await app.element('registratieMeldingForm').listeners.submit({ preventDefault() {} });
    assert.equal(app.element('registratieMeldingEmailVeld').classList.contains('hidden'), false);
    assert.equal(app.element('registratieMeldingEmail').value, 'nieuw@example.com');
    app.state.fout = false;
    await app.element('registratieMeldingForm').listeners.submit({ preventDefault() {} });
    assert.equal(app.state.instelling, 'nieuw@example.com');
    assert.equal(app.element('registratieMeldingEmailTekst').textContent, 'nieuw@example.com');
    assert.equal(app.element('registratieMeldingEmailVeld').classList.contains('hidden'), true);
    assert.equal(app.element('registratieMeldingOntvanger').classList.contains('hidden'), false);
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
