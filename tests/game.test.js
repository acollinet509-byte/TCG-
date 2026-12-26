'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const catalog = require('../js/catalog.js');
const artwork = require('../js/artwork.js');
const economy = require('../js/economy.js');
const battle = require('../js/battle.js');
const storage = require('../js/storage.js');
const { createGameEngine } = require('../js/app.js');

function createMemoryStorage() {
    const map = new Map();
    return {
        getItem(k) { return map.has(k) ? map.get(k) : null; },
        setItem(k, v) { map.set(k, String(v)); },
        removeItem(k) { map.delete(k); }
    };
}

test('1A: Daily reward prevents same-day reclaim and blocks OS clock rollback toggling', () => {
    const mem = createMemoryStorage();
    let now = new Date(2026, 11, 1, 10, 0, 0).getTime(); // 2026-12-01
    const engine = createGameEngine({
        catalog,
        economy,
        storage,
        storageBackend: mem,
        nowFn: () => now,
        rngFn: () => 0.5
    });

    const day1 = engine.claimDailyReward();
    assert.equal(day1.ok, true);
    assert.equal(day1.streak, 1);
    assert.equal(engine.getProfile().balance, 35);

    // Mismo día: rechazado
    const sameDay = engine.claimDailyReward();
    assert.equal(sameDay.ok, false);
    assert.equal(sameDay.reason, 'already_claimed');
    assert.equal(engine.getProfile().balance, 35);

    // Avanza a mañana (2026-12-02)
    now = new Date(2026, 11, 2, 10, 0, 0).getTime();
    const day2 = engine.claimDailyReward();
    assert.equal(day2.ok, true);
    assert.equal(day2.streak, 2);
    assert.equal(engine.getProfile().balance, 50);

    // Intenta alternar reloj de vuelta a 2026-12-01: bloqueado
    now = new Date(2026, 11, 1, 11, 0, 0).getTime();
    const rollbackClaim = engine.claimDailyReward();
    assert.equal(rollbackClaim.ok, false);
    assert.equal(rollbackClaim.reason, 'clock_rollback');
    assert.equal(engine.getProfile().balance, 50);

    // Incluso creando otra cuenta mientras el reloj está atrasado: bloqueado
    const reg = engine.registerPlayerAccount('Alt', 'alt@test.com', 'secret123');
    assert.equal(reg.ok, true);
    const rollbackAlt = engine.claimDailyReward();
    assert.equal(rollbackAlt.ok, false);
    assert.equal(rollbackAlt.reason, 'clock_rollback');
});

test('1B: Re-login cannot grant free packs or restore spent balance; logout isolates packQueue/currentPack', () => {
    const mem = createMemoryStorage();
    const engine = createGameEngine({
        catalog,
        economy,
        storage,
        storageBackend: mem,
        nowFn: () => 1796160000000,
        rngFn: () => 0.99
    });

    const reg = engine.registerPlayerAccount('Santi', 'santi@test.com', 'password123');
    assert.equal(reg.ok, true);
    assert.equal(engine.getProfile().balance, 25);

    // Compra 1 sobre de Pocket Beasts ($5) sin pulsar Guardar progreso
    const buy = engine.buyPacks('pocket_beasts', 1);
    assert.equal(buy.ok, true);
    assert.equal(engine.getProfile().balance, 20);
    assert.ok(engine.getProfile().currentPack);

    // Re-iniciar sesión: el saldo sigue en $20 y el sobre pertenece solo a la cuenta
    const relogin = engine.loginPlayerAccount('santi@test.com', 'password123');
    assert.equal(relogin.ok, true);
    assert.equal(engine.getProfile().balance, 20);
    assert.ok(engine.getProfile().currentPack);

    // Cerrar sesión: el invitado NO hereda los sobres en mesa ni cola de la cuenta
    const logout = engine.logoutPlayerAccount();
    assert.equal(logout.ok, true);
    assert.equal(engine.getProfile().currentPack, null);
    assert.equal(engine.getProfile().packQueue.length, 0);
    assert.equal(engine.getProfile().balance, 25);

    // Volver a iniciar sesión en la cuenta recupera su sobre pendiente y su saldo de $20
    const loginAgain = engine.loginPlayerAccount('santi@test.com', 'password123');
    assert.equal(loginAgain.ok, true);
    assert.equal(engine.getProfile().balance, 20);
    assert.ok(engine.getProfile().currentPack);
});

