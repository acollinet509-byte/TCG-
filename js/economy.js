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
        if (catalog.RETIRED_EXPANSIONS && catalog.RETIRED_EXPANSIONS.has(expansion)) {
            return { ok: false, reason: 'Esta expansión limitada ya no se vende en la tienda.' };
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

    function selectVariedCard(candidates, state, excludeIds, rng = Math.random) {
        if (!Array.isArray(candidates) || candidates.length === 0) return null;

        let pool = candidates;
        if (excludeIds && excludeIds.size > 0) {
            const freshInPack = candidates.filter(c => !excludeIds.has(c.id));
            if (freshInPack.length > 0) {
                pool = freshInPack;
            }
        }

        // Prioriza variedad en el álbum: 75% de chance de elegir entre las cartas con menos copias en tu colección
        const collection = state && state.collection && typeof state.collection === 'object' ? state.collection : null;
        if (collection && pool.length > 1 && rng() < 0.75) {
            let minOwned = Infinity;
            for (const c of pool) {
                const qty = Number(collection[c.id] || 0);
                if (qty < minOwned) minOwned = qty;
            }
            const leastOwned = pool.filter(c => Number(collection[c.id] || 0) === minOwned);
            if (leastOwned.length > 0) {
                return leastOwned[Math.floor(rng() * leastOwned.length)];
            }
        }

        return pool[Math.floor(rng() * pool.length)];
    }

    function pickByRarityOrFallback(pool, targetRarity, fallbackOrder, rng = Math.random, state = null, excludeIds = null) {
        const direct = pool.filter(c => c.rarity === targetRarity);
        if (direct.length > 0) {
            return selectVariedCard(direct, state, excludeIds, rng);
        }
        for (const fallbackRarity of fallbackOrder) {
            const candidate = pool.filter(c => c.rarity === fallbackRarity);
            if (candidate.length > 0) {
                return selectVariedCard(candidate, state, excludeIds, rng);
            }
        }
        return selectVariedCard(pool, state, excludeIds, rng);
    }

    function pickRandomCardForExpansion(expansion, state, rng = Math.random, excludeIds = null) {
        if (!state.uniqueRedCardFound && rng() < (1 / 4000)) {
            state.uniqueRedCardFound = true;
            return catalog.UNIQUE_RED_CARD;
        }

        if (expansion === 'aura_fighters' && rng() < (1 / 3600)) {
            const specialPair = catalog.CARDS_CATALOG.filter(c => ULTRA_300_SET.has(c.id));
            if (specialPair.length > 0) {
                return selectVariedCard(specialPair, state, excludeIds, rng);
            }
        }

        const pool = catalog.CARDS_CATALOG.filter(
            c => c.expansion === expansion && c.rarity !== 'unique' && !ULTRA_300_SET.has(c.id)
        );

        // Dragon Kingdom: rare base frecuente, épica mejorada para más variedad, ultra y legendaria difíciles
        if (expansion === 'dragon_kingdom') {
            const roll = rng();
            let targetRarity = 'rare';
            if (roll < 1 / 1400) targetRarity = 'legendary';
            else if (roll < (1 / 1400) + (1 / 500)) targetRarity = 'ultra_rare';
            else if (roll < (1 / 1400) + (1 / 500) + (1 / 20)) targetRarity = 'epic';
            const candidates = pool.filter(c => c.rarity === targetRarity);
            const activePool = candidates.length > 0 ? candidates : pool;
            return selectVariedCard(activePool, state, excludeIds, rng);
        }

        // Probabilidades equilibradas con mayor variedad en cartas poco comunes y raras
        const roll = rng();
        const hasTop10 = pool.some(c => c.rarity === 'top10');
        let targetRarity = 'common';
        const pTop10 = hasTop10 ? (1 / 2800) : 0;
        const pLeg = pTop10 + (1 / 2000);
        const pUltra = pLeg + (1 / 800);
        const pEpic = pUltra + (1 / 160);
        const pRare = pEpic + (1 / 42);
        const pUncommon = pRare + (1 / 12);

        if (hasTop10 && roll < pTop10) targetRarity = 'top10';
        else if (roll < pLeg) targetRarity = 'legendary';
        else if (roll < pUltra) targetRarity = 'ultra_rare';
        else if (roll < pEpic) targetRarity = 'epic';
        else if (roll < pRare) targetRarity = 'rare';
        else if (roll < pUncommon) targetRarity = 'uncommon';

        return pickByRarityOrFallback(pool, targetRarity, ['common', 'uncommon', 'rare'], rng, state, excludeIds);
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

        const usedIds = new Set();
        const firstCard = selectVariedCard(firstPool, state, usedIds, rng);
        if (firstCard) usedIds.add(firstCard.id);

        const cards = [{
            card: firstCard,
            revealed: false
        }];

        for (let i = 1; i < 5; i++) {
            const picked = pickRandomCardForExpansion(expansion, state, rng, usedIds);
            if (picked) usedIds.add(picked.id);
            cards.push({
                card: picked,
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

    function isPassActive(passEntry, nowMs = Date.now()) {
        if (!passEntry || typeof passEntry !== 'object') return false;
        const season = catalog.PASS_SEASON || '1.0.1';
        if (passEntry.season && passEntry.season !== season) return false;
        if (passEntry.expiresAt === null) return true;
        return typeof passEntry.expiresAt === 'number' && Number.isFinite(passEntry.expiresAt) && nowMs < passEntry.expiresAt;
    }

    function getBestActivePassBonus(profile, nowMs = Date.now()) {
        const passes = (profile && profile.passes) || {};
        let bestDef = null;
        let bestRate = 0;
        for (const def of (catalog.PASS_DEFINITIONS || [])) {
            if (isPassActive(passes[def.id], nowMs) && def.coinBonusRate > bestRate) {
                bestRate = def.coinBonusRate;
                bestDef = def;
            }
        }
        return { passDef: bestDef, rate: bestRate };
    }

    function computePackCoinBonus(expansion, profile, nowMs = Date.now()) {
        const packPrice = getPackPrice(expansion);
        if (!packPrice) return { bonus: 0, rate: 0, passDef: null };
        const { passDef, rate } = getBestActivePassBonus(profile, nowMs);
        if (!rate) return { bonus: 0, rate: 0, passDef: null };
        return { bonus: roundMoney(packPrice * rate), rate, passDef };
    }

    function computePassDailyCoinReward(passId, streakDay) {
        const rewards = catalog.DAILY_REWARDS || [10, 15, 20, 25, 30, 40, 50];
        const idx = Math.max(0, Math.min(rewards.length - 1, (Number(streakDay) || 1) - 1));
        const normal = Number(rewards[idx] || 10);
        const caballero = roundMoney(normal * 2);
        const dragon = roundMoney(caballero * 1.05);
        const mitico = roundMoney(dragon * 1.10);
        const legendario = (idx + 1) === 7
            ? 2222
            : roundMoney((normal + caballero + dragon + mitico) * 1.30);

        const map = { caballero, dragon, mitico, legendario };
        return Object.prototype.hasOwnProperty.call(map, passId) ? map[passId] : 0;
    }

    function pickPassRewardCard(passDef, rng = Math.random) {
        if (!passDef || !Array.isArray(passDef.rarities) || passDef.rarities.length === 0) return null;
        const weightsByLength = {
            3: [0.55, 0.32, 0.13],
            4: [0.38, 0.30, 0.20, 0.12]
        };
        const weights = weightsByLength[passDef.rarities.length];
        let chosenRarity = passDef.rarities[0];
        if (weights) {
            const roll = rng();
            let acc = 0;
            for (let i = 0; i < passDef.rarities.length; i++) {
                acc += weights[i];
                if (roll < acc) {
                    chosenRarity = passDef.rarities[i];
                    break;
                }
            }
        } else {
            chosenRarity = passDef.rarities[Math.floor(rng() * passDef.rarities.length)];
        }
        const pool = catalog.CARDS_CATALOG.filter(c => c.rarity === chosenRarity);
        if (pool.length > 0) return pool[Math.floor(rng() * pool.length)];
        const fallback = catalog.CARDS_CATALOG.filter(c => passDef.rarities.includes(c.rarity));
        return fallback.length > 0 ? fallback[Math.floor(rng() * fallback.length)] : null;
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
        computeDuplicatesSaleSummary,
        isPassActive,
        getBestActivePassBonus,
        computePackCoinBonus,
        computePassDailyCoinReward,
        pickPassRewardCard
    });

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = economyExport;
    } else {
        root.__SANTI_TCG_MODULES__ = root.__SANTI_TCG_MODULES__ || {};
        root.__SANTI_TCG_MODULES__.economy = economyExport;
    }
})(typeof globalThis !== 'undefined' ? globalThis : this);
