(function initAppModule(root) {
    'use strict';

    const isCommonJS = typeof require === 'function' && typeof module !== 'undefined' && module.exports;

    function resolveDependencies() {
        if (isCommonJS) {
            return {
                catalog: require('./catalog.js'),
                economy: require('./economy.js'),
                battle: require('./battle.js'),
                storage: require('./storage.js'),
                uiModule: null,
                onlineModule: null
            };
        }
        const modules = root.__SANTI_TCG_MODULES__ || {};
        // Eliminar de inmediato el registro global para no exponer estado ni acciones en consola (F12)
        try {
            delete root.__SANTI_TCG_MODULES__;
        } catch (_err) {
            root.__SANTI_TCG_MODULES__ = undefined;
        }
        return {
            catalog: modules.catalog,
            artwork: modules.artwork,
            economy: modules.economy,
            battle: modules.battle,
            storage: modules.storage,
            uiModule: modules.ui,
            onlineModule: modules.online || null
        };
    }

    function createGameEngine({
        catalog,
        economy,
        battle = null,
        storage,
        storageBackend = typeof localStorage !== 'undefined' ? localStorage : null,
        nowFn = () => Date.now(),
        rngFn = () => Math.random()
    }) {
        const loaded = storage.loadStore(storageBackend, nowFn());
        const store = loaded.store;
        const tamperedOnLoad = loaded.tampered;

        function persist() {
            storage.updateMonotonicClock(store, nowFn());
            storage.saveStore(store, storageBackend);
        }

        if (tamperedOnLoad) {
            persist();
        }

        function getProfile() {
            return storage.getActiveProfile(store);
        }

        function getStoreSnapshot() {
            return store;
        }

        function buyPacks(expansion, count = 1) {
            const profile = getProfile();
            const check = economy.validatePackPurchase(expansion, count, profile.balance);
            if (!check.ok) {
                return { ok: false, message: check.reason, toastType: 'error' };
            }
            profile.balance = economy.roundMoney(profile.balance - check.totalCost);
            for (let i = 0; i < count; i++) {
                profile.packQueue.push(expansion);
            }
            if (!profile.currentPack && profile.packQueue.length > 0) {
                profile.currentPack = economy.createPack(profile.packQueue.shift(), profile, rngFn);
            }
            persist();
            return {
                ok: true,
                message: `Sobre de ${catalog.EXPANSION_LABELS[expansion]} listo para abrir.`,
                toastType: 'info'
            };
        }

        function revealCardAtIndex(idx) {
            const profile = getProfile();
            if (!profile.currentPack || !Number.isInteger(idx) || !profile.currentPack.cards[idx]) {
                return false;
            }
            profile.currentPack.cards[idx].revealed = true;
            persist();
            return true;
        }

        function revealNextCardInPack() {
            const profile = getProfile();
            if (!profile.currentPack) return false;
            const next = profile.currentPack.cards.find(c => !c.revealed);
            if (!next) return false;
            next.revealed = true;
            persist();
            return true;
        }

        function revealAllCardsInPack() {
            const profile = getProfile();
            if (!profile.currentPack) return false;
            profile.currentPack.cards.forEach(c => { c.revealed = true; });
            persist();
            return true;
        }

        function collectCurrentPackAndNext() {
            const profile = getProfile();
            if (!profile.currentPack) {
                return { ok: false, message: 'No hay sobre activo en mesa.', toastType: 'warning' };
            }
            const allRevealed = profile.currentPack.cards.every(item => item.revealed);
            if (!allRevealed) {
                return { ok: false, message: 'Revelá todas las cartas antes de guardar el sobre.', toastType: 'warning' };
            }
            const collectedExpansion = profile.currentPack.expansion;
            profile.currentPack.cards.forEach(item => {
                profile.collection[item.card.id] = Number(profile.collection[item.card.id] || 0) + 1;
            });
            const passBonus = economy.computePackCoinBonus(collectedExpansion, profile, nowFn());
            if (passBonus.bonus > 0) {
                profile.balance = economy.roundMoney(profile.balance + passBonus.bonus);
            }
            const num = profile.currentPack.packNumber;
            profile.currentPack = profile.packQueue.length > 0
                ? economy.createPack(profile.packQueue.shift(), profile, rngFn)
                : null;
            persist();
            return {
                ok: true,
                passBonus: passBonus.bonus,
                message: passBonus.bonus > 0
                    ? `Sobre #${num} guardado (+${economy.formatMoney(passBonus.bonus)} por ${passBonus.passDef.name}).`
                    : `Sobre #${num} guardado en tu álbum.`,
                toastType: 'success'
            };
        }

        function revealAllPacks() {
            const profile = getProfile();
            if (!profile.currentPack && profile.packQueue.length === 0) {
                return { ok: false, message: 'No tenés sobres pendientes para revelar.', toastType: 'warning' };
            }
            const pulledCards = [];
            let packsRevealed = 0;
            let passBonusTotal = 0;

            if (profile.currentPack) {
                const curExp = profile.currentPack.expansion;
                profile.currentPack.cards.forEach(item => {
                    item.revealed = true;
                    profile.collection[item.card.id] = Number(profile.collection[item.card.id] || 0) + 1;
                    pulledCards.push(item.card);
                });
                passBonusTotal = economy.roundMoney(passBonusTotal + economy.computePackCoinBonus(curExp, profile, nowFn()).bonus);
                profile.currentPack = null;
                packsRevealed++;
            }

            while (profile.packQueue.length > 0) {
                const exp = profile.packQueue.shift();
                const pack = economy.createPack(exp, profile, rngFn);
                pack.cards.forEach(item => {
                    profile.collection[item.card.id] = Number(profile.collection[item.card.id] || 0) + 1;
                    pulledCards.push(item.card);
                });
                passBonusTotal = economy.roundMoney(passBonusTotal + economy.computePackCoinBonus(exp, profile, nowFn()).bonus);
                packsRevealed++;
            }

            if (passBonusTotal > 0) {
                profile.balance = economy.roundMoney(profile.balance + passBonusTotal);
            }

            persist();
            return {
                ok: true,
                packsRevealed,
                passBonus: passBonusTotal,
                cards: pulledCards,
                message: passBonusTotal > 0
                    ? `Se revelaron ${packsRevealed} sobre(s) (${pulledCards.length} cartas) + ${economy.formatMoney(passBonusTotal)} bonus de Pase.`
                    : `Se revelaron ${packsRevealed} sobre(s) (${pulledCards.length} cartas) y se guardaron en tu álbum.`,
                toastType: 'success'
            };
        }

        function sellCardFromAlbum(cardId, sellAllDupes = false) {
            const profile = getProfile();
            const card = catalog.CARDS_BY_ID[cardId];
            const qty = Number(profile.collection[cardId] || 0);
            if (!card || !Number.isInteger(qty) || qty <= 0) {
                return { ok: false, message: 'No tenés copias de esta carta para vender.', toastType: 'warning' };
            }
            const qtyToSell = sellAllDupes ? Math.max(0, qty - 1) : 1;
            if (qtyToSell <= 0) {
                return { ok: false, message: 'Solo tenés 1 copia; usá "Vender 1" si querés venderla.', toastType: 'info' };
            }
            const totalEarned = economy.roundMoney(economy.getCardSellPrice(card) * qtyToSell);
            const remaining = qty - qtyToSell;
            if (remaining <= 0) {
                delete profile.collection[cardId];
            } else {
                profile.collection[cardId] = remaining;
            }
            profile.balance = economy.roundMoney(profile.balance + totalEarned);
            persist();
            return {
                ok: true,
                message: `Vendiste ${qtyToSell}x ${card.name} por ${economy.formatMoney(totalEarned)}.`,
                toastType: 'success'
            };
        }

        function sellAllDuplicatesFromAlbum() {
            const profile = getProfile();
            const summary = economy.computeDuplicatesSaleSummary(profile.collection);
            if (summary.totalDuplicates <= 0) {
                return { ok: false, message: 'No tenés cartas repetidas para vender.', toastType: 'info' };
            }
            for (const entry of summary.soldEntries) {
                profile.collection[entry.card.id] = 1;
            }
            profile.balance = economy.roundMoney(profile.balance + summary.totalEarned);
            persist();
            return {
                ok: true,
                totalDuplicates: summary.totalDuplicates,
                totalEarned: summary.totalEarned,
                message: `Vendiste ${summary.totalDuplicates} carta(s) repetida(s) por ${economy.formatMoney(summary.totalEarned)}.`,
                toastType: 'success'
            };
        }

        function startBattle({ playerCardIds = [], useLoaner = false, difficulty = 'rookie' }) {
            if (!battle) {
                return { ok: false, message: 'Módulo de combate no disponible.', toastType: 'error' };
            }
            const profile = getProfile();
            const created = battle.createBattleMatch({
                playerCardIds,
                useLoaner,
                difficulty,
                collection: profile.collection,
                rng: rngFn
            });
            if (!created.ok) {
                return { ok: false, message: created.message, toastType: 'warning' };
            }
            return { ok: true, match: created.match };
        }

        function finalizeBattleOutcome(match) {
            if (!match || match.rewardClaimed) return 0;
            if (match.status !== 'victory' && match.status !== 'defeat') return 0;

            const profile = getProfile();
            profile.battlesPlayed = Number(profile.battlesPlayed || 0) + 1;
            let earned = 0;
            if (match.status === 'victory') {
                profile.battlesWon = Number(profile.battlesWon || 0) + 1;
                earned = economy.roundMoney(match.reward);
                profile.balance = economy.roundMoney(profile.balance + earned);
            }
            match.rewardClaimed = true;
            persist();
            return earned;
        }

        function executeBattlePlayerTurn(match, action, targetIndex = -1) {
            if (!battle) {
                return { ok: false, message: 'Módulo de combate no disponible.', toastType: 'error' };
            }
            const res = battle.executePlayerStep(match, action, targetIndex, rngFn);
            if (!res.ok) {
                return { ok: false, message: res.message, toastType: 'warning' };
            }
            const rewardEarned = res.matchEnded ? finalizeBattleOutcome(match) : 0;
            return {
                ok: true,
                events: res.events,
                matchEnded: res.matchEnded,
                rewardEarned
            };
        }

        function executeBattleBotTurn(match) {
            if (!battle) {
                return { ok: false, message: 'Módulo de combate no disponible.', toastType: 'error' };
            }
            const res = battle.executeBotStep(match, rngFn);
            if (!res.ok) {
                return { ok: false, message: res.message, toastType: 'warning' };
            }
            if (res.matchEnded) {
                finalizeBattleOutcome(match);
            }
            return {
                ok: true,
                events: res.events,
                matchEnded: res.matchEnded
            };
        }

        function claimDailyReward() {
            const nowMs = nowFn();
            const status = storage.checkDailyClaimStatus(store, nowMs);
            if (!status.canClaim) {
                if (status.reason === 'clock_rollback') {
                    return {
                        ok: false,
                        reason: 'clock_rollback',
                        message: 'Se detectó un retroceso en el reloj del dispositivo. Restaurá la fecha real para reclamar.',
                        toastType: 'error'
                    };
                }
                return {
                    ok: false,
                    reason: 'already_claimed',
                    message: 'Ya reclamaste tu recompensa diaria hoy.',
                    toastType: 'warning'
                };
            }

            const profile = getProfile();
            const yesterday = storage.getPreviousDayKey(status.today);
            const prevStreak = Number(profile.dailyStreak || 0);
            const nextStreak = (profile.lastDailyClaimDate === yesterday)
                ? (prevStreak >= 7 ? 1 : prevStreak + 1)
                : 1;
            const bonusCash = catalog.DAILY_REWARDS[nextStreak - 1] || 10;

            profile.balance = economy.roundMoney(profile.balance + bonusCash);
            profile.dailyStreak = nextStreak;
            profile.lastDailyClaimDate = status.today;
            profile.lastDailyClaimAt = nowMs;

            let extraText = '';
            if (nextStreak === 7) {
                const holoPool = [...catalog.TOP10_CARDS, ...catalog.LEGENDARY_CARDS];
                const gift = holoPool[Math.floor(rngFn() * holoPool.length)];
                if (gift) {
                    profile.collection[gift.id] = Number(profile.collection[gift.id] || 0) + 1;
                    extraText = ` + ${gift.name} (HOLO)`;
                }
            }

            persist();
            return {
                ok: true,
                streak: nextStreak,
                bonusCash,
                message: `¡Recompensa Día ${nextStreak}: +${economy.formatMoney(bonusCash)}${extraText}!`,
                toastType: 'success'
            };
        }

        function registerPlayerAccount(nameInput, emailInput, passInput) {
            const email = String(emailInput || '').trim().toLowerCase();
            const pass = String(passInput || '').trim();
            if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                return { ok: false, message: 'Ingresá un correo válido.', toastType: 'warning' };
            }
            if (pass.length < 6) {
                return { ok: false, message: 'La contraseña debe tener al menos 6 caracteres.', toastType: 'warning' };
            }
            if (store.savedAccounts[email]) {
                return { ok: false, message: 'Ya existe una cuenta registrada con ese correo.', toastType: 'warning' };
            }

            const currentProfile = getProfile();
            const cleanName = String(nameInput || currentProfile.playerName || 'Santi').trim().slice(0, 24) || 'Santi';
            const salt = storage.generateSaltHex(16);
            const passwordHash = storage.hashPassword(pass, salt);

            let accountProfile;
            if (store.activeAccountEmail === null) {
                // Transferir sesión invitada a la nueva cuenta y reiniciar invitado limpio
                accountProfile = storage.serializeProfile(store.guestProfile);
                accountProfile.playerName = cleanName;
                accountProfile.tradeOffers = accountProfile.tradeOffers.map(o => ({
                    ...o,
                    ownerKey: `account:${email}`,
                    senderName: cleanName
                }));
                store.guestProfile = storage.createDefaultProfile('Santi');
            } else {
                // Si ya estaba en otra cuenta, la nueva cuenta arranca limpia sin clonar cartas ni sobres
                accountProfile = storage.createDefaultProfile(cleanName);
            }

            store.savedAccounts[email] = {
                name: cleanName,
                email,
                passwordSalt: salt,
                passwordHash,
                profile: storage.sanitizeProfile(accountProfile, cleanName, `account:${email}`)
            };
            store.activeAccountEmail = email;
            persist();
            return { ok: true, message: `Cuenta creada para ${cleanName}.`, toastType: 'success' };
        }

        function loginPlayerAccount(emailInput, passInput) {
            const email = String(emailInput || '').trim().toLowerCase();
            const pass = String(passInput || '').trim();
            if (!email || !email.includes('@')) {
                return { ok: false, message: 'Ingresá tu correo electrónico.', toastType: 'warning' };
            }
            const saved = store.savedAccounts[email];
            if (!saved) {
                return { ok: false, message: 'No existe una cuenta con ese correo. Usá "Crear cuenta".', toastType: 'warning' };
            }
            const candidateHash = storage.hashPassword(pass, saved.passwordSalt);
            if (candidateHash !== saved.passwordHash) {
                return { ok: false, message: 'Contraseña incorrecta.', toastType: 'error' };
            }

            // Persistir el estado actual antes de cambiar de sesión
            persist();
            store.activeAccountEmail = email;
            persist();
            return { ok: true, message: `Sesión iniciada como ${saved.profile.playerName}.`, toastType: 'success' };
        }

        function saveAccountProgress(nameInput) {
            const profile = getProfile();
            const trimmed = String(nameInput || '').trim().slice(0, 24);
            if (trimmed) {
                profile.playerName = trimmed;
                if (store.activeAccountEmail && store.savedAccounts[store.activeAccountEmail]) {
                    store.savedAccounts[store.activeAccountEmail].name = trimmed;
                }
            }
            persist();
            return { ok: true, message: 'Progreso guardado.', toastType: 'success' };
        }

        function logoutPlayerAccount() {
            if (!store.activeAccountEmail) {
                return { ok: false, message: 'Ya estás en sesión invitada.', toastType: 'info' };
            }
            persist();
            store.activeAccountEmail = null;
            persist();
            return { ok: true, message: 'Sesión cerrada.', toastType: 'info' };
        }

        function savePlayerName(valInput) {
            const val = String(valInput || '').trim().slice(0, 24);
            if (!val) {
                return { ok: false, message: 'Ingresá un nombre válido.', toastType: 'warning' };
            }
            const profile = getProfile();
            profile.playerName = val;
            if (store.activeAccountEmail && store.savedAccounts[store.activeAccountEmail]) {
                store.savedAccounts[store.activeAccountEmail].name = val;
            }
            persist();
            return { ok: true, message: `Nombre guardado: ${val}`, toastType: 'success' };
        }

        function setRankingMode(mode) {
            store.rankingMode = mode === 'offline' ? 'offline' : 'online';
            persist();
        }

        function buildRecord(aliasInput) {
            const profile = getProfile();
            const cleanAlias = String(aliasInput || '').trim().slice(0, 24);
            if (cleanAlias) profile.playerName = cleanAlias;
            const name = profile.playerName || 'Santi';
            return {
                id: name.toLowerCase().replace(/[^a-z0-9_-]/g, '_') || 'santi',
                playerName: name,
                netWorth: economy.computeNetWorth(profile.balance, profile.collection),
                balance: economy.roundMoney(profile.balance),
                top10Count: catalog.TOP10_CARDS.filter(c => Number(profile.collection[c.id] || 0) > 0).length,
                packsOpened: Number(profile.packsOpened || 0),
                updatedAt: new Date(nowFn()).toISOString()
            };
        }

        function publishMyRecord(aliasInput) {
            const rec = buildRecord(aliasInput);
            store.rankingMode = 'online';
            const idx = store.onlineRanking.findIndex(r => r.playerName === rec.playerName);
            const entry = { ...rec, statusLabel: 'Online • Publicado' };
            if (idx >= 0) store.onlineRanking[idx] = entry;
            else store.onlineRanking.push(entry);
            store.pendingSyncQueue = store.pendingSyncQueue.filter(p => p.playerName !== rec.playerName);
            persist();
            return { ok: true, record: entry, message: `¡Récord publicado (${economy.formatMoney(rec.netWorth)})!`, toastType: 'success' };
        }

        function replaceOnlineRanking(records) {
            if (!Array.isArray(records)) return;
            store.onlineRanking = records.map(r => ({
                id: String(r.id || 'player').slice(0, 32),
                playerName: String(r.playerName || 'Santi').slice(0, 24),
                netWorth: economy.roundMoney(Number(r.netWorth || 0)),
                balance: economy.roundMoney(Number(r.balance || 0)),
                top10Count: Math.max(0, Math.min(10, Number.parseInt(r.top10Count, 10) || 0)),
                packsOpened: Math.max(0, Number.parseInt(r.packsOpened, 10) || 0),
                updatedAt: typeof r.updatedAt === 'string' ? r.updatedAt : new Date(nowFn()).toISOString(),
                statusLabel: String(r.statusLabel || 'Online • Firebase').slice(0, 24)
            }));
            persist();
        }

        function enqueuePendingSync(rec) {
            if (!rec || typeof rec !== 'object') return;
            const idx = store.pendingSyncQueue.findIndex(p => p.playerName === rec.playerName);
            const entry = { ...rec, statusLabel: 'Pendiente de sincronizar' };
            if (idx >= 0) store.pendingSyncQueue[idx] = entry;
            else store.pendingSyncQueue.push(entry);
            persist();
        }

        function saveLocalSnapshot(aliasInput) {
            const rec = buildRecord(aliasInput);
            store.rankingMode = 'offline';
            const idx = store.offlineRanking.findIndex(r => r.playerName === rec.playerName);
            const entry = { ...rec, statusLabel: 'Snapshot Local' };
            if (idx >= 0) store.offlineRanking[idx] = entry;
            else store.offlineRanking.push(entry);
            persist();
            return { ok: true, message: 'Snapshot local guardado.', toastType: 'success' };
        }

        function syncPendingQueue() {
            if (!store.pendingSyncQueue || store.pendingSyncQueue.length === 0) {
                return { ok: false, message: 'No hay envíos pendientes por sincronizar.', toastType: 'info' };
            }
            const count = store.pendingSyncQueue.length;
            store.pendingSyncQueue.forEach(item => {
                const idx = store.onlineRanking.findIndex(r => r.playerName === item.playerName);
                const entry = { ...item, statusLabel: 'Sincronizado' };
                if (idx >= 0) store.onlineRanking[idx] = entry;
                else store.onlineRanking.push(entry);
            });
            store.pendingSyncQueue = [];
            persist();
            return { ok: true, message: `Sincronizados ${count} registro(s).`, toastType: 'success' };
        }

        function createTradeOffer(offerId, wantId, noteInput) {
            const profile = getProfile();
            const offerCard = catalog.CARDS_BY_ID[offerId];
            const wantCard = catalog.CARDS_BY_ID[wantId];
            const qty = Number(profile.collection[offerId] || 0);
            if (!offerCard || !Number.isInteger(qty) || qty <= 0) {
                return { ok: false, message: 'Elegí una carta válida de tu colección para ofrecer.', toastType: 'warning' };
            }
            if (!wantCard) {
                return { ok: false, message: 'Elegí una carta válida para buscar.', toastType: 'warning' };
            }
            if (offerCard.id === wantCard.id) {
                return { ok: false, message: 'No podés intercambiar una carta por exactamente la misma.', toastType: 'warning' };
            }

            const remaining = qty - 1;
            if (remaining <= 0) {
                delete profile.collection[offerId];
            } else {
                profile.collection[offerId] = remaining;
            }

            const createdOffer = {
                id: `tr-${nowFn()}-${Math.floor(rngFn() * 10000)}`,
                ownerKey: storage.getActiveOwnerKey(store),
                senderName: profile.playerName || 'Santi',
                offerCardId: offerCard.id,
                offerCardName: offerCard.name,
                wantCardId: wantCard.id,
                wantCardName: wantCard.name,
                note: String(noteInput || '').trim().slice(0, 60),
                status: 'open'
            };
            profile.tradeOffers.unshift(createdOffer);
            persist();
            return { ok: true, offer: { ...createdOffer }, message: 'Oferta de intercambio publicada.', toastType: 'success' };
        }

        function completeAcceptedTrade(giveCardId, receiveCardId) {
            const profile = getProfile();
            const giveCard = catalog.CARDS_BY_ID[giveCardId];
            const receiveCard = catalog.CARDS_BY_ID[receiveCardId];
            const qty = Number(profile.collection[giveCardId] || 0);
            if (!giveCard || !receiveCard || !Number.isInteger(qty) || qty <= 0) {
                return { ok: false, message: 'No tenés la carta requerida para este intercambio.', toastType: 'warning' };
            }
            const remaining = qty - 1;
            if (remaining <= 0) delete profile.collection[giveCardId];
            else profile.collection[giveCardId] = remaining;

            profile.collection[receiveCardId] = Number(profile.collection[receiveCardId] || 0) + 1;
            if (receiveCardId === 'unique-001') profile.uniqueRedCardFound = true;
            persist();
            return {
                ok: true,
                message: `¡Intercambio completado! Recibiste ${receiveCard.name}.`,
                toastType: 'success'
            };
        }

        function settleSoldTrade(trade) {
            if (!trade || typeof trade !== 'object' || !trade.id) return { settled: false };
            const wantCard = catalog.CARDS_BY_ID[trade.wantCardId];
            if (!wantCard) return { settled: false };

            let targetProfile = null;
            if (trade.ownerKey && String(trade.ownerKey).startsWith('account:')) {
                const email = String(trade.ownerKey).slice('account:'.length);
                if (store.savedAccounts[email]) targetProfile = store.savedAccounts[email].profile;
            } else {
                targetProfile = store.guestProfile;
            }
            if (!targetProfile) targetProfile = getProfile();

            const exists = (targetProfile.tradeOffers || []).some(o => o.id === trade.id);
            if (!exists) return { settled: false };

            targetProfile.tradeOffers = targetProfile.tradeOffers.filter(o => o.id !== trade.id);
            targetProfile.collection[wantCard.id] = Number(targetProfile.collection[wantCard.id] || 0) + 1;
            if (wantCard.id === 'unique-001') targetProfile.uniqueRedCardFound = true;
            persist();
            return { settled: true, cardName: wantCard.name };
        }

        function cancelTradeOffer(id) {
            const profile = getProfile();
            const ownerKey = storage.getActiveOwnerKey(store);
            const offer = profile.tradeOffers.find(o => o.id === id && o.status === 'open' && o.ownerKey === ownerKey);
            if (!offer) {
                return { ok: false, message: 'Oferta no encontrada para esta cuenta.', toastType: 'warning' };
            }
            profile.collection[offer.offerCardId] = Number(profile.collection[offer.offerCardId] || 0) + 1;
            profile.tradeOffers = profile.tradeOffers.filter(o => o.id !== id);
            persist();
            return { ok: true, message: 'Oferta cancelada y carta devuelta a tu álbum.', toastType: 'info' };
        }

        function setTab(tab) {
            store.activeTab = storage.VALID_TABS.has(tab) ? tab : 'sobres';
            persist();
        }

        function setAlbumFilters(patch) {
            const current = store.albumFilters || storage.createDefaultAlbumFilters();
            const next = { ...current };
            if (patch && typeof patch === 'object') {
                if (typeof patch.status === 'string' && storage.VALID_ALBUM_STATUS.has(patch.status)) {
                    next.status = patch.status;
                }
                if (typeof patch.expansion === 'string' && storage.VALID_ALBUM_EXPANSION.has(patch.expansion)) {
                    next.expansion = patch.expansion;
                }
                if (typeof patch.rarity === 'string' && storage.VALID_ALBUM_RARITY.has(patch.rarity)) {
                    next.rarity = patch.rarity;
                }
                if (typeof patch.search === 'string') {
                    next.search = patch.search.slice(0, 40);
                }
                if (typeof patch.sort === 'string' && storage.VALID_ALBUM_SORT.has(patch.sort)) {
                    next.sort = patch.sort;
                }
            }
            store.albumFilters = next;
            persist();
        }

        function resetAlbumFilters() {
            store.albumFilters = storage.createDefaultAlbumFilters();
            persist();
        }

        function setLanguage(lang) {
            store.settings = store.settings || storage.createDefaultSettings();
            store.settings.language = storage.VALID_LANGUAGES.has(lang) ? lang : 'es';
            persist();
            return store.settings.language;
        }

        function setColorblindMode(mode) {
            store.settings = store.settings || storage.createDefaultSettings();
            store.settings.colorblindMode = storage.VALID_COLORBLIND_MODES.has(mode) ? mode : 'normal';
            persist();
            return store.settings.colorblindMode;
        }

        function buyPass(passId) {
            const def = catalog.PASS_BY_ID && catalog.PASS_BY_ID[passId];
            if (!def) {
                return { ok: false, message: 'Pase inválido.', toastType: 'error' };
            }
            const now = nowFn();
            const profile = getProfile();
            profile.passes = profile.passes || {};
            if (economy.isPassActive(profile.passes[passId], now)) {
                return { ok: false, message: `Ya tenés activo el ${def.name}.`, toastType: 'info' };
            }
            if (Number(profile.balance || 0) < def.price) {
                return { ok: false, message: `Saldo insuficiente. Necesitás ${economy.formatMoney(def.price)}.`, toastType: 'error' };
            }

            const todayKey = storage.getDayKey(now);
            profile.balance = economy.roundMoney(profile.balance - def.price);
            profile.passes[passId] = {
                id: passId,
                purchasedAt: now,
                expiresAt: def.durationDays ? now + def.durationDays * 86400000 : null,
                lastClaimDate: todayKey,
                lastDailyCoinsClaimDate: null,
                season: catalog.PASS_SEASON || '1.0.1'
            };

            const bonusCard = economy.pickPassRewardCard(def, rngFn);
            if (bonusCard) {
                profile.collection[bonusCard.id] = Number(profile.collection[bonusCard.id] || 0) + 1;
                if (bonusCard.id === 'unique-001') profile.uniqueRedCardFound = true;
            }
            persist();
            return {
                ok: true,
                card: bonusCard,
                message: bonusCard
                    ? `¡${def.name} activado! Recibiste tu primera carta: ${bonusCard.name}.`
                    : `¡${def.name} activado!`,
                toastType: 'success'
            };
        }

        function claimPassDailyCard(passId) {
            const def = catalog.PASS_BY_ID && catalog.PASS_BY_ID[passId];
            if (!def) return { ok: false, message: 'Pase inválido.', toastType: 'error' };
            const now = nowFn();
            if (storage.detectClockRollback(store, now)) {
                return { ok: false, message: 'Se detectó un cambio hacia atrás en el reloj del sistema.', toastType: 'error' };
            }
            const profile = getProfile();
            const entry = profile.passes && profile.passes[passId];
            if (!economy.isPassActive(entry, now)) {
                return { ok: false, message: `El ${def.name} no está activo o venció.`, toastType: 'warning' };
            }
            const todayKey = storage.getDayKey(now);
            if (entry.lastClaimDate === todayKey) {
                return { ok: false, message: `Ya reclamaste la carta diaria del ${def.name} hoy.`, toastType: 'info' };
            }

            const card = economy.pickPassRewardCard(def, rngFn);
            if (!card) return { ok: false, message: 'No se encontró carta para este pase.', toastType: 'error' };
            entry.lastClaimDate = todayKey;
            profile.collection[card.id] = Number(profile.collection[card.id] || 0) + 1;
            if (card.id === 'unique-001') profile.uniqueRedCardFound = true;
            persist();
            return {
                ok: true,
                card,
                message: `¡Recompensa de ${def.name}! Conseguiste ${card.name} (${catalog.RARITY_LABELS[card.rarity]}).`,
                toastType: 'success'
            };
        }

        function claimPassDailyCoins(passId) {
            const def = catalog.PASS_BY_ID && catalog.PASS_BY_ID[passId];
            if (!def) return { ok: false, message: 'Pase inválido.', toastType: 'error' };
            const now = nowFn();
            if (storage.detectClockRollback(store, now)) {
                return { ok: false, message: 'Se detectó un retroceso en el reloj del dispositivo.', toastType: 'error' };
            }
            const profile = getProfile();
            const entry = profile.passes && profile.passes[passId];
            if (!economy.isPassActive(entry, now)) {
                return { ok: false, message: `Necesitás tener activo el ${def.name}.`, toastType: 'warning' };
            }
            const dailyStatus = storage.checkDailyClaimStatus(store, now);
            if (entry.lastDailyCoinsClaimDate === dailyStatus.today) {
                return { ok: false, message: `Ya reclamaste la recompensa diaria de monedas de ${def.name} hoy.`, toastType: 'info' };
            }
            const streakDay = dailyStatus.claimedToday
                ? Math.max(1, Number(profile.dailyStreak || 1))
                : dailyStatus.nextDay;
            const amount = economy.computePassDailyCoinReward(passId, streakDay);
            if (amount <= 0) {
                return { ok: false, message: 'No hay monedas para reclamar.', toastType: 'error' };
            }
            entry.lastDailyCoinsClaimDate = dailyStatus.today;
            profile.balance = economy.roundMoney(profile.balance + amount);
            persist();
            return {
                ok: true,
                amount,
                streakDay,
                message: `¡Recompensa diaria ${def.name} (Día ${streakDay}/7): +${economy.formatMoney(amount)}!`,
                toastType: 'success'
            };
        }

        function claimPvpMatchResult(roomId, won, rewardAmount = 10) {
            if (!roomId || typeof roomId !== 'string') return { ok: false };
            const profile = getProfile();
            profile.rewardedPvpIds = Array.isArray(profile.rewardedPvpIds) ? profile.rewardedPvpIds : [];
            if (profile.rewardedPvpIds.includes(roomId)) {
                return { ok: false };
            }
            profile.rewardedPvpIds.push(roomId);
            if (profile.rewardedPvpIds.length > 100) {
                profile.rewardedPvpIds = profile.rewardedPvpIds.slice(-100);
            }
            profile.battlesPlayed = Number(profile.battlesPlayed || 0) + 1;
            let credited = 0;
            if (won) {
                profile.battlesWon = Number(profile.battlesWon || 0) + 1;
                credited = economy.roundMoney(Number(rewardAmount || 10));
                profile.balance = economy.roundMoney(profile.balance + credited);
            }
            persist();
            return { ok: true, credited };
        }

        return Object.freeze({
            tamperedOnLoad,
            getStoreSnapshot,
            getProfile,
            buyPacks,
            revealCardAtIndex,
            revealNextCardInPack,
            revealAllCardsInPack,
            collectCurrentPackAndNext,
            revealAllPacks,
            sellCardFromAlbum,
            sellAllDuplicatesFromAlbum,
            startBattle,
            executeBattlePlayerTurn,
            executeBattleBotTurn,
            claimDailyReward,
            registerPlayerAccount,
            loginPlayerAccount,
            saveAccountProgress,
            logoutPlayerAccount,
            savePlayerName,
            setRankingMode,
            publishMyRecord,
            replaceOnlineRanking,
            enqueuePendingSync,
            saveLocalSnapshot,
            syncPendingQueue,
            createTradeOffer,
            completeAcceptedTrade,
            settleSoldTrade,
            cancelTradeOffer,
            setTab,
            setAlbumFilters,
            resetAlbumFilters,
            setLanguage,
            setColorblindMode,
            buyPass,
            claimPassDailyCard,
            claimPassDailyCoins,
            claimPvpMatchResult
        });
    }

    const deps = resolveDependencies();

    if (isCommonJS) {
        module.exports = { createGameEngine };
    } else if (typeof window !== 'undefined' && typeof document !== 'undefined') {
        window.addEventListener('DOMContentLoaded', () => {
            const { catalog, artwork, economy, battle, storage, uiModule, onlineModule } = deps;
            const ui = uiModule.createUI({ catalog, artwork, economy, storage, battle });
            const engine = createGameEngine({ catalog, economy, battle, storage });
            let lastBatchSummary = null;
            const battleUI = {
                mode: 'bot',
                difficulty: 'rookie',
                selectedTeam: [],
                lastUseLoaner: false,
                activeMatch: null,
                animating: false,
                timerId: null
            };

            let onlineClient = null;

            function getOnlineState() {
                if (!onlineClient) return null;
                const st = onlineClient.getStatus();
                return {
                    status: st,
                    uid: st.uid,
                    globalTrades: onlineClient.getGlobalTrades(),
                    waitingPvpRooms: onlineClient.getWaitingPvpRooms(),
                    pvpRoom: onlineClient.getActivePvpRoom()
                };
            }

            if (onlineModule && typeof onlineModule.createOnlineClient === 'function') {
                onlineClient = onlineModule.createOnlineClient({
                    onRankingUpdate(records) {
                        engine.replaceOnlineRanking(records);
                        ui.renderRankingTable(engine.getStoreSnapshot());
                    },
                    onTradesUpdate() {
                        ui.renderTradesSection(engine.getStoreSnapshot(), getOnlineState());
                    },
                    onSellerCompletedTrade(trade) {
                        const res = engine.settleSoldTrade(trade);
                        if (!res.settled) return false;
                        pruneUnavailableBattleTeam();
                        const s = engine.getStoreSnapshot();
                        ui.updateHUD(s);
                        ui.renderAlbum(s);
                        ui.renderTop10(s);
                        ui.renderTradesSection(s, getOnlineState());
                        ui.renderBattleSetup(s, battleUI, getOnlineState());
                        ui.showToast(`¡Intercambio completado! ${trade.claimedByName} aceptó tu oferta y recibiste ${res.cardName}.`, 'success');
                        return true;
                    },
                    onPvpLobbyUpdate() {
                        if (battleUI.mode === 'pvp') {
                            ui.renderBattleSetup(engine.getStoreSnapshot(), battleUI, getOnlineState());
                        }
                    },
                    onPvpRoomUpdate(room) {
                        const st = getOnlineState();
                        if (room && room.status === 'finished' && room.id) {
                            const won = Boolean(st && st.uid && room.winnerUid === st.uid);
                            const claimRes = engine.claimPvpMatchResult(room.id, won, room.reward || 10);
                            if (claimRes.ok) {
                                ui.updateHUD(engine.getStoreSnapshot());
                                if (won && claimRes.credited > 0) {
                                    ui.showToast(`¡Victoria 1vs1! +${economy.formatMoney(claimRes.credited)}`, 'success');
                                }
                            }
                        }
                        if (battleUI.mode === 'pvp') {
                            ui.renderBattleArena(engine.getStoreSnapshot(), battleUI, [], st);
                        }
                    },
                    onStatusChange(st) {
                        ui.renderOnlineStatus(st);
                    }
                });
            }

            function clearPendingBattle(resetTeam = false) {
                if (battleUI.timerId) {
                    clearTimeout(battleUI.timerId);
                    battleUI.timerId = null;
                }
                battleUI.activeMatch = null;
                battleUI.animating = false;
                if (resetTeam) battleUI.selectedTeam = [];
            }

            function pruneUnavailableBattleTeam() {
                const col = engine.getProfile().collection;
                const kept = [];
                const used = new Map();
                for (const id of battleUI.selectedTeam) {
                    const nextCount = (used.get(id) || 0) + 1;
                    if (Number(col[id] || 0) >= nextCount) {
                        used.set(id, nextCount);
                        kept.push(id);
                    }
                }
                battleUI.selectedTeam = kept;
            }

            ui.initSnowLayer();
            ui.initIntroSplash();
            ui.setupHolo3DTiltDelegation();
            ui.renderDragonShowcase();
            ui.renderAllViews(engine.getStoreSnapshot(), battleUI, getOnlineState());

            if (onlineClient) {
                onlineClient.init();
            }

            if (engine.tamperedOnLoad) {
                ui.showToast('Datos locales alterados o corruptos. Se restauró una sesión segura.', 'error');
            }

            // Delegación global de clics dentro de la app (sin funciones expuestas en window)
            document.addEventListener('click', (event) => {
                const target = event.target && typeof event.target.closest === 'function'
                    ? event.target.closest('[data-action], [data-tab], [data-album-status], [data-album-expansion], [data-album-rarity], [data-battle-difficulty]')
                    : null;
                if (!target) return;

                const tab = target.getAttribute('data-tab');
                if (tab) {
                    engine.setTab(tab);
                    const s = engine.getStoreSnapshot();
                    ui.applyTabUI(s.activeTab);
                    if (s.activeTab === 'revelar') ui.renderPackStage(s, lastBatchSummary);
                    if (s.activeTab === 'pases') ui.renderPasses(s);
                    if (s.activeTab === 'combate') ui.renderBattleArena(s, battleUI, [], getOnlineState());
                    if (s.activeTab === 'album') ui.renderAlbum(s);
                    if (s.activeTab === 'top10') ui.renderTop10(s);
                    if (s.activeTab === 'ranking') ui.renderRankingTable(s);
                    if (s.activeTab === 'intercambios') ui.renderTradesSection(s, getOnlineState());
                    return;
                }

                const battleDiff = target.getAttribute('data-battle-difficulty');
                if (battleDiff && battle && battle.BOT_TIERS[battleDiff]) {
                    battleUI.difficulty = battleDiff;
                    ui.renderBattleSetup(engine.getStoreSnapshot(), battleUI);
                    return;
                }

                const albumStatus = target.getAttribute('data-album-status');
                if (albumStatus) {
                    engine.setAlbumFilters({ status: albumStatus });
                    ui.renderAlbum(engine.getStoreSnapshot());
                    return;
                }

                const albumExpansion = target.getAttribute('data-album-expansion');
                if (albumExpansion) {
                    engine.setAlbumFilters({ expansion: albumExpansion });
                    ui.renderAlbum(engine.getStoreSnapshot());
                    return;
                }

                const albumRarity = target.getAttribute('data-album-rarity');
                if (albumRarity) {
                    engine.setAlbumFilters({ rarity: albumRarity });
                    ui.renderAlbum(engine.getStoreSnapshot());
                    return;
                }

                const action = target.getAttribute('data-action');
                if (!action) return;

                if (action === 'dismiss-intro') {
                    ui.dismissIntroSplash();
                } else if (action === 'open-daily-modal') {
                    ui.renderDailyRewardModal(engine.getStoreSnapshot());
                } else if (action === 'close-daily-modal') {
                    ui.closeDailyRewardModal();
                } else if (action === 'open-settings-modal') {
                    ui.renderSettingsModal(engine.getStoreSnapshot());
                } else if (action === 'close-settings-modal') {
                    ui.closeSettingsModal();
                } else if (action === 'set-language') {
                    const lang = target.getAttribute('data-lang');
                    engine.setLanguage(lang);
                    const s = engine.getStoreSnapshot();
                    ui.renderAllViews(s, battleUI, getOnlineState());
                    ui.renderSettingsModal(s);
                } else if (action === 'set-colorblind') {
                    const mode = target.getAttribute('data-cb-mode');
                    engine.setColorblindMode(mode);
                    const s = engine.getStoreSnapshot();
                    ui.applyAccessibilitySettings(s);
                    ui.renderSettingsModal(s);
                } else if (action === 'claim-daily') {
                    const res = engine.claimDailyReward();
                    const s = engine.getStoreSnapshot();
                    ui.updateHUD(s);
                    ui.renderAlbum(s);
                    ui.renderTop10(s);
                    ui.renderDailyRewardModal(s);
                    ui.showToast(res.message, res.toastType);
                } else if (action === 'claim-pass-daily-coins') {
                    const passId = target.getAttribute('data-pass-id');
                    const res = engine.claimPassDailyCoins(passId);
                    const s = engine.getStoreSnapshot();
                    ui.updateHUD(s);
                    ui.renderDailyRewardModal(s);
                    ui.showToast(res.message, res.toastType);
                } else if (action === 'buy-pack') {
                    const exp = target.getAttribute('data-expansion');
                    const count = Number(target.getAttribute('data-count'));
                    const goReveal = target.getAttribute('data-go-reveal') === 'true';
                    const res = engine.buyPacks(exp, count);
                    if (res.ok) {
                        lastBatchSummary = null;
                        if (goReveal) engine.setTab('revelar');
                    }
                    const s = engine.getStoreSnapshot();
                    ui.updateHUD(s);
                    ui.renderPackStage(s, lastBatchSummary);
                    if (goReveal && res.ok) ui.applyTabUI('revelar');
                    ui.showToast(res.message, res.toastType);
                } else if (action === 'reveal-card') {
                    const idx = Number(target.getAttribute('data-index'));
                    if (engine.revealCardAtIndex(idx)) {
                        lastBatchSummary = null;
                        ui.renderPackStage(engine.getStoreSnapshot(), null);
                    }
                } else if (action === 'reveal-next') {
                    if (engine.revealNextCardInPack()) {
                        lastBatchSummary = null;
                        ui.renderPackStage(engine.getStoreSnapshot(), null);
                    }
                } else if (action === 'reveal-all') {
                    if (engine.revealAllCardsInPack()) {
                        lastBatchSummary = null;
                        ui.renderPackStage(engine.getStoreSnapshot(), null);
                    }
                } else if (action === 'collect-pack') {
                    const res = engine.collectCurrentPackAndNext();
                    lastBatchSummary = null;
                    const s = engine.getStoreSnapshot();
                    ui.updateHUD(s);
                    ui.renderPackStage(s, null);
                    ui.renderAlbum(s);
                    ui.renderTop10(s);
                    ui.renderPasses(s);
                    ui.renderTradesSection(s, getOnlineState());
                    ui.showToast(res.message, res.toastType);
                } else if (action === 'reveal-all-packs') {
                    const res = engine.revealAllPacks();
                    if (res.ok) {
                        lastBatchSummary = { packsRevealed: res.packsRevealed, cards: res.cards };
                        engine.setTab('revelar');
                    }
                    const s = engine.getStoreSnapshot();
                    ui.updateHUD(s);
                    ui.renderPackStage(s, lastBatchSummary);
                    ui.renderAlbum(s);
                    ui.renderTop10(s);
                    ui.renderPasses(s);
                    ui.renderTradesSection(s, getOnlineState());
                    if (res.ok) ui.applyTabUI('revelar');
                    ui.showToast(res.message, res.toastType);
                } else if (action === 'buy-pass') {
                    const passId = target.getAttribute('data-pass-id');
                    const res = engine.buyPass(passId);
                    const s = engine.getStoreSnapshot();
                    ui.updateHUD(s);
                    ui.renderAlbum(s);
                    ui.renderTop10(s);
                    ui.renderPasses(s);
                    ui.renderBattleSetup(s, battleUI, getOnlineState());
                    ui.showToast(res.message, res.toastType);
                } else if (action === 'claim-pass-card') {
                    const passId = target.getAttribute('data-pass-id');
                    const res = engine.claimPassDailyCard(passId);
                    const s = engine.getStoreSnapshot();
                    ui.updateHUD(s);
                    ui.renderAlbum(s);
                    ui.renderTop10(s);
                    ui.renderPasses(s);
                    ui.renderBattleSetup(s, battleUI, getOnlineState());
                    ui.showToast(res.message, res.toastType);
                } else if (action === 'reset-album-filters') {
                    engine.resetAlbumFilters();
                    ui.renderAlbum(engine.getStoreSnapshot());
                } else if (action === 'sell-card') {
                    const cardId = target.getAttribute('data-card-id');
                    const sellDupes = target.getAttribute('data-sell-dupes') === 'true';
                    const res = engine.sellCardFromAlbum(cardId, sellDupes);
                    pruneUnavailableBattleTeam();
                    const s = engine.getStoreSnapshot();
                    ui.updateHUD(s);
                    ui.renderAlbum(s);
                    ui.renderTop10(s);
                    ui.renderTradesSection(s, getOnlineState());
                    ui.renderBattleSetup(s, battleUI);
                    ui.showToast(res.message, res.toastType);
                } else if (action === 'sell-all-duplicates') {
                    const res = engine.sellAllDuplicatesFromAlbum();
                    pruneUnavailableBattleTeam();
                    const s = engine.getStoreSnapshot();
                    ui.updateHUD(s);
                    ui.renderAlbum(s);
                    ui.renderTop10(s);
                    ui.renderTradesSection(s, getOnlineState());
                    ui.renderBattleSetup(s, battleUI);
                    ui.showToast(res.message, res.toastType);
                } else if (action === 'battle-auto-team') {
                    if (battle) {
                        battleUI.selectedTeam = battle.autoSelectBestTeam(engine.getProfile().collection);
                        ui.renderBattleSetup(engine.getStoreSnapshot(), battleUI, getOnlineState());
                        if (battleUI.selectedTeam.length < 3) {
                            ui.showToast('Necesitás al menos 3 cartas en tu álbum o usar el Mazo de Préstamo.', 'info');
                        }
                    }
                } else if (action === 'battle-clear-team') {
                    battleUI.selectedTeam = [];
                    ui.renderBattleSetup(engine.getStoreSnapshot(), battleUI, getOnlineState());
                } else if (action === 'battle-pick-card') {
                    const cardId = target.getAttribute('data-card-id');
                    if (cardId && battleUI.selectedTeam.length < 3) {
                        const qty = Number(engine.getProfile().collection[cardId] || 0);
                        const used = battleUI.selectedTeam.filter(id => id === cardId).length;
                        if (used < qty) {
                            battleUI.selectedTeam.push(cardId);
                            ui.renderBattleSetup(engine.getStoreSnapshot(), battleUI, getOnlineState());
                        }
                    }
                } else if (action === 'battle-remove-slot') {
                    const slotIdx = Number(target.getAttribute('data-slot-index'));
                    if (Number.isInteger(slotIdx) && slotIdx >= 0 && slotIdx < battleUI.selectedTeam.length) {
                        battleUI.selectedTeam.splice(slotIdx, 1);
                        ui.renderBattleSetup(engine.getStoreSnapshot(), battleUI, getOnlineState());
                    }
                } else if (action === 'battle-mode') {
                    const nextMode = target.getAttribute('data-battle-mode') === 'pvp' ? 'pvp' : 'bot';
                    battleUI.mode = nextMode;
                    ui.renderBattleArena(engine.getStoreSnapshot(), battleUI, [], getOnlineState());
                } else if (action === 'pvp-create-room' || action === 'pvp-create-loaner') {
                    if (!onlineClient || !battle) return;
                    const useLoaner = action === 'pvp-create-loaner';
                    const profile = engine.getProfile();
                    const built = battle.buildPvpTeam(battleUI.selectedTeam, useLoaner, profile.collection, 'h');
                    if (!built.ok) {
                        ui.showToast(built.message, 'warning');
                        return;
                    }
                    onlineClient.createPvpRoom({
                        hostName: profile.playerName || 'Santi',
                        hostTeam: built.team
                    }).then((res) => {
                        if (!res.ok) {
                            ui.showToast(res.reason || 'No se pudo crear la sala 1vs1.', 'error');
                            return;
                        }
                        ui.renderBattleSetup(engine.getStoreSnapshot(), battleUI, getOnlineState());
                        ui.showToast(`Sala ${res.roomId} creada. Pasale el código a tu amigo.`, 'success');
                    });
                } else if (action === 'pvp-join-room' || action === 'pvp-join-open-room' || action === 'pvp-join-open-loaner') {
                    if (!onlineClient || !battle) return;
                    const useLoaner = action === 'pvp-join-open-loaner';
                    const roomId = action === 'pvp-join-room'
                        ? document.getElementById('pvp-room-code-input')?.value
                        : target.getAttribute('data-room-id');
                    const profile = engine.getProfile();
                    const built = battle.buildPvpTeam(battleUI.selectedTeam, useLoaner, profile.collection, 'g');
                    if (!built.ok) {
                        ui.showToast(built.message, 'warning');
                        return;
                    }
                    onlineClient.joinPvpRoom({
                        roomId,
                        guestName: profile.playerName || 'Rival',
                        guestTeam: built.team
                    }).then((res) => {
                        if (!res.ok) {
                            ui.showToast(res.reason || 'No se pudo unir a la sala.', 'error');
                            return;
                        }
                        ui.renderBattleArena(engine.getStoreSnapshot(), battleUI, [], getOnlineState());
                        ui.showToast(`¡Entraste a la sala ${res.roomId}!`, 'success');
                    });
                } else if (action === 'pvp-leave-room') {
                    if (onlineClient) {
                        const room = onlineClient.getActivePvpRoom();
                        onlineClient.leavePvpRoom(room && room.id, engine.getProfile().playerName || 'Jugador').then(() => {
                            ui.renderBattleSetup(engine.getStoreSnapshot(), battleUI, getOnlineState());
                        });
                    }
                } else if (action === 'battle-start' || action === 'battle-start-loaner' || action === 'battle-rematch') {
                    const useLoaner = action === 'battle-start-loaner' || (action === 'battle-rematch' && battleUI.lastUseLoaner);
                    const res = engine.startBattle({
                        playerCardIds: battleUI.selectedTeam,
                        useLoaner,
                        difficulty: battleUI.difficulty
                    });
                    if (!res.ok) {
                        ui.showToast(res.message, res.toastType);
                        return;
                    }
                    battleUI.mode = 'bot';
                    battleUI.lastUseLoaner = useLoaner;
                    battleUI.activeMatch = res.match;
                    battleUI.animating = false;
                    ui.renderBattleArena(engine.getStoreSnapshot(), battleUI, [{ type: 'enter', side: 'player' }, { type: 'enter', side: 'bot' }], getOnlineState());
                } else if (action === 'battle-forfeit') {
                    if (battleUI.mode === 'pvp' && onlineClient && onlineClient.getActivePvpRoom()) {
                        const room = onlineClient.getActivePvpRoom();
                        onlineClient.leavePvpRoom(room.id, engine.getProfile().playerName || 'Jugador').then(() => {
                            ui.renderBattleSetup(engine.getStoreSnapshot(), battleUI, getOnlineState());
                        });
                    } else {
                        clearPendingBattle(false);
                        ui.renderBattleSetup(engine.getStoreSnapshot(), battleUI, getOnlineState());
                    }
                } else if (action === 'battle-move' || action === 'battle-switch') {
                    const move = action === 'battle-switch' ? 'switch' : target.getAttribute('data-move');
                    const switchIdx = action === 'battle-switch' ? Number(target.getAttribute('data-switch-index')) : -1;

                    if (battleUI.mode === 'pvp' && onlineClient && onlineClient.getActivePvpRoom()) {
                        const room = onlineClient.getActivePvpRoom();
                        onlineClient.submitPvpTurn({
                            roomId: room.id,
                            action: move,
                            targetIndex: switchIdx,
                            battleModule: battle
                        }).then((res) => {
                            if (!res.ok) {
                                ui.showToast(res.reason || 'No se pudo enviar la jugada.', 'warning');
                            }
                        });
                        return;
                    }

                    if (!battleUI.activeMatch || battleUI.animating) return;
                    const playerRes = engine.executeBattlePlayerTurn(battleUI.activeMatch, move, switchIdx);
                    if (!playerRes.ok) {
                        ui.showToast(playerRes.message, playerRes.toastType);
                        return;
                    }

                    if (playerRes.matchEnded) {
                        ui.updateHUD(engine.getStoreSnapshot());
                        ui.renderBattleArena(engine.getStoreSnapshot(), battleUI, playerRes.events);
                        if (playerRes.rewardEarned > 0) {
                            ui.showToast(`¡Victoria! +${economy.formatMoney(playerRes.rewardEarned)}`, 'success');
                        }
                        return;
                    }

                    battleUI.animating = true;
                    ui.renderBattleArena(engine.getStoreSnapshot(), battleUI, playerRes.events);
                    battleUI.timerId = setTimeout(() => {
                        battleUI.timerId = null;
                        if (!battleUI.activeMatch) return;
                        const botRes = engine.executeBattleBotTurn(battleUI.activeMatch);
                        battleUI.animating = false;
                        ui.updateHUD(engine.getStoreSnapshot());
                        ui.renderBattleArena(engine.getStoreSnapshot(), battleUI, botRes.ok ? botRes.events : []);
                        if (botRes.matchEnded) {
                            ui.showToast('El bot ganó este combate.', 'warning');
                        }
                    }, 520);
                } else if (action === 'register-account') {
                    const name = document.getElementById('account-name-input')?.value;
                    const email = document.getElementById('account-email-input')?.value;
                    const pass = document.getElementById('account-password-input')?.value;
                    const res = engine.registerPlayerAccount(name, email, pass);
                    if (res.ok) {
                        lastBatchSummary = null;
                        clearPendingBattle(true);
                        const passEl = document.getElementById('account-password-input');
                        if (passEl) passEl.value = '';
                    }
                    ui.renderAllViews(engine.getStoreSnapshot(), battleUI, getOnlineState());
                    ui.showToast(res.message, res.toastType);
                } else if (action === 'login-account') {
                    const email = document.getElementById('account-email-input')?.value;
                    const pass = document.getElementById('account-password-input')?.value;
                    const res = engine.loginPlayerAccount(email, pass);
                    if (res.ok) {
                        lastBatchSummary = null;
                        clearPendingBattle(true);
                        const passEl = document.getElementById('account-password-input');
                        if (passEl) passEl.value = '';
                    }
                    ui.renderAllViews(engine.getStoreSnapshot(), battleUI, getOnlineState());
                    ui.showToast(res.message, res.toastType);
                } else if (action === 'save-account') {
                    const name = document.getElementById('account-name-input')?.value;
                    const res = engine.saveAccountProgress(name);
                    ui.renderAllViews(engine.getStoreSnapshot(), battleUI, getOnlineState());
                    ui.showToast(res.message, res.toastType);
                } else if (action === 'logout-account') {
                    const res = engine.logoutPlayerAccount();
                    if (res.ok) {
                        lastBatchSummary = null;
                        clearPendingBattle(true);
                    }
                    ui.renderAllViews(engine.getStoreSnapshot(), battleUI, getOnlineState());
                    ui.showToast(res.message, res.toastType);
                } else if (action === 'save-player-name') {
                    const name = document.getElementById('player-name-input')?.value;
                    const res = engine.savePlayerName(name);
                    ui.renderAllViews(engine.getStoreSnapshot(), battleUI, getOnlineState());
                    ui.showToast(res.message, res.toastType);
                } else if (action === 'ranking-mode') {
                    engine.setRankingMode(target.getAttribute('data-mode'));
                    ui.renderRankingTable(engine.getStoreSnapshot());
                } else if (action === 'publish-record') {
                    const alias = document.getElementById('player-name-input')?.value;
                    const res = engine.publishMyRecord(alias);
                    ui.updateHUD(engine.getStoreSnapshot());
                    ui.renderRankingTable(engine.getStoreSnapshot());
                    if (onlineClient && res.record) {
                        onlineClient.publishRanking(res.record).then((pub) => {
                            if (pub.ok) {
                                ui.showToast('¡Récord publicado en Firebase!', 'success');
                            } else {
                                engine.enqueuePendingSync(res.record);
                                ui.updateHUD(engine.getStoreSnapshot());
                                ui.showToast(`Guardado local pendiente (${pub.reason}).`, 'warning');
                            }
                        });
                    } else {
                        ui.showToast(res.message, res.toastType);
                    }
                } else if (action === 'save-snapshot') {
                    const alias = document.getElementById('player-name-input')?.value;
                    const res = engine.saveLocalSnapshot(alias);
                    ui.updateHUD(engine.getStoreSnapshot());
                    ui.renderRankingTable(engine.getStoreSnapshot());
                    ui.showToast(res.message, res.toastType);
                } else if (action === 'sync-queue') {
                    const snap = engine.getStoreSnapshot();
                    if (onlineClient && snap.pendingSyncQueue && snap.pendingSyncQueue.length > 0) {
                        const latest = snap.pendingSyncQueue[snap.pendingSyncQueue.length - 1];
                        onlineClient.publishRanking(latest).then((pub) => {
                            if (pub.ok) {
                                const res = engine.syncPendingQueue();
                                ui.updateHUD(engine.getStoreSnapshot());
                                ui.renderRankingTable(engine.getStoreSnapshot());
                                ui.showToast(res.message, res.toastType);
                            } else {
                                ui.showToast(`No se pudo sincronizar: ${pub.reason}`, 'error');
                            }
                        });
                    } else {
                        const res = engine.syncPendingQueue();
                        ui.updateHUD(engine.getStoreSnapshot());
                        ui.renderRankingTable(engine.getStoreSnapshot());
                        ui.showToast(res.message, res.toastType);
                    }
                } else if (action === 'create-trade') {
                    const offerId = document.getElementById('trade-offer-card')?.value;
                    const wantId = document.getElementById('trade-want-card')?.value;
                    const noteEl = document.getElementById('trade-note-input');
                    const res = engine.createTradeOffer(offerId, wantId, noteEl?.value);
                    if (res.ok && noteEl) noteEl.value = '';
                    pruneUnavailableBattleTeam();
                    const s = engine.getStoreSnapshot();
                    ui.updateHUD(s);
                    ui.renderAlbum(s);
                    ui.renderTradesSection(s, getOnlineState());
                    ui.renderBattleSetup(s, battleUI);
                    if (res.ok && res.offer && onlineClient) {
                        onlineClient.publishTrade(res.offer).then((pub) => {
                            if (pub.ok) {
                                ui.showToast('Oferta publicada en Firebase para todos.', 'success');
                            } else {
                                ui.showToast(`Oferta guardada localmente (Firebase: ${pub.reason}).`, 'warning');
                            }
                        });
                    } else {
                        ui.showToast(res.message, res.toastType);
                    }
                } else if (action === 'accept-trade') {
                    const tradeId = target.getAttribute('data-trade-id');
                    if (!onlineClient || !tradeId) return;
                    const trade = onlineClient.getGlobalTrades().find(t => t.id === tradeId);
                    if (!trade) {
                        ui.showToast('La oferta ya no está disponible.', 'warning');
                        return;
                    }
                    const profile = engine.getProfile();
                    if (Number(profile.collection[trade.wantCardId] || 0) <= 0) {
                        ui.showToast(`Necesitás ${trade.wantCardName} en tu colección para aceptar.`, 'warning');
                        return;
                    }
                    onlineClient.acceptTrade(tradeId, profile.playerName || 'Jugador').then((txRes) => {
                        if (!txRes.ok) {
                            ui.showToast(txRes.reason || 'No se pudo completar el intercambio.', 'error');
                            ui.renderTradesSection(engine.getStoreSnapshot(), getOnlineState());
                            return;
                        }
                        const done = engine.completeAcceptedTrade(txRes.trade.wantCardId, txRes.trade.offerCardId);
                        pruneUnavailableBattleTeam();
                        const s = engine.getStoreSnapshot();
                        ui.updateHUD(s);
                        ui.renderAlbum(s);
                        ui.renderTop10(s);
                        ui.renderTradesSection(s, getOnlineState());
                        ui.renderBattleSetup(s, battleUI);
                        ui.showToast(done.message, done.toastType);
                    });
                } else if (action === 'cancel-trade') {
                    const tradeId = target.getAttribute('data-trade-id');
                    if (onlineClient && tradeId) {
                        onlineClient.cancelTrade(tradeId).then((txRes) => {
                            if (!txRes.ok) {
                                ui.showToast(txRes.reason || 'No se pudo cancelar en Firebase.', 'error');
                                return;
                            }
                            if (txRes.outcome === 'already_completed' && txRes.trade) {
                                const settled = engine.settleSoldTrade(txRes.trade);
                                pruneUnavailableBattleTeam();
                                const s = engine.getStoreSnapshot();
                                ui.updateHUD(s);
                                ui.renderAlbum(s);
                                ui.renderTop10(s);
                                ui.renderTradesSection(s, getOnlineState());
                                ui.renderBattleSetup(s, battleUI);
                                if (settled.settled) {
                                    ui.showToast(`¡Tu oferta ya había sido aceptada! Recibiste ${settled.cardName}.`, 'success');
                                }
                                return;
                            }
                            const res = engine.cancelTradeOffer(tradeId);
                            const s = engine.getStoreSnapshot();
                            ui.updateHUD(s);
                            ui.renderAlbum(s);
                            ui.renderTradesSection(s, getOnlineState());
                            ui.showToast(res.message, res.toastType);
                        });
                    } else {
                        const res = engine.cancelTradeOffer(tradeId);
                        const s = engine.getStoreSnapshot();
                        ui.updateHUD(s);
                        ui.renderAlbum(s);
                        ui.renderTradesSection(s, getOnlineState());
                        ui.showToast(res.message, res.toastType);
                    }
                }
            });

            const rankingSort = document.getElementById('ranking-sort-select');
            if (rankingSort) {
                rankingSort.addEventListener('change', () => {
                    ui.renderRankingTable(engine.getStoreSnapshot());
                });
            }

            const albumSearch = document.getElementById('album-search-input');
            if (albumSearch) {
                albumSearch.addEventListener('input', () => {
                    engine.setAlbumFilters({ search: albumSearch.value });
                    ui.renderAlbum(engine.getStoreSnapshot());
                });
            }

            const albumSort = document.getElementById('album-sort-select');
            if (albumSort) {
                albumSort.addEventListener('change', () => {
                    engine.setAlbumFilters({ sort: albumSort.value });
                    ui.renderAlbum(engine.getStoreSnapshot());
                });
            }
        });
    }
})(typeof globalThis !== 'undefined' ? globalThis : this);