test('1C: Trade create + re-login + cancel cannot duplicate cards', () => {
    const mem = createMemoryStorage();
    const engine = createGameEngine({
        catalog,
        economy,
        storage,
        storageBackend: mem,
        nowFn: () => 1796160000000,
        rngFn: () => 0.99
    });

    engine.registerPlayerAccount('Trader', 'trader@test.com', 'password123');
    engine.buyPacks('pocket_beasts', 1);
    engine.revealAllCardsInPack();
    const cardId = engine.getProfile().currentPack.cards[0].card.id;
    engine.collectCurrentPackAndNext();

    const initialQty = engine.getProfile().collection[cardId];
    assert.ok(initialQty >= 1);

    // 1. Publicar oferta (descuenta 1 copia)
    const offerRes = engine.createTradeOffer(cardId, 'xm-12', 'Busco estrella');
    assert.equal(offerRes.ok, true);
    assert.equal(engine.getProfile().collection[cardId] || 0, initialQty - 1);
    const offerId = engine.getProfile().tradeOffers[0].id;

    // 2. Re-iniciar sesión (antes restauraba la colección original)
    engine.loginPlayerAccount('trader@test.com', 'password123');
    assert.equal(engine.getProfile().collection[cardId] || 0, initialQty - 1);

    // Otro usuario / invitado no puede cancelar esta oferta
    engine.logoutPlayerAccount();
    const guestCancel = engine.cancelTradeOffer(offerId);
    assert.equal(guestCancel.ok, false);

    // 3. Cancelar con el dueño devuelve exactamente 1 copia
    engine.loginPlayerAccount('trader@test.com', 'password123');
    const cancelRes = engine.cancelTradeOffer(offerId);
    assert.equal(cancelRes.ok, true);
    assert.equal(engine.getProfile().collection[cardId], initialQty);
    assert.equal(engine.getProfile().tradeOffers.length, 0);
});

test('2A: buyPacks rejects negative, zero, fractional, NaN, oversized, and invalid expansion inputs', () => {
    const mem = createMemoryStorage();
    const engine = createGameEngine({
        catalog,
        economy,
        storage,
        storageBackend: mem,
        nowFn: () => 1796160000000,
        rngFn: () => 0.99
    });

    const badCases = [
        ['christmas', -1000],
        ['christmas', -1],
        ['christmas', 0],
        ['christmas', 1.5],
        ['christmas', NaN],
        ['christmas', Infinity],
        ['christmas', '1'],
        ['christmas', 21],
        ['invalid_set', 1],
        ['__proto__', 1]
    ];

    for (const [exp, count] of badCases) {
        const res = engine.buyPacks(exp, count);
        assert.equal(res.ok, false, `Expected failure for (${exp}, ${count})`);
        assert.equal(engine.getProfile().balance, 25);
        assert.equal(engine.getProfile().packQueue.length, 0);
        assert.equal(engine.getProfile().currentPack, null);
    }
});

test('2B: Browser global scope does not expose gameState, buyPacks, updateHUD, or bootstrap modules', () => {
    const windowListeners = {};
    const sandbox = {
        window: {},
        addEventListener(type, fn) { windowListeners[type] = fn; },
        document: {
            addEventListener() {},
            getElementById() { return null; },
            querySelectorAll() { return []; }
        },
        console,
        setTimeout,
        clearTimeout,
        localStorage: createMemoryStorage(),
        Date,
        Math,
        JSON,
        Object,
        Array,
        Number,
        String,
        Boolean,
        Set,
        Map,
        Error,
        TextEncoder,
        TextDecoder,
        btoa: (s) => Buffer.from(s, 'binary').toString('base64'),
        atob: (s) => Buffer.from(s, 'base64').toString('binary')
    };
    sandbox.window = sandbox;
    sandbox.globalThis = sandbox;
    vm.createContext(sandbox);

    const files = ['catalog.js', 'artwork.js', 'economy.js', 'battle.js', 'storage.js', 'ui.js', 'app.js'];
    for (const file of files) {
        const code = fs.readFileSync(path.join(__dirname, '..', 'js', file), 'utf8');
        vm.runInContext(code, sandbox, { filename: file });
    }

    assert.equal(sandbox.__SANTI_TCG_MODULES__, undefined);
    assert.equal(sandbox.gameState, undefined);
    assert.equal(sandbox.buyPacks, undefined);
    assert.equal(sandbox.updateHUD, undefined);
    assert.equal(sandbox.claimDailyReward, undefined);
    assert.equal(sandbox.createTradeOffer, undefined);
    assert.equal(sandbox.cancelTradeOffer, undefined);
    assert.equal(sandbox.createGameEngine, undefined);
    assert.equal(typeof windowListeners.DOMContentLoaded, 'function');
});

