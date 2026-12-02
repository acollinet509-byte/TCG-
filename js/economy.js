(function initEconomyModule(root) {
    'use strict';

    const catalog = (typeof require === 'function' && typeof module !== 'undefined' && module.exports)
        ? require('./catalog.js')
        : root.__SANTI_TCG_MODULES__.catalog;

    const ULTRA_300_SET = new Set(catalog.ULTRA_RARE_300_IDS);

    function roundMoney(amount) {
        return Number(Number(amount).toFixed(2));
    }

    function formatMoney(val) {
        return '$' + Number(val || 0).toLocaleString('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    }

    function isValidExpansion(expansion) {
        return typeof expansion === 'string' &&
            Object.prototype.hasOwnProperty.call(catalog.PACK_PRICES, expansion);
    }

    function getPackPrice(expansion) {
        if (!isValidExpansion(expansion)) return null;
        return catalog.PACK_PRICES[expansion];
    }

    function getCardSellPrice(card) {
        if (!card || typeof card.price !== 'number' || !Number.isFinite(card.price) || card.price < 0) {
            return 0;
        }
        return roundMoney(card.price * catalog.SELL_RATE);
    }

    function validatePackPurchase(expansion, count, currentBalance) {
        if (!isValidExpansion(expansion)) {
            return { ok: false, reason: 'Expansión de sobre inválida.' };
        }
        if (typeof count !== 'number' || !Number.isInteger(count) || count <= 0 || count > catalog.MAX_PACKS_PER_PURCHASE) {
            return { ok: false, reason: `La cantidad de sobres debe ser un entero entre 1 y ${catalog.MAX_PACKS_PER_PURCHASE}.` };
        }
        const unitPrice = getPackPrice(expansion);
        if (typeof unitPrice !== 'number' || !Number.isFinite(unitPrice) || unitPrice <= 0) {
            return { ok: false, reason: 'Precio de sobre inválido.' };
        }
        const totalCost = roundMoney(unitPrice * count);
        if (!Number.isFinite(totalCost) || totalCost <= 0) {
            return { ok: false, reason: 'Total de compra inválido.' };
        }
        const safeBalance = Number(currentBalance);
        if (!Number.isFinite(safeBalance) || safeBalance < totalCost) {
            return { ok: false, reason: 'Saldo insuficiente para comprar este sobre.' };
        }
        return { ok: true, unitPrice, totalCost };
    }

    function pickByRarityOrFallback(pool, targetRarity, fallbackOrder, rng = Math.random) {
        const direct = pool.filter(c => c.rarity === targetRarity);
        if (direct.length > 0) {
            return direct[Math.floor(rng() * direct.length)];
        }
        for (const fallbackRarity of fallbackOrder) {
            const candidate = pool.filter(c => c.rarity === fallbackRarity);
            if (candidate.length > 0) {
                return candidate[Math.floor(rng() * candidate.length)];
            }
        }
        return pool[Math.floor(rng() * pool.length)];
    }

    function pickRandomCardForExpansion(expansion, state, rng = Math.random) {
        if (!state.uniqueRedCardFound && rng() < (1 / 4000)) {
            state.uniqueRedCardFound = true;
            return catalog.UNIQUE_RED_CARD;
        }

        if (expansion === 'aura_fighters' && rng() < (1 / 3600)) {
            const specialPair = catalog.CARDS_CATALOG.filter(c => ULTRA_300_SET.has(c.id));
            if (specialPair.length > 0) {
                return specialPair[Math.floor(rng() * specialPair.length)];
            }
        }

        const pool = catalog.CARDS_CATALOG.filter(
            c => c.expansion === expansion && c.rarity !== 'unique' && !ULTRA_300_SET.has(c.id)
        );

        // Dragon Kingdom: rare base frecuente, épica moderada, ultra y legendaria muy difíciles
        if (expansion === 'dragon_kingdom') {
            const roll = rng();
            let targetRarity = 'rare';
            if (roll < 1 / 1400) targetRarity = 'legendary';
            else if (roll < (1 / 1400) + (1 / 500)) targetRarity = 'ultra_rare';
            else if (roll < (1 / 1400) + (1 / 500) + (1 / 25)) targetRarity = 'epic';
            const candidates = pool.filter(c => c.rarity === targetRarity);
            const activePool = candidates.length > 0 ? candidates : pool;
            return activePool[Math.floor(rng() * activePool.length)];
        }

        // Probabilidades equilibradas: cartas medias accesibles y cartas muy caras difíciles
        const roll = rng();
        const hasTop10 = pool.some(c => c.rarity === 'top10');
        let targetRarity = 'common';
        const pTop10 = hasTop10 ? (1 / 2800) : 0;
        const pLeg = pTop10 + (1 / 2000);
        const pUltra = pLeg + (1 / 800);
        const pEpic = pUltra + (1 / 160);
        const pRare = pEpic + (1 / 48);
        const pUncommon = pRare + (1 / 16);

        if (hasTop10 && roll < pTop10) targetRarity = 'top10';
        else if (roll < pLeg) targetRarity = 'legendary';
        else if (roll < pUltra) targetRarity = 'ultra_rare';
        else if (roll < pEpic) targetRarity = 'epic';
        else if (roll < pRare) targetRarity = 'rare';
        else if (roll < pUncommon) targetRarity = 'uncommon';

        return pickByRarityOrFallback(pool, targetRarity, ['common', 'uncommon', 'rare'], rng);
    }

    function createPack(expansion, state, rng = Math.random) {
        if (!isValidExpansion(expansion)) {
            throw new Error(`Expansión inválida: ${expansion}`);
        }
        state.packsOpened = Number(state.packsOpened || 0) + 1;
        const pool = catalog.CARDS_CATALOG.filter(
            c => c.expansion === expansion && c.rarity !== 'unique' && !ULTRA_300_SET.has(c.id)
        );
        const baseRarity = expansion === 'dragon_kingdom' ? 'rare' : 'common';
        const basePool = pool.filter(c => c.rarity === baseRarity);
        const firstPool = basePool.length > 0 ? basePool : pool;

        const cards = [{
            card: firstPool[Math.floor(rng() * firstPool.length)],
            revealed: false
        }];

        for (let i = 1; i < 5; i++) {
            cards.push({
                card: pickRandomCardForExpansion(expansion, state, rng),
                revealed: false
            });
        }

        const hitTop10 = cards.some(x => x.card.rarity === 'top10');
        const hitLeg = cards.some(x => x.card.rarity === 'legendary' || x.card.rarity === 'unique');

        return {
            packNumber: state.packsOpened,
            expansion,
            cards,
            hitTop10,
            hitLeg
        };
    }

    function computeCollectionValue(collection) {
        let sum = 0;
        for (const [id, qty] of Object.entries(collection || {})) {
            const safeQty = Number(qty);
            if (Number.isInteger(safeQty) && safeQty > 0) {
                const c = catalog.CARDS_BY_ID[id];
                if (c) sum += c.price * safeQty;
            }
        }
        return roundMoney(sum);
    }

    function computeNetWorth(balance, collection) {
        return roundMoney(Number(balance || 0) + computeCollectionValue(collection));
    }

    function computeDuplicatesSaleSummary(collection) {
        let totalDuplicates = 0;
        let totalEarned = 0;
        const soldEntries = [];
        for (const [id, rawQty] of Object.entries(collection || {})) {
            const qty = Number(rawQty);
            if (!Number.isInteger(qty) || qty <= 1) continue;
            const card = catalog.CARDS_BY_ID[id];
            if (!card) continue;
            const excess = qty - 1;
            const earned = roundMoney(getCardSellPrice(card) * excess);
            totalDuplicates += excess;
            totalEarned = roundMoney(totalEarned + earned);
            soldEntries.push({ card, excess, earned });
        }
        return { totalDuplicates, totalEarned, soldEntries };
    }

    const economyExport = Object.freeze({
        roundMoney,
        formatMoney,
        isValidExpansion,
        getPackPrice,
        getCardSellPrice,
        validatePackPurchase,
        pickRandomCardForExpansion,
        createPack,
        computeCollectionValue,
        computeNetWorth,
        computeDuplicatesSaleSummary
    });

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = economyExport;
    } else {
        root.__SANTI_TCG_MODULES__ = root.__SANTI_TCG_MODULES__ || {};
        root.__SANTI_TCG_MODULES__.economy = economyExport;
    }
})(typeof globalThis !== 'undefined' ? globalThis : this);
