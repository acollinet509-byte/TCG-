(function initBattleModule(root) {
    'use strict';

    const catalog = (typeof require === 'function' && typeof module !== 'undefined' && module.exports)
        ? require('./catalog.js')
        : root.__SANTI_TCG_MODULES__.catalog;

    const LOANER_CARD_IDS = Object.freeze(['xm-01', 'pb-01', 'af-01']);

    const BOT_TIERS = Object.freeze({
        rookie: Object.freeze({
            id: 'rookie',
            name: 'Elfo Nevado',
            title: 'Bot Novato',
            badge: 'NV. 1 • Común / Poco Común',
            reward: 3.00,
            rarities: Object.freeze(['common', 'common', 'uncommon'])
        }),
        veteran: Object.freeze({
            id: 'veteran',
            name: 'Domador Boreal',
            title: 'Bot Veterano',
            badge: 'NV. 2 • Poco Común / Rara / Épica',
            reward: 6.00,
            rarities: Object.freeze(['uncommon', 'rare', 'epic'])
        }),
        master: Object.freeze({
            id: 'master',
            name: 'Dragón Estelar',
            title: 'Bot Maestro',
            badge: 'NV. 3 • Rara / Épica / Ultra-Legendaria',
            reward: 12.00,
            rarities: Object.freeze(['rare', 'epic', 'ultra_rare', 'legendary'])
        })
    });

    const BASE_STATS_BY_RARITY = Object.freeze({
        common: Object.freeze({ hp: 80, atk: 20, def: 8 }),
        uncommon: Object.freeze({ hp: 102, atk: 26, def: 11 }),
        rare: Object.freeze({ hp: 128, atk: 34, def: 15 }),
        epic: Object.freeze({ hp: 158, atk: 44, def: 19 }),
        ultra_rare: Object.freeze({ hp: 192, atk: 56, def: 24 }),
        legendary: Object.freeze({ hp: 235, atk: 70, def: 30 }),
        top10: Object.freeze({ hp: 255, atk: 76, def: 32 }),
        unique: Object.freeze({ hp: 310, atk: 98, def: 38 })
    });

    const ELEMENT_GROUPS = Object.freeze({
        fire: new Set(['fuego', 'solar', 'luz', 'dulce', 'festivo']),
        water: new Set(['agua', 'hielo', 'invierno', 'aurora']),
        nature: new Set(['bosque', 'viento', 'cielo']),
        energy: new Set(['eléctrico', 'aura', 'cuántico']),
        earth: new Set(['tierra', 'acero', 'destino']),
        cosmic: new Set(['sombra', 'vacío', 'astral', 'éter', 'cosmos', 'tiempo', 'veneno'])
    });

    const ADVANTAGES = Object.freeze({
        fire: new Set(['nature', 'water']),
        water: new Set(['fire', 'earth']),
        nature: new Set(['water', 'energy']),
        energy: new Set(['water', 'earth']),
        earth: new Set(['fire', 'energy']),
        cosmic: new Set()
    });

    const GROUP_ICONS = Object.freeze({
        fire: '🔥',
        water: '❄️',
        nature: '🌿',
        energy: '⚡',
        earth: '🪨',
        cosmic: '🌑'
    });

    function resolveElementGroup(elementStr) {
        const words = String(elementStr || '').toLowerCase().split(/\s+/);
        for (const word of words) {
            for (const [group, set] of Object.entries(ELEMENT_GROUPS)) {
                if (set.has(word)) return group;
            }
        }
        return 'nature';
    }

    function getCardHash(cardId) {
        let h = 0;
        const s = String(cardId || '');
        for (let i = 0; i < s.length; i++) {
            h = ((h * 31) + s.charCodeAt(i)) >>> 0;
        }
        return h;
    }

    function getCardBattleStats(card) {
        const base = BASE_STATS_BY_RARITY[card.rarity] || BASE_STATS_BY_RARITY.common;
        const hash = getCardHash(card.id);
        const group = resolveElementGroup(card.element);
        return {
            hp: base.hp + (hash % 9),
            atk: base.atk + ((hash >> 3) % 5),
            def: base.def + ((hash >> 6) % 4),
            group,
            icon: GROUP_ICONS[group] || '✦',
            specialName: `Furia ${card.element.split(' ')[0]}`
        };
    }

    function getTypeMultiplier(attackerGroup, defenderGroup) {
        const strongSet = ADVANTAGES[attackerGroup];
        if (strongSet && strongSet.has(defenderGroup)) {
            return 1.25;
        }
        return 1.0;
    }

    function createFighter(card, uid) {
        const stats = getCardBattleStats(card);
        return {
            uid,
            card,
            stats,
            maxHp: stats.hp,
            hp: stats.hp,
            energy: 25,
            defending: false,
            alive: true
        };
    }

    function pickBotTeam(difficulty, rng = Math.random) {
        const tier = BOT_TIERS[difficulty] || BOT_TIERS.rookie;
        const picked = [];
        const usedIds = new Set();

        for (let i = 0; i < 3; i++) {
            let targetRarity;
            if (difficulty === 'master' && i === 2) {
                targetRarity = rng() < 0.35 ? 'legendary' : 'ultra_rare';
            } else {
                targetRarity = tier.rarities[Math.min(i, tier.rarities.length - 1)];
            }
            const pool = catalog.CARDS_CATALOG.filter(
                c => c.rarity === targetRarity && !usedIds.has(c.id)
            );
            const fallbackPool = catalog.CARDS_CATALOG.filter(
                c => c.rarity !== 'unique' && !usedIds.has(c.id)
            );
            const activePool = pool.length > 0 ? pool : fallbackPool;
            const chosen = activePool[Math.floor(rng() * activePool.length)];
            usedIds.add(chosen.id);
            picked.push(chosen);
        }
        return picked;
    }

    function validateOwnedTeam(cardIds, collection) {
        if (!Array.isArray(cardIds) || cardIds.length !== 3) {
            return { ok: false, message: 'Elegí exactamente 3 cartas para combatir.' };
        }
        const needed = new Map();
        const cards = [];
        for (const id of cardIds) {
            const card = catalog.CARDS_BY_ID[id];
            if (!card) return { ok: false, message: 'Carta inválida en tu equipo.' };
            const count = (needed.get(id) || 0) + 1;
            const owned = Number((collection && collection[id]) || 0);
            if (owned < count) {
                return { ok: false, message: `No tenés suficientes copias de ${card.name} para tu equipo.` };
            }
            needed.set(id, count);
            cards.push(card);
        }
        return { ok: true, cards };
    }

    function autoSelectBestTeam(collection) {
        const ownedExpanded = [];
        for (const [id, rawQty] of Object.entries(collection || {})) {
            const qty = Number(rawQty);
            const card = catalog.CARDS_BY_ID[id];
            if (!card || !Number.isInteger(qty) || qty <= 0) continue;
            const stats = getCardBattleStats(card);
            const power = stats.hp + stats.atk * 3 + stats.def * 2;
            const copiesToAdd = Math.min(qty, 3);
            for (let i = 0; i < copiesToAdd; i++) {
                ownedExpanded.push({ card, power });
            }
        }
        ownedExpanded.sort((a, b) => b.power - a.power);
        return ownedExpanded.slice(0, 3).map(x => x.card.id);
    }

    function createBattleMatch({ playerCardIds, useLoaner = false, difficulty = 'rookie', collection = {}, rng = Math.random }) {
        const tier = BOT_TIERS[difficulty];
        if (!tier) {
            return { ok: false, message: 'Dificultad de bot inválida.' };
        }

        let playerCards;
        if (useLoaner) {
            playerCards = LOANER_CARD_IDS.map(id => catalog.CARDS_BY_ID[id]);
        } else {
            const validation = validateOwnedTeam(playerCardIds, collection);
            if (!validation.ok) return validation;
            playerCards = validation.cards;
        }

        const botCards = pickBotTeam(difficulty, rng);
        const playerTeam = playerCards.map((c, idx) => createFighter(c, `p-${idx}`));
        const botTeam = botCards.map((c, idx) => createFighter(c, `b-${idx}`));

        return {
            ok: true,
            match: {
                id: `btl-${Date.now()}-${Math.floor(rng() * 10000)}`,
                difficulty: tier.id,
                botName: tier.name,
                botTitle: tier.title,
                reward: tier.reward,
                rewardClaimed: false,
                useLoaner: Boolean(useLoaner),
                turn: 1,
                status: 'player_turn',
                playerTeam,
                botTeam,
                playerActiveIndex: 0,
                botActiveIndex: 0,
                log: [`⚔️ ¡Comienza el combate contra ${tier.name} (${tier.title})!`]
            }
        };
    }

    function calculateDamage(attacker, defender, isSpecial, rng) {
        const powerMultiplier = isSpecial ? 1.65 : 1.0;
        const typeMult = getTypeMultiplier(attacker.stats.group, defender.stats.group);
        const critChance = attacker.stats.group === 'cosmic' ? 0.27 : 0.12;
        const isCrit = rng() < critChance;
        const critMult = isCrit ? 1.5 : 1.0;
        const variance = 0.92 + rng() * 0.16;

        const raw = attacker.stats.atk * powerMultiplier * typeMult * critMult * variance;
        const defBonus = defender.stats.group === 'earth' && defender.defending ? 1.2 : 1.0;
        const mitigation = defender.stats.def * 0.55 * defBonus;
        let dmg = Math.max(8, Math.round(raw - mitigation));

        const blocked = defender.defending;
        if (blocked) {
            dmg = Math.max(4, Math.round(dmg * 0.45));
        }

        return {
            damage: dmg,
            isCrit,
            typeAdvantage: typeMult > 1,
            blocked
        };
    }

    function findNextAliveIndex(team, currentIndex) {
        for (let i = 0; i < team.length; i++) {
            if (i !== currentIndex && team[i].alive) return i;
        }
        return -1;
    }

    function executeAttackMove(match, side, isSpecial, rng) {
        const isPlayer = side === 'player';
        const attackerTeam = isPlayer ? match.playerTeam : match.botTeam;
        const defenderTeam = isPlayer ? match.botTeam : match.playerTeam;
        const attackerIdx = isPlayer ? match.playerActiveIndex : match.botActiveIndex;
        const defenderIdx = isPlayer ? match.botActiveIndex : match.playerActiveIndex;

        const attacker = attackerTeam[attackerIdx];
        const defender = defenderTeam[defenderIdx];
        const attackerSide = isPlayer ? 'player' : 'bot';
        const defenderSide = isPlayer ? 'bot' : 'player';

        if (isSpecial) {
            if (attacker.energy < 60) {
                return { ok: false, message: 'Necesitás al menos 60 de Energía para usar el Golpe Especial.' };
            }
            attacker.energy -= 60;
        } else {
            attacker.energy = Math.min(100, attacker.energy + 35);
        }

        const hit = calculateDamage(attacker, defender, isSpecial, rng);
        defender.hp = Math.max(0, defender.hp - hit.damage);
        // El escudo del defensor se consume al recibir el golpe
        defender.defending = false;

        const events = [
            { type: isSpecial ? 'special' : 'attack', side: attackerSide },
            {
                type: 'hit',
                side: defenderSide,
                damage: hit.damage,
                isCrit: hit.isCrit,
                typeAdvantage: hit.typeAdvantage,
                blocked: hit.blocked
            }
        ];

        const tags = [];
        if (hit.isCrit) tags.push('¡CRÍTICO!');
        if (hit.typeAdvantage) tags.push('¡Ventaja x1.25!');
        if (hit.blocked) tags.push('Bloqueado');
        const extra = tags.length ? ` (${tags.join(', ')})` : '';
        const moveLabel = isSpecial ? attacker.stats.specialName : 'Ataque Rápido';

        match.log.unshift(
            `${isPlayer ? '🟢' : '🔴'} ${attacker.card.name} usó ${moveLabel} e hizo ${hit.damage} de daño a ${defender.card.name}${extra}.`
        );

        let koDefender = false;
        if (defender.hp <= 0) {
            defender.alive = false;
            koDefender = true;
            events.push({ type: 'ko', side: defenderSide, cardName: defender.card.name });
            match.log.unshift(`💥 ¡${defender.card.name} quedó fuera de combate!`);

            const nextIdx = findNextAliveIndex(defenderTeam, defenderIdx);
            if (nextIdx >= 0) {
                if (isPlayer) match.botActiveIndex = nextIdx;
                else match.playerActiveIndex = nextIdx;
                const nextFighter = defenderTeam[nextIdx];
                events.push({ type: 'enter', side: defenderSide, cardName: nextFighter.card.name });
                match.log.unshift(`➡️ ${isPlayer ? match.botName : 'Tu equipo'} envía a ${nextFighter.card.name}.`);
            } else {
                match.status = isPlayer ? 'victory' : 'defeat';
                match.log.unshift(
                    isPlayer
                        ? `🏆 ¡Victoria! Derrotaste a ${match.botName} y ganaste $${match.reward.toFixed(2)}.`
                        : `💀 Derrota... ${match.botName} ganó este duelo.`
                );
            }
        }

        if (match.log.length > 30) match.log.length = 30;
        return { ok: true, events, koDefender };
    }

    function executeDefendMove(match, side) {
        const isPlayer = side === 'player';
        const team = isPlayer ? match.playerTeam : match.botTeam;
        const fighter = team[isPlayer ? match.playerActiveIndex : match.botActiveIndex];
        const healAmount = Math.max(6, Math.round(fighter.maxHp * 0.12));
        const actualHeal = Math.min(fighter.maxHp - fighter.hp, healAmount);
        fighter.hp = Math.min(fighter.maxHp, fighter.hp + healAmount);
        fighter.energy = Math.min(100, fighter.energy + 50);
        fighter.defending = true;

        match.log.unshift(
            `${isPlayer ? '🛡️' : '🔰'} ${fighter.card.name} activó Guardia (+${actualHeal} HP, +50 Energía).`
        );
        if (match.log.length > 30) match.log.length = 30;

        return {
            ok: true,
            events: [
                { type: 'defend', side: isPlayer ? 'player' : 'bot', heal: actualHeal }
            ]
        };
    }

    function executeSwitchMove(match, side, targetIndex) {
        const isPlayer = side === 'player';
        const team = isPlayer ? match.playerTeam : match.botTeam;
        const currentIdx = isPlayer ? match.playerActiveIndex : match.botActiveIndex;
        if (!Number.isInteger(targetIndex) || !team[targetIndex] || !team[targetIndex].alive || targetIndex === currentIdx) {
            return { ok: false, message: 'No podés cambiar a esa carta.' };
        }
        team[currentIdx].defending = false;
        if (isPlayer) match.playerActiveIndex = targetIndex;
        else match.botActiveIndex = targetIndex;
        const incoming = team[targetIndex];
        match.log.unshift(`🔄 ${isPlayer ? 'Cambiaste a' : `${match.botName} cambió a`} ${incoming.card.name}.`);
        if (match.log.length > 30) match.log.length = 30;

        return {
            ok: true,
            events: [{ type: 'enter', side: isPlayer ? 'player' : 'bot', cardName: incoming.card.name }]
        };
    }

    function executePlayerStep(match, action, targetIndex = -1, rng = Math.random) {
        if (!match || match.status !== 'player_turn') {
            return { ok: false, message: 'No es tu turno en este combate.' };
        }

        let res;
        if (action === 'attack') {
            res = executeAttackMove(match, 'player', false, rng);
        } else if (action === 'special') {
            res = executeAttackMove(match, 'player', true, rng);
        } else if (action === 'defend') {
            res = executeDefendMove(match, 'player');
        } else if (action === 'switch') {
            res = executeSwitchMove(match, 'player', targetIndex);
        } else {
            return { ok: false, message: 'Acción de combate desconocida.' };
        }

        if (!res.ok) return res;

        if (match.status !== 'victory') {
            match.status = 'bot_turn';
        }
        return {
            ok: true,
            events: res.events,
            matchEnded: match.status === 'victory'
        };
    }

    function chooseBotAction(match, rng = Math.random) {
        const bot = match.botTeam[match.botActiveIndex];
        const player = match.playerTeam[match.playerActiveIndex];

        if (bot.energy >= 60 && rng() < 0.85) {
            return { action: 'special', targetIndex: -1 };
        }

        if (bot.hp <= bot.maxHp * 0.36 && rng() < 0.45) {
            const benchIdx = match.botTeam.findIndex((f, i) =>
                i !== match.botActiveIndex && f.alive &&
                getTypeMultiplier(f.stats.group, player.stats.group) > 1
            );
            if (benchIdx >= 0) {
                return { action: 'switch', targetIndex: benchIdx };
            }
            return { action: 'defend', targetIndex: -1 };
        }

        if (player.energy >= 60 && bot.energy < 60 && rng() < 0.25) {
            return { action: 'defend', targetIndex: -1 };
        }

        return { action: 'attack', targetIndex: -1 };
    }

    function executeBotStep(match, rng = Math.random) {
        if (!match || match.status !== 'bot_turn') {
            return { ok: false, message: 'No es turno del bot.' };
        }

        const choice = chooseBotAction(match, rng);
        let res;
        if (choice.action === 'special') {
            res = executeAttackMove(match, 'bot', true, rng);
        } else if (choice.action === 'defend') {
            res = executeDefendMove(match, 'bot');
        } else if (choice.action === 'switch') {
            res = executeSwitchMove(match, 'bot', choice.targetIndex);
        } else {
            res = executeAttackMove(match, 'bot', false, rng);
        }

        // La guardia del jugador dura solo durante el turno del bot
        const playerActive = match.playerTeam[match.playerActiveIndex];
        if (playerActive) playerActive.defending = false;

        if (match.status !== 'defeat') {
            match.status = 'player_turn';
            match.turn += 1;
        }

        return {
            ok: true,
            events: res.events,
            matchEnded: match.status === 'defeat'
        };
    }

    function buildPvpTeam(cardIds, useLoaner = false, collection = {}, sidePrefix = 'pvp') {
        let cards;
        if (useLoaner) {
            cards = LOANER_CARD_IDS.map(id => catalog.CARDS_BY_ID[id]).filter(Boolean);
        } else {
            const validation = validateOwnedTeam(cardIds, collection);
            if (!validation.ok) return validation;
            cards = validation.cards;
        }
        return {
            ok: true,
            team: cards.map((c, idx) => createFighter(c, `${sidePrefix}-${idx}`))
        };
    }

    function executePvpTurn(room, actorUid, action, targetIndex = -1, rng = Math.random) {
        if (!room || room.status !== 'playing') {
            return { ok: false, message: 'La partida 1vs1 no está activa.' };
        }
        if (room.turnUid !== actorUid) {
            return { ok: false, message: 'Todavía no es tu turno.' };
        }

        const isHost = room.hostUid === actorUid;
        const attackerSide = isHost ? 'host' : 'guest';
        const defenderSide = isHost ? 'guest' : 'host';
        const attackerName = isHost ? room.hostName : room.guestName;
        const defenderName = isHost ? room.guestName : room.hostName;

        const hostTeam = (room.hostTeam || []).map(f => ({ ...f, card: { ...f.card }, stats: { ...f.stats } }));
        const guestTeam = (room.guestTeam || []).map(f => ({ ...f, card: { ...f.card }, stats: { ...f.stats } }));
        const attackerTeam = isHost ? hostTeam : guestTeam;
        const defenderTeam = isHost ? guestTeam : hostTeam;

        let hostActiveIndex = Number(room.hostActiveIndex || 0);
        let guestActiveIndex = Number(room.guestActiveIndex || 0);
        const attackerIdx = isHost ? hostActiveIndex : guestActiveIndex;
        const defenderIdx = isHost ? guestActiveIndex : hostActiveIndex;

        const attacker = attackerTeam[attackerIdx];
        const defender = defenderTeam[defenderIdx];
        if (!attacker || !defender || !attacker.alive || !defender.alive) {
            return { ok: false, message: 'Estado de luchadores inválido.' };
        }

        const log = Array.isArray(room.log) ? [...room.log] : [];
        let events = [];
        let winnerUid = null;
        let nextStatus = 'playing';

        if (action === 'attack' || action === 'special') {
            const isSpecial = action === 'special';
            if (isSpecial) {
                if (attacker.energy < 60) {
                    return { ok: false, message: 'Necesitás al menos 60 de Energía para usar el Golpe Especial.' };
                }
                attacker.energy -= 60;
            } else {
                attacker.energy = Math.min(100, attacker.energy + 35);
            }

            const hit = calculateDamage(attacker, defender, isSpecial, rng);
            defender.hp = Math.max(0, defender.hp - hit.damage);
            defender.defending = false;

            events = [
                { type: isSpecial ? 'special' : 'attack', side: attackerSide },
                {
                    type: 'hit',
                    side: defenderSide,
                    damage: hit.damage,
                    isCrit: hit.isCrit,
                    typeAdvantage: hit.typeAdvantage,
                    blocked: hit.blocked
                }
            ];

            const tags = [];
            if (hit.isCrit) tags.push('¡CRÍTICO!');
            if (hit.typeAdvantage) tags.push('¡Ventaja x1.25!');
            if (hit.blocked) tags.push('Bloqueado');
            const extra = tags.length ? ` (${tags.join(', ')})` : '';
            const moveLabel = isSpecial ? attacker.stats.specialName : 'Ataque Rápido';

            log.unshift(`⚔️ ${attackerName}: ${attacker.card.name} usó ${moveLabel} e hizo ${hit.damage} de daño a ${defender.card.name}${extra}.`);

            if (defender.hp <= 0) {
                defender.alive = false;
                events.push({ type: 'ko', side: defenderSide, cardName: defender.card.name });
                log.unshift(`💥 ¡${defender.card.name} de ${defenderName} quedó fuera de combate!`);

                const nextIdx = findNextAliveIndex(defenderTeam, defenderIdx);
                if (nextIdx >= 0) {
                    if (isHost) guestActiveIndex = nextIdx;
                    else hostActiveIndex = nextIdx;
                    const nextFighter = defenderTeam[nextIdx];
                    events.push({ type: 'enter', side: defenderSide, cardName: nextFighter.card.name });
                    log.unshift(`➡️ ${defenderName} envía a ${nextFighter.card.name}.`);
                } else {
                    nextStatus = 'finished';
                    winnerUid = actorUid;
                    log.unshift(`🏆 ¡${attackerName} ganó el duelo 1vs1!`);
                }
            }
        } else if (action === 'defend') {
            const healAmount = Math.max(6, Math.round(attacker.maxHp * 0.12));
            const actualHeal = Math.min(attacker.maxHp - attacker.hp, healAmount);
            attacker.hp = Math.min(attacker.maxHp, attacker.hp + healAmount);
            attacker.energy = Math.min(100, attacker.energy + 50);
            attacker.defending = true;
            events = [{ type: 'defend', side: attackerSide, heal: actualHeal }];
            log.unshift(`🛡️ ${attackerName}: ${attacker.card.name} activó Guardia (+${actualHeal} HP, +50 Energía).`);
        } else if (action === 'switch') {
            if (!Number.isInteger(targetIndex) || !attackerTeam[targetIndex] || !attackerTeam[targetIndex].alive || targetIndex === attackerIdx) {
                return { ok: false, message: 'No podés cambiar a esa carta.' };
            }
            attackerTeam[attackerIdx].defending = false;
            if (isHost) hostActiveIndex = targetIndex;
            else guestActiveIndex = targetIndex;
            const incoming = attackerTeam[targetIndex];
            events = [{ type: 'enter', side: attackerSide, cardName: incoming.card.name }];
            log.unshift(`🔄 ${attackerName} cambió a ${incoming.card.name}.`);
        } else {
            return { ok: false, message: 'Acción de combate desconocida.' };
        }

        // Al terminar el turno del atacante, su guardia anterior ya expiró si el rival la tuvo
        if (nextStatus === 'playing') {
            const nextDefender = defenderTeam[isHost ? guestActiveIndex : hostActiveIndex];
            if (nextDefender) nextDefender.defending = false;
        }

        if (log.length > 30) log.length = 30;

        return {
            ok: true,
            patch: {
                status: nextStatus,
                hostTeam,
                guestTeam,
                hostActiveIndex,
                guestActiveIndex,
                turnUid: nextStatus === 'finished' ? actorUid : (isHost ? room.guestUid : room.hostUid),
                turnNumber: Number(room.turnNumber || 1) + (isHost ? 0 : 1),
                winnerUid,
                lastEvents: events,
                log
            }
        };
    }

    const battleExport = Object.freeze({
        LOANER_CARD_IDS,
        BOT_TIERS,
        getCardBattleStats,
        getTypeMultiplier,
        validateOwnedTeam,
        autoSelectBestTeam,
        createBattleMatch,
        executePlayerStep,
        executeBotStep,
        buildPvpTeam,
        executePvpTurn
    });

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = battleExport;
    } else {
        root.__SANTI_TCG_MODULES__ = root.__SANTI_TCG_MODULES__ || {};
        root.__SANTI_TCG_MODULES__.battle = battleExport;
    }
})(typeof globalThis !== 'undefined' ? globalThis : this);
