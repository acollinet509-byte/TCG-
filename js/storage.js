(function initStorageModule(root) {
    'use strict';

    const catalog = (typeof require === 'function' && typeof module !== 'undefined' && module.exports)
        ? require('./catalog.js')
        : root.__SANTI_TCG_MODULES__.catalog;

    const economy = (typeof require === 'function' && typeof module !== 'undefined' && module.exports)
        ? require('./economy.js')
        : root.__SANTI_TCG_MODULES__.economy;

    const STORAGE_KEY = 'santi_tcg_xmas_state_v2';
    const LEGACY_STORAGE_KEY = 'santi_tcg_xmas_state_v1';
    const INTEGRITY_SECRET = 'SantiTCG-Navidad-2026-Integrity-v2';

    // Implementación síncrona de SHA-256 (funciona en file://, http:// y Node)
    const SHA256_K = [
        0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
        0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
        0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
        0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
        0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
        0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
        0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
        0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    ];

    function utf8ToBytes(str) {
        if (typeof TextEncoder !== 'undefined') {
            return Array.from(new TextEncoder().encode(str));
        }
        const utf8 = unescape(encodeURIComponent(str));
        const bytes = new Array(utf8.length);
        for (let i = 0; i < utf8.length; i++) {
            bytes[i] = utf8.charCodeAt(i);
        }
        return bytes;
    }

    function rotr(n, x) {
        return (x >>> n) | (x << (32 - n));
    }

    function sha256Bytes(bytes) {
        const H = [
            0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
            0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
        ];

        const msg = bytes.slice();
        const bitLen = msg.length * 8;
        msg.push(0x80);
        while ((msg.length % 64) !== 56) msg.push(0);

        const highBits = Math.floor(bitLen / 0x100000000);
        const lowBits = bitLen >>> 0;
        for (let i = 3; i >= 0; i--) msg.push((highBits >>> (i * 8)) & 0xff);
        for (let i = 3; i >= 0; i--) msg.push((lowBits >>> (i * 8)) & 0xff);

        const W = new Array(64);
        for (let offset = 0; offset < msg.length; offset += 64) {
            for (let i = 0; i < 16; i++) {
                const j = offset + i * 4;
                W[i] = ((msg[j] << 24) | (msg[j + 1] << 16) | (msg[j + 2] << 8) | msg[j + 3]) >>> 0;
            }
            for (let i = 16; i < 64; i++) {
                const s0 = rotr(7, W[i - 15]) ^ rotr(18, W[i - 15]) ^ (W[i - 15] >>> 3);
                const s1 = rotr(17, W[i - 2]) ^ rotr(19, W[i - 2]) ^ (W[i - 2] >>> 10);
                W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0;
            }

            let [a, b, c, d, e, f, g, h] = H;
            for (let i = 0; i < 64; i++) {
                const S1 = rotr(6, e) ^ rotr(11, e) ^ rotr(25, e);
                const ch = (e & f) ^ ((~e) & g);
                const temp1 = (h + S1 + ch + SHA256_K[i] + W[i]) >>> 0;
                const S0 = rotr(2, a) ^ rotr(13, a) ^ rotr(22, a);
                const maj = (a & b) ^ (a & c) ^ (b & c);
                const temp2 = (S0 + maj) >>> 0;

                h = g;
                g = f;
                f = e;
                e = (d + temp1) >>> 0;
                d = c;
                c = b;
                b = a;
                a = (temp1 + temp2) >>> 0;
            }

            H[0] = (H[0] + a) >>> 0;
            H[1] = (H[1] + b) >>> 0;
            H[2] = (H[2] + c) >>> 0;
            H[3] = (H[3] + d) >>> 0;
            H[4] = (H[4] + e) >>> 0;
            H[5] = (H[5] + f) >>> 0;
            H[6] = (H[6] + g) >>> 0;
            H[7] = (H[7] + h) >>> 0;
        }

        const out = [];
        for (let i = 0; i < 8; i++) {
            out.push((H[i] >>> 24) & 0xff, (H[i] >>> 16) & 0xff, (H[i] >>> 8) & 0xff, H[i] & 0xff);
        }
        return out;
    }

    function bytesToHex(bytes) {
        return bytes.map(b => b.toString(16).padStart(2, '0')).join('');
    }

    function hmacSha256Hex(keyStr, messageStr) {
        let keyBytes = utf8ToBytes(keyStr);
        if (keyBytes.length > 64) keyBytes = sha256Bytes(keyBytes);
        while (keyBytes.length < 64) keyBytes.push(0);

        const oKeyPad = keyBytes.map(b => b ^ 0x5c);
        const iKeyPad = keyBytes.map(b => b ^ 0x36);
        const inner = sha256Bytes(iKeyPad.concat(utf8ToBytes(messageStr)));
        return bytesToHex(sha256Bytes(oKeyPad.concat(inner)));
    }

    function constantTimeEquals(a, b) {
        if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) {
            return false;
        }
        let diff = 0;
        for (let i = 0; i < a.length; i++) {
            diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
        }
        return diff === 0;
    }

    function generateSaltHex(byteLen = 16) {
        const bytes = new Array(byteLen);
        if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
            const arr = new Uint8Array(byteLen);
            crypto.getRandomValues(arr);
            for (let i = 0; i < byteLen; i++) bytes[i] = arr[i];
        } else {
            for (let i = 0; i < byteLen; i++) bytes[i] = Math.floor(Math.random() * 256);
        }
        return bytesToHex(bytes);
    }

    function hashPassword(password, salt) {
        return hmacSha256Hex(`pw:${salt}`, String(password || ''));
    }

    function encodeUtf8Base64(str) {
        const bytes = utf8ToBytes(str);
        let binary = '';
        for (let i = 0; i < bytes.length; i++) {
            binary += String.fromCharCode(bytes[i]);
        }
        if (typeof btoa === 'function') {
            return btoa(binary);
        }
        return Buffer.from(bytes).toString('base64');
    }

    function decodeUtf8Base64(b64) {
        let binary;
        if (typeof atob === 'function') {
            binary = atob(b64);
        } else {
            binary = Buffer.from(b64, 'base64').toString('binary');
        }
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
            bytes[i] = binary.charCodeAt(i);
        }
        if (typeof TextDecoder !== 'undefined') {
            return new TextDecoder().decode(bytes);
        }
        return Buffer.from(bytes).toString('utf8');
    }

    function getDayKey(ms = Date.now()) {
        const d = new Date(ms);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }

    function getPreviousDayKey(dayKey) {
        const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dayKey || ''));
        if (!match) return null;
        const d = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
        d.setDate(d.getDate() - 1);
        return getDayKey(d.getTime());
    }

    function isValidDayKey(val) {
        return typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val);
    }

    function createDefaultProfile(name = 'Santi') {
        return {
            playerName: String(name || 'Santi').trim().slice(0, 24) || 'Santi',
            balance: catalog.INITIAL_BALANCE,
            collection: {},
            packsOpened: 0,
            uniqueRedCardFound: false,
            pityCounter: 0,
            dailyStreak: 0,
            lastDailyClaimDate: null,
            lastDailyClaimAt: 0,
            battlesPlayed: 0,
            battlesWon: 0,
            packQueue: [],
            currentPack: null,
            tradeOffers: [],
            passes: {},
            rewardedPvpIds: []
        };
    }

    function sanitizePasses(rawPasses) {
        const clean = {};
        if (!rawPasses || typeof rawPasses !== 'object' || Array.isArray(rawPasses)) return clean;
        const currentSeason = catalog.PASS_SEASON || '1.0.1';
        for (const [passId, entry] of Object.entries(rawPasses)) {
            const def = catalog.PASS_BY_ID && catalog.PASS_BY_ID[passId];
            if (!def || !entry || typeof entry !== 'object') continue;
            if (entry.season && entry.season !== currentSeason) continue;
            const purchasedAt = typeof entry.purchasedAt === 'number' && Number.isFinite(entry.purchasedAt) && entry.purchasedAt > 0
                ? entry.purchasedAt
                : 0;
            if (!purchasedAt) continue;
            const expiresAt = def.durationDays
                ? (typeof entry.expiresAt === 'number' && Number.isFinite(entry.expiresAt) ? entry.expiresAt : purchasedAt + def.durationDays * 86400000)
                : null;
            clean[passId] = {
                id: passId,
                purchasedAt,
                expiresAt,
                lastClaimDate: isValidDayKey(entry.lastClaimDate) ? entry.lastClaimDate : null,
                lastDailyCoinsClaimDate: isValidDayKey(entry.lastDailyCoinsClaimDate) ? entry.lastDailyCoinsClaimDate : null,
                season: currentSeason
            };
        }
        return clean;
    }

    function sanitizeRewardedPvpIds(rawIds) {
        if (!Array.isArray(rawIds)) return [];
        return rawIds.filter(id => typeof id === 'string' && id.length > 0).slice(-100);
    }

    function sanitizeCollection(raw) {
        const clean = {};
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return clean;
        for (const [cardId, qty] of Object.entries(raw)) {
            if (catalog.CARDS_BY_ID[cardId] && Number.isInteger(qty) && qty > 0 && qty <= 999999) {
                clean[cardId] = qty;
            }
        }
        return clean;
    }

    function sanitizePackQueue(raw) {
        if (!Array.isArray(raw)) return [];
        return raw.filter(exp => economy.isValidExpansion(exp)).slice(0, 100);
    }

    function serializePack(pack) {
        if (!pack || !economy.isValidExpansion(pack.expansion) || !Array.isArray(pack.cards)) {
            return null;
        }
        return {
            packNumber: Number.isInteger(pack.packNumber) && pack.packNumber > 0 ? pack.packNumber : 1,
            expansion: pack.expansion,
            cards: pack.cards
                .filter(item => item && item.card && catalog.CARDS_BY_ID[item.card.id])
                .map(item => ({ cardId: item.card.id, revealed: Boolean(item.revealed) }))
        };
    }

    function hydratePack(rawPack) {
        if (!rawPack || typeof rawPack !== 'object') return null;
        if (!economy.isValidExpansion(rawPack.expansion) || !Array.isArray(rawPack.cards)) return null;
        const hydratedCards = [];
        for (const entry of rawPack.cards) {
            const cardId = entry && (entry.cardId || (entry.card && entry.card.id));
            const card = cardId ? catalog.CARDS_BY_ID[cardId] : null;
            if (!card) return null;
            hydratedCards.push({ card, revealed: Boolean(entry.revealed) });
        }
        if (hydratedCards.length !== 5) return null;
        return {
            packNumber: Number.isInteger(rawPack.packNumber) && rawPack.packNumber > 0 ? rawPack.packNumber : 1,
            expansion: rawPack.expansion,
            cards: hydratedCards,
            hitTop10: hydratedCards.some(x => x.card.rarity === 'top10'),
            hitLeg: hydratedCards.some(x => x.card.rarity === 'legendary' || x.card.rarity === 'unique')
        };
    }

    function sanitizeTradeOffers(rawOffers, ownerKey) {
        if (!Array.isArray(rawOffers)) return [];
        const clean = [];
        for (const o of rawOffers) {
            if (!o || typeof o !== 'object') continue;
            const offerCard = catalog.CARDS_BY_ID[o.offerCardId];
            const wantCard = catalog.CARDS_BY_ID[o.wantCardId];
            if (!offerCard || !wantCard) continue;
            if (o.status !== 'open') continue;
            clean.push({
                id: typeof o.id === 'string' && o.id ? o.id : `tr-${Date.now()}`,
                ownerKey: typeof o.ownerKey === 'string' ? o.ownerKey : ownerKey,
                senderName: String(o.senderName || 'Santi').slice(0, 24),
                offerCardId: offerCard.id,
                offerCardName: offerCard.name,
                wantCardId: wantCard.id,
                wantCardName: wantCard.name,
                note: String(o.note || '').slice(0, 60),
                status: 'open'
            });
        }
        return clean;
    }

    function sanitizeProfile(raw, fallbackName = 'Santi', ownerKey = 'guest') {
        const base = createDefaultProfile(fallbackName);
        if (!raw || typeof raw !== 'object') return base;

        const balance = typeof raw.balance === 'number' && Number.isFinite(raw.balance) && raw.balance >= 0
            ? economy.roundMoney(raw.balance)
            : catalog.INITIAL_BALANCE;
        const collection = sanitizeCollection(raw.collection);
        const packsOpened = Number.isInteger(raw.packsOpened) && raw.packsOpened >= 0 ? raw.packsOpened : 0;
        const dailyStreak = Number.isInteger(raw.dailyStreak) && raw.dailyStreak >= 0 && raw.dailyStreak <= 7
            ? raw.dailyStreak
            : 0;

        return {
            playerName: String(raw.playerName || fallbackName || 'Santi').trim().slice(0, 24) || 'Santi',
            balance,
            collection,
            packsOpened,
            uniqueRedCardFound: Boolean(raw.uniqueRedCardFound || collection['unique-001']),
            pityCounter: Number.isInteger(raw.pityCounter) && raw.pityCounter >= 0 ? raw.pityCounter : 0,
            dailyStreak,
            lastDailyClaimDate: isValidDayKey(raw.lastDailyClaimDate) ? raw.lastDailyClaimDate : null,
            lastDailyClaimAt: typeof raw.lastDailyClaimAt === 'number' && Number.isFinite(raw.lastDailyClaimAt) && raw.lastDailyClaimAt >= 0
                ? raw.lastDailyClaimAt
                : 0,
            battlesPlayed: Number.isInteger(raw.battlesPlayed) && raw.battlesPlayed >= 0 ? raw.battlesPlayed : 0,
            battlesWon: Number.isInteger(raw.battlesWon) && raw.battlesWon >= 0 ? raw.battlesWon : 0,
            packQueue: sanitizePackQueue(raw.packQueue),
            currentPack: hydratePack(raw.currentPack),
            tradeOffers: sanitizeTradeOffers(raw.tradeOffers, ownerKey),
            passes: sanitizePasses(raw.passes),
            rewardedPvpIds: sanitizeRewardedPvpIds(raw.rewardedPvpIds)
        };
    }

    function serializeProfile(profile) {
        return {
            playerName: profile.playerName,
            balance: economy.roundMoney(profile.balance),
            collection: { ...profile.collection },
            packsOpened: profile.packsOpened,
            uniqueRedCardFound: Boolean(profile.uniqueRedCardFound),
            pityCounter: profile.pityCounter,
            dailyStreak: profile.dailyStreak,
            lastDailyClaimDate: profile.lastDailyClaimDate,
            lastDailyClaimAt: profile.lastDailyClaimAt,
            battlesPlayed: Number(profile.battlesPlayed || 0),
            battlesWon: Number(profile.battlesWon || 0),
            packQueue: [...profile.packQueue],
            currentPack: serializePack(profile.currentPack),
            tradeOffers: profile.tradeOffers.map(o => ({ ...o })),
            passes: sanitizePasses(profile.passes),
            rewardedPvpIds: sanitizeRewardedPvpIds(profile.rewardedPvpIds)
        };
    }

    function sanitizeRankingList(rawList) {
        if (!Array.isArray(rawList)) return [];
        const clean = [];
        for (const r of rawList) {
            if (!r || typeof r !== 'object') continue;
            clean.push({
                id: String(r.id || 'player').slice(0, 32),
                playerName: String(r.playerName || 'Santi').slice(0, 24),
                netWorth: typeof r.netWorth === 'number' && Number.isFinite(r.netWorth) && r.netWorth >= 0 ? economy.roundMoney(r.netWorth) : 0,
                balance: typeof r.balance === 'number' && Number.isFinite(r.balance) && r.balance >= 0 ? economy.roundMoney(r.balance) : 0,
                top10Count: Number.isInteger(r.top10Count) && r.top10Count >= 0 && r.top10Count <= 10 ? r.top10Count : 0,
                packsOpened: Number.isInteger(r.packsOpened) && r.packsOpened >= 0 ? r.packsOpened : 0,
                updatedAt: typeof r.updatedAt === 'string' ? r.updatedAt : new Date().toISOString(),
                statusLabel: String(r.statusLabel || 'Local').slice(0, 24)
            });
        }
        return clean;
    }

    const VALID_TABS = new Set(['sobres', 'revelar', 'pases', 'combate', 'album', 'top10', 'ranking', 'intercambios']);
    const VALID_ALBUM_STATUS = new Set(['all', 'owned', 'duplicates', 'missing']);
    const VALID_ALBUM_EXPANSION = new Set(['all', 'christmas', 'pocket_beasts', 'dragon_kingdom', 'aura_fighters']);
    const VALID_ALBUM_RARITY = new Set(['all', 'common', 'uncommon', 'rare', 'epic', 'ultra_rare', 'legendary', 'top10', 'unique']);
    const VALID_ALBUM_SORT = new Set(['catalog', 'price_desc', 'price_asc', 'qty_desc']);
    const VALID_LANGUAGES = new Set(['es', 'en']);
    const VALID_COLORBLIND_MODES = new Set(['normal', 'deuteranopia', 'tritanopia', 'high_contrast']);

    function createDefaultSettings() {
        return {
            language: 'es',
            colorblindMode: 'normal'
        };
    }

    function sanitizeSettings(raw) {
        const defaults = createDefaultSettings();
        if (!raw || typeof raw !== 'object') return defaults;
        return {
            language: VALID_LANGUAGES.has(raw.language) ? raw.language : 'es',
            colorblindMode: VALID_COLORBLIND_MODES.has(raw.colorblindMode) ? raw.colorblindMode : 'normal'
        };
    }

    function createDefaultAlbumFilters() {
        return {
            status: 'all',
            expansion: 'all',
            rarity: 'all',
            search: '',
            sort: 'catalog'
        };
    }

    function sanitizeAlbumFilters(raw, legacyFilter) {
        const defaults = createDefaultAlbumFilters();
        if (raw && typeof raw === 'object') {
            return {
                status: VALID_ALBUM_STATUS.has(raw.status) ? raw.status : 'all',
                expansion: VALID_ALBUM_EXPANSION.has(raw.expansion) ? raw.expansion : 'all',
                rarity: VALID_ALBUM_RARITY.has(raw.rarity) ? raw.rarity : 'all',
                search: typeof raw.search === 'string' ? raw.search.slice(0, 40) : '',
                sort: VALID_ALBUM_SORT.has(raw.sort) ? raw.sort : 'catalog'
            };
        }
        if (typeof legacyFilter === 'string') {
            if (legacyFilter === 'owned') defaults.status = 'owned';
            else if (VALID_ALBUM_EXPANSION.has(legacyFilter)) defaults.expansion = legacyFilter;
            else if (VALID_ALBUM_RARITY.has(legacyFilter)) defaults.rarity = legacyFilter;
        }
        return defaults;
    }

    function createInitialStore(nowMs = Date.now()) {
        return {
            version: 2,
            activeTab: 'sobres',
            albumFilters: createDefaultAlbumFilters(),
            settings: createDefaultSettings(),
            rankingMode: 'online',
            activeAccountEmail: null,
            guestProfile: createDefaultProfile('Santi'),
            savedAccounts: {},
            onlineRanking: [],
            offlineRanking: [],
            pendingSyncQueue: [],
            maxObservedDate: getDayKey(nowMs),
            maxObservedTimestamp: nowMs
        };
    }

    function sanitizeStore(raw, nowMs = Date.now()) {
        const base = createInitialStore(nowMs);
        if (!raw || typeof raw !== 'object') return base;

        const savedAccounts = {};
        if (raw.savedAccounts && typeof raw.savedAccounts === 'object' && !Array.isArray(raw.savedAccounts)) {
            for (const [emailKey, acc] of Object.entries(raw.savedAccounts)) {
                if (!acc || typeof acc !== 'object') continue;
                const email = String(acc.email || emailKey).trim().toLowerCase();
                if (!email || !email.includes('@')) continue;
                if (typeof acc.passwordHash !== 'string' || typeof acc.passwordSalt !== 'string') continue;
                const name = String(acc.name || 'Santi').trim().slice(0, 24) || 'Santi';
                savedAccounts[email] = {
                    name,
                    email,
                    passwordSalt: acc.passwordSalt,
                    passwordHash: acc.passwordHash,
                    profile: sanitizeProfile(acc.profile, name, `account:${email}`)
                };
            }
        }

        const activeEmail = typeof raw.activeAccountEmail === 'string' && savedAccounts[raw.activeAccountEmail]
            ? raw.activeAccountEmail
            : null;

        const todayKey = getDayKey(nowMs);
        const rawMaxDate = isValidDayKey(raw.maxObservedDate) ? raw.maxObservedDate : todayKey;
        const maxObservedDate = rawMaxDate > todayKey ? rawMaxDate : todayKey;
        const rawMaxTs = typeof raw.maxObservedTimestamp === 'number' && Number.isFinite(raw.maxObservedTimestamp)
            ? raw.maxObservedTimestamp
            : nowMs;
        const maxObservedTimestamp = Math.max(rawMaxTs, nowMs);

        return {
            version: 2,
            activeTab: VALID_TABS.has(raw.activeTab) ? raw.activeTab : 'sobres',
            albumFilters: sanitizeAlbumFilters(raw.albumFilters, raw.albumFilter),
            settings: sanitizeSettings(raw.settings),
            rankingMode: raw.rankingMode === 'offline' ? 'offline' : 'online',
            activeAccountEmail: activeEmail,
            guestProfile: sanitizeProfile(raw.guestProfile, 'Santi', 'guest'),
            savedAccounts,
            onlineRanking: sanitizeRankingList(raw.onlineRanking),
            offlineRanking: sanitizeRankingList(raw.offlineRanking),
            pendingSyncQueue: sanitizeRankingList(raw.pendingSyncQueue),
            maxObservedDate,
            maxObservedTimestamp
        };
    }

    function serializeStore(store) {
        const accountsOut = {};
        for (const [email, acc] of Object.entries(store.savedAccounts || {})) {
            accountsOut[email] = {
                name: acc.name,
                email: acc.email,
                passwordSalt: acc.passwordSalt,
                passwordHash: acc.passwordHash,
                profile: serializeProfile(acc.profile)
            };
        }

        return {
            version: 2,
            activeTab: store.activeTab,
            albumFilters: sanitizeAlbumFilters(store.albumFilters),
            settings: sanitizeSettings(store.settings),
            rankingMode: store.rankingMode,
            activeAccountEmail: store.activeAccountEmail,
            guestProfile: serializeProfile(store.guestProfile),
            savedAccounts: accountsOut,
            onlineRanking: store.onlineRanking,
            offlineRanking: store.offlineRanking,
            pendingSyncQueue: store.pendingSyncQueue,
            maxObservedDate: store.maxObservedDate,
            maxObservedTimestamp: store.maxObservedTimestamp
        };
    }

    function signEnvelope(store) {
        const json = JSON.stringify(serializeStore(store));
        const data = encodeUtf8Base64(json);
        const sig = hmacSha256Hex(INTEGRITY_SECRET, data);
        return JSON.stringify({ v: 2, data, sig });
    }

    function verifyAndParseEnvelope(rawString, nowMs = Date.now()) {
        if (!rawString || typeof rawString !== 'string') {
            return { ok: true, tampered: false, store: createInitialStore(nowMs) };
        }
        try {
            const parsed = JSON.parse(rawString);
            if (!parsed || parsed.v !== 2 || typeof parsed.data !== 'string' || typeof parsed.sig !== 'string') {
                return { ok: false, tampered: true, store: createInitialStore(nowMs) };
            }
            const expectedSig = hmacSha256Hex(INTEGRITY_SECRET, parsed.data);
            if (!constantTimeEquals(parsed.sig, expectedSig)) {
                return { ok: false, tampered: true, store: createInitialStore(nowMs) };
            }
            const decodedJson = decodeUtf8Base64(parsed.data);
            const inner = JSON.parse(decodedJson);
            return { ok: true, tampered: false, store: sanitizeStore(inner, nowMs) };
        } catch (_err) {
            return { ok: false, tampered: true, store: createInitialStore(nowMs) };
        }
    }

    function loadStore(storageBackend = typeof localStorage !== 'undefined' ? localStorage : null, nowMs = Date.now()) {
        if (!storageBackend) {
            return { store: createInitialStore(nowMs), tampered: false };
        }
        try {
            const rawV2 = storageBackend.getItem(STORAGE_KEY);
            if (rawV2 !== null) {
                const verified = verifyAndParseEnvelope(rawV2, nowMs);
                return { store: verified.store, tampered: verified.tampered };
            }
            // No confiar en el antiguo v1 editable sin firma; limpiarlo si existe
            const legacy = storageBackend.getItem(LEGACY_STORAGE_KEY);
            if (legacy !== null) {
                storageBackend.removeItem(LEGACY_STORAGE_KEY);
            }
            return { store: createInitialStore(nowMs), tampered: false };
        } catch (_err) {
            return { store: createInitialStore(nowMs), tampered: false };
        }
    }

    function saveStore(store, storageBackend = typeof localStorage !== 'undefined' ? localStorage : null) {
        if (!storageBackend) return;
        try {
            storageBackend.setItem(STORAGE_KEY, signEnvelope(store));
        } catch (err) {
            console.error('Error guardando estado local:', err);
        }
    }

    function getActiveOwnerKey(store) {
        return store.activeAccountEmail ? `account:${store.activeAccountEmail}` : 'guest';
    }

    function getActiveProfile(store) {
        if (store.activeAccountEmail && store.savedAccounts[store.activeAccountEmail]) {
            return store.savedAccounts[store.activeAccountEmail].profile;
        }
        return store.guestProfile;
    }

    function getActiveAccount(store) {
        if (store.activeAccountEmail && store.savedAccounts[store.activeAccountEmail]) {
            const acc = store.savedAccounts[store.activeAccountEmail];
            return { name: acc.name, email: acc.email };
        }
        return null;
    }

    function detectClockRollback(store, nowMs = Date.now()) {
        const today = getDayKey(nowMs);
        if (today < store.maxObservedDate || nowMs < (store.maxObservedTimestamp - 60000)) {
            return true;
        }
        return false;
    }

    function updateMonotonicClock(store, nowMs = Date.now()) {
        const today = getDayKey(nowMs);
        if (today > store.maxObservedDate) store.maxObservedDate = today;
        if (nowMs > store.maxObservedTimestamp) store.maxObservedTimestamp = nowMs;
    }

    function checkDailyClaimStatus(store, nowMs = Date.now()) {
        const profile = getActiveProfile(store);
        const today = getDayKey(nowMs);
        const rollback = detectClockRollback(store, nowMs);
        if (rollback) {
            return {
                canClaim: false,
                reason: 'clock_rollback',
                claimedToday: false,
                today,
                streak: profile.dailyStreak,
                nextDay: profile.dailyStreak >= 7 ? 1 : profile.dailyStreak + 1
            };
        }
        updateMonotonicClock(store, nowMs);

        const lastDate = profile.lastDailyClaimDate;
        const alreadyClaimedOrFuture = Boolean(lastDate && lastDate >= today);
        const streak = Number(profile.dailyStreak || 0);
        const nextDay = alreadyClaimedOrFuture ? streak : (streak >= 7 ? 1 : streak + 1);

        return {
            canClaim: !alreadyClaimedOrFuture,
            reason: alreadyClaimedOrFuture ? 'already_claimed' : 'ready',
            claimedToday: alreadyClaimedOrFuture,
            today,
            streak,
            nextDay
        };
    }

    const storageExport = Object.freeze({
        STORAGE_KEY,
        VALID_TABS,
        VALID_ALBUM_STATUS,
        VALID_ALBUM_EXPANSION,
        VALID_ALBUM_RARITY,
        VALID_ALBUM_SORT,
        VALID_LANGUAGES,
        VALID_COLORBLIND_MODES,
        createDefaultAlbumFilters,
        createDefaultSettings,
        getDayKey,
        getPreviousDayKey,
        createDefaultProfile,
        createInitialStore,
        serializeProfile,
        sanitizeProfile,
        signEnvelope,
        verifyAndParseEnvelope,
        loadStore,
        saveStore,
        generateSaltHex,
        hashPassword,
        getActiveOwnerKey,
        getActiveProfile,
        getActiveAccount,
        detectClockRollback,
        updateMonotonicClock,
        checkDailyClaimStatus
    });

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = storageExport;
    } else {
        root.__SANTI_TCG_MODULES__ = root.__SANTI_TCG_MODULES__ || {};
        root.__SANTI_TCG_MODULES__.storage = storageExport;
    }
})(typeof globalThis !== 'undefined' ? globalThis : this);