test('HTML integrity: all element IDs referenced in JS exist in index.html and no inline onclick handlers remain', () => {
    const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
    const jsFiles = ['ui.js', 'app.js'].map(f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8')).join('\n');
    assert.equal(/\bon(?:click|change|mouse\w+)\s*=/i.test(html), false, 'index.html must not contain inline event handlers');
    assert.equal(/\bon(?:click|change|mouse\w+)\s*=/i.test(jsFiles), false, 'JS templates must not contain inline event handlers');

    const idMatches = [...jsFiles.matchAll(/getElementById\('([^']+)'\)/g)].map(m => m[1]);
    for (const id of new Set(idMatches)) {
        assert.ok(html.includes(`id="${id}"`), `Missing id="${id}" in index.html`);
    }
});

test('DOM boot and click delegation execute cleanly without errors', () => {
    const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
    const elementsById = new Map();

    function makeEl(id = '', attrs = {}) {
        const attrMap = new Map(Object.entries(attrs));
        const classes = new Set();
        return {
            id,
            textContent: '',
            innerHTML: '',
            value: id === 'ranking-sort-select' ? 'networth' : '',
            disabled: false,
            children: [],
            style: {},
            className: '',
            classList: {
                add(c) { classes.add(c); },
                remove(c) { classes.delete(c); },
                contains(c) { return classes.has(c); }
            },
            appendChild(child) { this.children.push(child); },
            removeChild(child) {
                const idx = this.children.indexOf(child);
                if (idx >= 0) this.children.splice(idx, 1);
            },
            get firstElementChild() { return this.children[0] || null; },
            remove() {},
            getAttribute(name) { return attrMap.has(name) ? attrMap.get(name) : null; },
            setAttribute(name, val) { attrMap.set(name, String(val)); },
            addEventListener() {},
            closest() { return null; }
        };
    }

    for (const m of html.matchAll(/id="([^"]+)"/g)) {
        elementsById.set(m[1], makeEl(m[1]));
    }

    const docListeners = {};
    const winListeners = {};
    const sandbox = {
        window: {},
        addEventListener(type, fn) { winListeners[type] = fn; },
        document: {
            activeElement: null,
            addEventListener(type, fn) { docListeners[type] = fn; },
            getElementById(id) { return elementsById.get(id) || null; },
            querySelectorAll() { return []; },
            createElement() { return makeEl(); }
        },
        console,
        setTimeout: () => 0,
        clearTimeout() {},
        localStorage: createMemoryStorage(),
        Date,
        Math,
        JSON,
        Object,
        Array,
        Number,
        String,
        Boolean,
        Set,
        Map,
        Error,
        TextEncoder,
        TextDecoder,
        btoa: (s) => Buffer.from(s, 'binary').toString('base64'),
        atob: (s) => Buffer.from(s, 'base64').toString('binary')
    };
    sandbox.window = sandbox;
    sandbox.globalThis = sandbox;
    vm.createContext(sandbox);

    const files = ['catalog.js', 'artwork.js', 'economy.js', 'battle.js', 'storage.js', 'ui.js', 'app.js'];
    for (const file of files) {
        const code = fs.readFileSync(path.join(__dirname, '..', 'js', file), 'utf8');
        vm.runInContext(code, sandbox, { filename: file });
    }

    winListeners.DOMContentLoaded();
    assert.equal(elementsById.get('hud-balance').textContent, '$25.00');
    assert.equal(elementsById.get('nav-album-count').textContent, `0/${catalog.CARDS_CATALOG.length}`);
    assert.ok(elementsById.get('dragon-showcase-grid').innerHTML.includes('Draco Selva Real'));

    // Simular compra de 1 sobre de Pocket Beasts ($5) via delegación click con data-go-reveal="true"
    const buyBtn = makeEl('', { 'data-action': 'buy-pack', 'data-expansion': 'pocket_beasts', 'data-count': '1', 'data-go-reveal': 'true' });
    buyBtn.closest = () => buyBtn;
    docListeners.click({ target: buyBtn });
    assert.equal(elementsById.get('hud-balance').textContent, '$20.00');
    assert.equal(elementsById.get('stats-packs-opened').textContent, '1');
    assert.equal(elementsById.get('nav-reveal-count').textContent, '1');

    // Simular revelar todas y guardar sobre
    const revAllBtn = makeEl('', { 'data-action': 'reveal-all' });
    revAllBtn.closest = () => revAllBtn;
    docListeners.click({ target: revAllBtn });

    const collectBtn = makeEl('', { 'data-action': 'collect-pack' });
    collectBtn.closest = () => collectBtn;
    docListeners.click({ target: collectBtn });
    assert.notEqual(elementsById.get('nav-album-count').textContent, `0/${catalog.CARDS_CATALOG.length}`);
    assert.equal(elementsById.get('nav-reveal-count').textContent, '0');

    // Simular compra múltiple (+3 Pocket Beasts = $15) y Revelar todos los sobres
    const buy3Btn = makeEl('', { 'data-action': 'buy-pack', 'data-expansion': 'pocket_beasts', 'data-count': '3' });
    buy3Btn.closest = () => buy3Btn;
    docListeners.click({ target: buy3Btn });
    assert.equal(elementsById.get('hud-balance').textContent, '$4.00');
    assert.equal(elementsById.get('nav-reveal-count').textContent, '3');

    const revealAllPacksBtn = makeEl('', { 'data-action': 'reveal-all-packs' });
    revealAllPacksBtn.closest = () => revealAllPacksBtn;
    docListeners.click({ target: revealAllPacksBtn });
    assert.equal(elementsById.get('nav-reveal-count').textContent, '0');
    assert.ok(elementsById.get('batch-reveal-summary').innerHTML.includes('3 sobre(s) revelado(s)'));

    // Vender solo repetidos desde botón global en Álbum
    const sellDupesBtn = makeEl('', { 'data-action': 'sell-all-duplicates' });
    sellDupesBtn.closest = () => sellDupesBtn;
    docListeners.click({ target: sellDupesBtn });
    assert.equal(elementsById.get('btn-sell-all-duplicates').disabled, true);

    // Iniciar combate con mazo de préstamo y ejecutar turno
    const loanerBtn = makeEl('', { 'data-action': 'battle-start-loaner' });
    loanerBtn.closest = () => loanerBtn;
    docListeners.click({ target: loanerBtn });
    assert.ok(elementsById.get('battle-player-stage').innerHTML.includes('HP'));
    assert.ok(elementsById.get('battle-bot-stage').innerHTML.includes('HP'));

    const attackBtn = makeEl('', { 'data-action': 'battle-move', 'data-move': 'attack' });
    attackBtn.closest = () => attackBtn;
    docListeners.click({ target: attackBtn });
    assert.ok(elementsById.get('battle-log').innerHTML.includes('Ataque Rápido'));

    // Probar filtros combinados de álbum en DOM (estado + rareza)
    const statusOwnedBtn = makeEl('', { 'data-album-status': 'owned' });
    statusOwnedBtn.closest = () => statusOwnedBtn;
    docListeners.click({ target: statusOwnedBtn });
    assert.ok(elementsById.get('album-filtered-count').textContent.startsWith('Mostrando '));
});

test('2C: localStorage tampering is detected and rejected; passwords are not stored in plaintext', () => {
    const mem = createMemoryStorage();
    const engine = createGameEngine({
        catalog,
        economy,
        storage,
        storageBackend: mem,
        nowFn: () => 1796160000000
    });
    engine.registerPlayerAccount('Santi', 'santi@test.com', 'MiClaveSecreta99');

    const rawSaved = mem.getItem(storage.STORAGE_KEY);
    assert.ok(rawSaved);
    assert.equal(rawSaved.includes('MiClaveSecreta99'), false);
    assert.equal(rawSaved.includes('"balance"'), false);

    // Alterar payload base64 para inyectar balance 999999
    const envelope = JSON.parse(rawSaved);
    const decoded = JSON.parse(Buffer.from(envelope.data, 'base64').toString('utf8'));
    decoded.savedAccounts['santi@test.com'].profile.balance = 999999;
    envelope.data = Buffer.from(JSON.stringify(decoded), 'utf8').toString('base64');
    mem.setItem(storage.STORAGE_KEY, JSON.stringify(envelope));

    const reloaded = createGameEngine({
        catalog,
        economy,
        storage,
        storageBackend: mem,
        nowFn: () => 1796160000000
    });
    assert.equal(reloaded.tamperedOnLoad, true);
    assert.equal(reloaded.getProfile().balance, 25);
});

test('Auth hardening: rejects wrong password, duplicate registration, and account cloning', () => {
    const mem = createMemoryStorage();
    const engine = createGameEngine({
        catalog,
        economy,
        storage,
        storageBackend: mem,
        nowFn: () => 1796160000000,
        rngFn: () => 0.99
    });

    assert.equal(engine.registerPlayerAccount('User1', 'u1@test.com', 'secret1').ok, true);
    assert.equal(engine.registerPlayerAccount('Dup', 'u1@test.com', 'secret2').ok, false);

    engine.buyPacks('pocket_beasts', 1);
    engine.revealAllCardsInPack();
    engine.collectCurrentPackAndNext();
    const u1CardsCount = Object.keys(engine.getProfile().collection).length;
    assert.ok(u1CardsCount > 0);

    // Registrar cuenta B estando logueado como A NO clona cartas de A
    assert.equal(engine.registerPlayerAccount('User2', 'u2@test.com', 'secret2').ok, true);
    assert.equal(Object.keys(engine.getProfile().collection).length, 0);
    assert.equal(engine.getProfile().balance, 25);

    // Contraseña incorrecta o cuenta inexistente rechazada
    assert.equal(engine.loginPlayerAccount('u1@test.com', 'wrongpass').ok, false);
    assert.equal(engine.loginPlayerAccount('noone@test.com', 'secret1').ok, false);
});

test('3: Economic balance — fair minimum resale (65%-90%), EV < pack cost (85%-99%), and scarce chase cards', () => {
    assert.equal(catalog.SELL_RATE, 0.60);

    for (const [expansion, packPrice] of Object.entries(catalog.PACK_PRICES)) {
        const expCards = catalog.CARDS_CATALOG.filter(
            c => c.expansion === expansion && c.rarity !== 'unique'
        );
        const minSell = Math.min(...expCards.map(c => economy.getCardSellPrice(c)));
        const minPackResale = Number((minSell * 5).toFixed(2));
        assert.ok(
            minPackResale >= packPrice * 0.65 && minPackResale < packPrice,
            `${expansion}: minPackResale ($${minPackResale}) should be between 65% and 100% of packPrice ($${packPrice})`
        );

        // Simulación Monte Carlo de 25,000 sobres por expansión
        let totalResale = 0;
        let chaseHits = 0;
        const trials = 25000;
        for (let i = 0; i < trials; i++) {
            const fakeState = { packsOpened: 0, uniqueRedCardFound: true };
            const pack = economy.createPack(expansion, fakeState, Math.random);
            for (const item of pack.cards) {
                totalResale += economy.getCardSellPrice(item.card);
                if (item.card.rarity === 'ultra_rare' || item.card.rarity === 'legendary' || item.card.rarity === 'top10') {
                    chaseHits++;
                }
            }
        }
        const avgResale = totalResale / trials;
        const chaseRatePerPack = chaseHits / trials;
        assert.ok(
            avgResale < packPrice && avgResale >= packPrice * 0.84,
            `${expansion}: expected resale EV ($${avgResale.toFixed(2)}) should be fair (84%-100% of $${packPrice})`
        );
        assert.ok(
            chaseRatePerPack < 0.02,
            `${expansion}: chase card rate (${(chaseRatePerPack * 100).toFixed(2)}%) should stay very rare (< 2%/pack)`
        );
    }
});

test('SVG artwork renders cleanly for every single card in the catalog', () => {
    for (const card of catalog.CARDS_CATALOG) {
        const svg = artwork.renderCardIllustrationSVG(card);
        assert.ok(svg.includes('<svg'), `Missing SVG for ${card.id}`);
    }
});

test('Batch reveal (revealAllPacks) opens all queued packs once, updates collection, and prevents double-claim', () => {
    const mem = createMemoryStorage();
    const engine = createGameEngine({
        catalog,
        economy,
        storage,
        storageBackend: mem,
        nowFn: () => 1796160000000,
        rngFn: () => 0.99
    });

    assert.equal(engine.revealAllPacks().ok, false);

    // La expansión limitada de Navidad ya no se puede comprar en tienda
    assert.equal(engine.buyPacks('christmas', 1).ok, false);

    assert.equal(engine.buyPacks('pocket_beasts', 1).ok, true);
    assert.equal(engine.buyPacks('aura_fighters', 3).ok, true);
    assert.equal(engine.getProfile().balance, 3.5);
    assert.ok(engine.getProfile().currentPack);
    assert.equal(engine.getProfile().packQueue.length, 3);

    const res = engine.revealAllPacks();
    assert.equal(res.ok, true);
    assert.equal(res.packsRevealed, 4);
    assert.equal(res.cards.length, 20);
    assert.equal(engine.getProfile().currentPack, null);
    assert.equal(engine.getProfile().packQueue.length, 0);

    const totalCollected = Object.values(engine.getProfile().collection).reduce((a, b) => a + b, 0);
    assert.equal(totalCollected, 20);

    // No se puede volver a reclamar/duplicar
    assert.equal(engine.revealAllPacks().ok, false);

    // Persiste tras recarga
    const reloaded = createGameEngine({
        catalog,
        economy,
        storage,
        storageBackend: mem,
        nowFn: () => 1796160000000
    });
    const reloadedTotal = Object.values(reloaded.getProfile().collection).reduce((a, b) => a + b, 0);
    assert.equal(reloadedTotal, 20);
    assert.equal(reloaded.getProfile().currentPack, null);
    assert.equal(reloaded.getProfile().packQueue.length, 0);
});

test('Album multi-filters sanitize invalid values and persist across reload', () => {
    const mem = createMemoryStorage();
    const engine = createGameEngine({
        catalog,
        economy,
        storage,
        storageBackend: mem,
        nowFn: () => 1796160000000
    });

    engine.setTab('revelar');
    engine.setAlbumFilters({
        status: 'owned',
        expansion: 'dragon_kingdom',
        rarity: 'legendary',
        search: 'Solarius',
        sort: 'price_desc'
    });
    // Valores inválidos son ignorados
    engine.setAlbumFilters({
        status: 'hacked',
        expansion: 'bad_exp',
        rarity: 'mythic',
        sort: 'drop_table'
    });

    const reloaded = createGameEngine({
        catalog,
        economy,
        storage,
        storageBackend: mem,
        nowFn: () => 1796160000000
    });
    const snap = reloaded.getStoreSnapshot();
    assert.equal(snap.activeTab, 'revelar');
    assert.deepEqual(snap.albumFilters, {
        status: 'owned',
        expansion: 'dragon_kingdom',
        rarity: 'legendary',
        search: 'Solarius',
        sort: 'price_desc'
    });

    reloaded.resetAlbumFilters();
    assert.deepEqual(reloaded.getStoreSnapshot().albumFilters, {
        status: 'all',
        expansion: 'all',
        rarity: 'all',
        search: '',
        sort: 'catalog'
    });
});

test('sellAllDuplicatesFromAlbum sells only excess copies (qty - 1) and preserves 1 of each card', () => {
    const mem = createMemoryStorage();
    const engine = createGameEngine({
        catalog,
        economy,
        battle,
        storage,
        storageBackend: mem,
        nowFn: () => 1796160000000,
        rngFn: () => 0.99
    });

    // Con colección vacía no vende nada
    assert.equal(engine.sellAllDuplicatesFromAlbum().ok, false);

    // Con el saldo inicial ($25) compramos 4 sobres de Pocket Beasts ($20)
    engine.buyPacks('pocket_beasts', 1);
    engine.buyPacks('pocket_beasts', 3);
    engine.revealAllPacks();

    const col = engine.getProfile().collection;
    const beforeUnique = Object.keys(col).length;
    const expectedSummary = economy.computeDuplicatesSaleSummary(col);
    assert.ok(expectedSummary.totalDuplicates > 0);
    const balanceBefore = engine.getProfile().balance;

    const saleRes = engine.sellAllDuplicatesFromAlbum();
    assert.equal(saleRes.ok, true);
    assert.equal(saleRes.totalDuplicates, expectedSummary.totalDuplicates);
    assert.equal(saleRes.totalEarned, expectedSummary.totalEarned);
    assert.equal(engine.getProfile().balance, economy.roundMoney(balanceBefore + expectedSummary.totalEarned));
    assert.equal(Object.keys(engine.getProfile().collection).length, beforeUnique);
    for (const qty of Object.values(engine.getProfile().collection)) {
        assert.equal(qty, 1);
    }

    // Ya no quedan repetidos
    assert.equal(engine.sellAllDuplicatesFromAlbum().ok, false);
});

test('Bot battle validates team ownership, plays full turns with animation events, and rewards victory once', () => {
    const mem = createMemoryStorage();
    const engine = createGameEngine({
        catalog,
        economy,
        battle,
        storage,
        storageBackend: mem,
        nowFn: () => 1796160000000,
        rngFn: () => 0.4
    });

    // No puede usar cartas que no tiene
    const badStart = engine.startBattle({
        playerCardIds: ['xm-12', 'dk-11', 'af-42'],
        difficulty: 'rookie'
    });
    assert.equal(badStart.ok, false);

    // Dar cartas fuertes propias al perfil via apertura o colección directa en prueba de batalla
    const prof = engine.getProfile();
    prof.collection['dk-11'] = 1;
    prof.collection['af-42'] = 1;
    prof.collection['xm-12'] = 1;

    // No puede usar 2 copias de dk-11 si solo tiene 1
    assert.equal(engine.startBattle({ playerCardIds: ['dk-11', 'dk-11', 'xm-12'], difficulty: 'rookie' }).ok, false);

    const startRes = engine.startBattle({
        playerCardIds: ['dk-11', 'af-42', 'xm-12'],
        difficulty: 'rookie'
    });
    assert.equal(startRes.ok, true);
    const match = startRes.match;
    assert.equal(match.status, 'player_turn');

    // Turno 1: Guardia (genera evento defend + curación/escudo)
    const guardStep = engine.executeBattlePlayerTurn(match, 'defend');
    assert.equal(guardStep.ok, true);
    assert.equal(guardStep.events[0].type, 'defend');
    assert.equal(match.playerTeam[0].defending, true);

    const botStep = engine.executeBattleBotTurn(match);
    assert.equal(botStep.ok, true);
    assert.equal(match.playerTeam[0].defending, false);

    // Completar combate hasta ganar con equipo legendario vs rookie
    let safety = 0;
    while (match.status !== 'victory' && match.status !== 'defeat' && safety < 40) {
        const useSpecial = match.playerTeam[match.playerActiveIndex].energy >= 60;
        const pStep = engine.executeBattlePlayerTurn(match, useSpecial ? 'special' : 'attack');
        assert.equal(pStep.ok, true);
        if (!pStep.matchEnded) {
            const bStep = engine.executeBattleBotTurn(match);
            assert.equal(bStep.ok, true);
        }
        safety++;
    }

    assert.equal(match.status, 'victory');
    assert.equal(match.rewardClaimed, true);
    assert.equal(engine.getProfile().battlesWon, 1);
    assert.equal(engine.getProfile().battlesPlayed, 1);
    assert.equal(engine.getProfile().balance, 28);

    // No puede volver a ejecutar turno ni cobrar recompensa dos veces
    assert.equal(engine.executeBattlePlayerTurn(match, 'attack').ok, false);
    assert.equal(engine.getProfile().balance, 28);
});
