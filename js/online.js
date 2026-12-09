(function initOnlineModule(root) {
    'use strict';

    const FIREBASE_CONFIG = {
        apiKey: "AIzaSyCvt9J4CS5GsaUlIceCvdKgLW1lxrmSnNM",
        authDomain: "tcg-online-26ca4.firebaseapp.com",
        projectId: "tcg-online-26ca4",
        storageBucket: "tcg-online-26ca4.firebasestorage.app",
        messagingSenderId: "324653688490",
        appId: "1:324653688490:web:18c1d9ca871b4bd9e252d3",
        measurementId: "G-WQ0P4KYF9C"
    };

    function createOnlineClient({
        onRankingUpdate = () => {},
        onTradesUpdate = () => {},
        onSellerCompletedTrade = () => {},
        onPvpLobbyUpdate = () => {},
        onPvpRoomUpdate = () => {},
        onStatusChange = () => {}
    } = {}) {
        let app = null;
        let auth = null;
        let db = null;
        let currentUser = null;
        let initPromise = null;
        let unsubRankings = null;
        let unsubOpenTrades = null;
        let unsubSellerTrades = null;
        let unsubPvpLobby = null;
        let unsubActivePvpRoom = null;
        let activePvpRoomId = null;
        let activePvpRoom = null;
        let waitingPvpRooms = [];
        let globalTrades = [];
        let status = {
            state: 'idle',
            label: 'Conectando a Firebase...',
            uid: null,
            errorCode: null
        };
        const settlingTradeIds = new Set();

        function isSdkAvailable() {
            return typeof firebase !== 'undefined'
                && typeof firebase.initializeApp === 'function'
                && typeof firebase.auth === 'function'
                && typeof firebase.firestore === 'function';
        }

        function setStatus(patch) {
            status = { ...status, ...patch };
            onStatusChange({ ...status });
        }

        function getStatus() {
            return { ...status };
        }

        function getGlobalTrades() {
            return globalTrades.map(t => ({ ...t }));
        }

        function getWaitingPvpRooms() {
            return waitingPvpRooms.map(r => ({ ...r }));
        }

        function getActivePvpRoom() {
            return activePvpRoom ? { ...activePvpRoom } : null;
        }

        function isReady() {
            return Boolean(db && auth && currentUser && currentUser.uid);
        }

        function formatFirebaseError(err) {
            const code = err && err.code ? String(err.code) : '';
            if (code.includes('permission-denied')) {
                return 'Faltan permisos en Firestore (Reglas).';
            }
            if (code.includes('operation-not-allowed') || code.includes('admin-restricted-operation')) {
                return 'Activá "Anónimo" en Firebase Authentication.';
            }
            if (code.includes('network-request-failed') || code.includes('unavailable')) {
                return 'Sin conexión con Firebase.';
            }
            return err && err.message ? String(err.message).slice(0, 80) : 'Error de conexión con Firebase.';
        }

        function attachRealtimeListeners(uid) {
            if (!db) return;

            if (unsubRankings) unsubRankings();
            if (unsubOpenTrades) unsubOpenTrades();
            if (unsubSellerTrades) unsubSellerTrades();
            if (unsubPvpLobby) unsubPvpLobby();

            unsubRankings = db.collection('rankings')
                .limit(100)
                .onSnapshot(
                    (snapshot) => {
                        const list = [];
                        snapshot.forEach((doc) => {
                            const d = doc.data() || {};
                            list.push({
                                id: String(d.uid || doc.id),
                                playerName: String(d.playerName || 'Jugador').slice(0, 24),
                                netWorth: Number(d.netWorth || 0),
                                balance: Number(d.balance || 0),
                                top10Count: Number(d.top10Count || 0),
                                packsOpened: Number(d.packsOpened || 0),
                                updatedAt: typeof d.updatedAt === 'string' ? d.updatedAt : new Date().toISOString(),
                                statusLabel: 'Online • Firebase'
                            });
                        });
                        setStatus({ state: 'connected', label: 'Firebase Online • En vivo', errorCode: null });
                        onRankingUpdate(list);
                    },
                    (err) => {
                        setStatus({
                            state: 'error',
                            label: formatFirebaseError(err),
                            errorCode: err && err.code ? err.code : 'firestore_error'
                        });
                    }
                );

            unsubOpenTrades = db.collection('trades')
                .where('status', '==', 'open')
                .limit(60)
                .onSnapshot(
                    (snapshot) => {
                        const list = [];
                        snapshot.forEach((doc) => {
                            const d = doc.data() || {};
                            list.push({
                                id: String(d.id || doc.id),
                                sellerUid: String(d.sellerUid || ''),
                                ownerKey: String(d.ownerKey || ''),
                                senderName: String(d.senderName || 'Jugador').slice(0, 24),
                                offerCardId: String(d.offerCardId || ''),
                                offerCardName: String(d.offerCardName || ''),
                                wantCardId: String(d.wantCardId || ''),
                                wantCardName: String(d.wantCardName || ''),
                                note: String(d.note || '').slice(0, 60),
                                status: String(d.status || 'open'),
                                createdAt: typeof d.createdAt === 'string' ? d.createdAt : ''
                            });
                        });
                        list.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
                        globalTrades = list;
                        onTradesUpdate(getGlobalTrades());
                    },
                    (err) => {
                        setStatus({
                            state: 'error',
                            label: formatFirebaseError(err),
                            errorCode: err && err.code ? err.code : 'firestore_error'
                        });
                    }
                );

            unsubSellerTrades = db.collection('trades')
                .where('sellerUid', '==', uid)
                .limit(30)
                .onSnapshot(
                    (snapshot) => {
                        snapshot.forEach((doc) => {
                            const d = doc.data() || {};
                            const tradeId = String(d.id || doc.id);
                            if (d.status === 'completed' && !d.sellerSettled && !settlingTradeIds.has(tradeId)) {
                                settlingTradeIds.add(tradeId);
                                Promise.resolve(onSellerCompletedTrade({
                                    id: tradeId,
                                    ownerKey: String(d.ownerKey || ''),
                                    offerCardId: String(d.offerCardId || ''),
                                    offerCardName: String(d.offerCardName || ''),
                                    wantCardId: String(d.wantCardId || ''),
                                    wantCardName: String(d.wantCardName || ''),
                                    claimedByName: String(d.claimedByName || 'Otro jugador')
                                })).then((settledLocally) => {
                                    if (settledLocally) {
                                        return db.collection('trades').doc(tradeId).update({
                                            sellerSettled: true,
                                            settledAt: new Date().toISOString()
                                        }).catch(() => {});
                                    }
                                    return null;
                                }).finally(() => {
                                    settlingTradeIds.delete(tradeId);
                                });
                            }
                        });
                    },
                    () => {}
                );

            unsubPvpLobby = db.collection('pvpRooms')
                .where('status', '==', 'waiting')
                .limit(20)
                .onSnapshot(
                    (snapshot) => {
                        const list = [];
                        snapshot.forEach((doc) => {
                            const d = doc.data() || {};
                            list.push({
                                id: String(d.id || doc.id),
                                hostUid: String(d.hostUid || ''),
                                hostName: String(d.hostName || 'Jugador').slice(0, 24),
                                reward: Number(d.reward || 10),
                                createdAt: typeof d.createdAt === 'string' ? d.createdAt : ''
                            });
                        });
                        list.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
                        waitingPvpRooms = list;
                        onPvpLobbyUpdate(getWaitingPvpRooms());
                    },
                    () => {}
                );
        }

        async function init() {
            if (initPromise) return initPromise;
            initPromise = (async () => {
                if (!isSdkAvailable()) {
                    setStatus({ state: 'unavailable', label: 'Modo local (sin SDK Firebase)', uid: null });
                    return false;
                }
                try {
                    app = firebase.apps && firebase.apps.length > 0
                        ? firebase.app()
                        : firebase.initializeApp(FIREBASE_CONFIG);
                    auth = firebase.auth();
                    db = firebase.firestore();

                    currentUser = auth.currentUser;
                    if (!currentUser) {
                        const cred = await auth.signInAnonymously();
                        currentUser = cred.user;
                    }

                    if (!currentUser || !currentUser.uid) {
                        setStatus({ state: 'error', label: 'No se pudo autenticar en Firebase.' });
                        return false;
                    }

                    setStatus({
                        state: 'connected',
                        label: 'Firebase Online • En vivo',
                        uid: currentUser.uid,
                        errorCode: null
                    });
                    attachRealtimeListeners(currentUser.uid);
                    return true;
                } catch (err) {
                    setStatus({
                        state: 'error',
                        label: formatFirebaseError(err),
                        errorCode: err && err.code ? err.code : 'init_error'
                    });
                    return false;
                }
            })();
            return initPromise;
        }

        async function ensureReady() {
            if (isReady()) return true;
            return init();
        }

        async function publishRanking(record) {
            const ready = await ensureReady();
            if (!ready) {
                return { ok: false, reason: status.label };
            }
            try {
                const payload = {
                    uid: currentUser.uid,
                    playerName: String(record.playerName || 'Santi').slice(0, 24),
                    netWorth: Number(record.netWorth || 0),
                    balance: Number(record.balance || 0),
                    top10Count: Number(record.top10Count || 0),
                    packsOpened: Number(record.packsOpened || 0),
                    statusLabel: 'Online • Firebase',
                    updatedAt: new Date().toISOString()
                };
                await db.collection('rankings').doc(currentUser.uid).set(payload, { merge: true });
                setStatus({ state: 'connected', label: 'Firebase Online • En vivo', errorCode: null });
                return { ok: true, entry: { ...payload, id: currentUser.uid } };
            } catch (err) {
                const msg = formatFirebaseError(err);
                setStatus({ state: 'error', label: msg, errorCode: err && err.code ? err.code : 'write_error' });
                return { ok: false, reason: msg };
            }
        }

        async function publishTrade(offer) {
            const ready = await ensureReady();
            if (!ready) {
                return { ok: false, reason: status.label };
            }
            try {
                await db.collection('trades').doc(offer.id).set({
                    id: offer.id,
                    sellerUid: currentUser.uid,
                    ownerKey: String(offer.ownerKey || ''),
                    senderName: String(offer.senderName || 'Santi').slice(0, 24),
                    offerCardId: String(offer.offerCardId),
                    offerCardName: String(offer.offerCardName),
                    wantCardId: String(offer.wantCardId),
                    wantCardName: String(offer.wantCardName),
                    note: String(offer.note || '').slice(0, 60),
                    status: 'open',
                    sellerSettled: false,
                    claimedByUid: null,
                    claimedByName: null,
                    createdAt: new Date().toISOString()
                });
                return { ok: true };
            } catch (err) {
                return { ok: false, reason: formatFirebaseError(err) };
            }
        }

        async function acceptTrade(tradeId, buyerName) {
            const ready = await ensureReady();
            if (!ready) {
                return { ok: false, reason: status.label };
            }
            const ref = db.collection('trades').doc(tradeId);
            try {
                const result = await db.runTransaction(async (tx) => {
                    const snap = await tx.get(ref);
                    if (!snap.exists) {
                        return { ok: false, reason: 'Esta oferta ya no existe.' };
                    }
                    const data = snap.data() || {};
                    if (data.status !== 'open') {
                        return { ok: false, reason: 'Esta oferta ya fue tomada por otro jugador.' };
                    }
                    if (data.sellerUid === currentUser.uid) {
                        return { ok: false, reason: 'No podés aceptar tu propia oferta.' };
                    }
                    tx.update(ref, {
                        status: 'completed',
                        claimedByUid: currentUser.uid,
                        claimedByName: String(buyerName || 'Jugador').slice(0, 24),
                        completedAt: new Date().toISOString()
                    });
                    return {
                        ok: true,
                        trade: {
                            id: tradeId,
                            offerCardId: data.offerCardId,
                            offerCardName: data.offerCardName,
                            wantCardId: data.wantCardId,
                            wantCardName: data.wantCardName,
                            senderName: data.senderName
                        }
                    };
                });
                return result;
            } catch (err) {
                return { ok: false, reason: formatFirebaseError(err) };
            }
        }

        async function cancelTrade(tradeId) {
            const ready = await ensureReady();
            if (!ready) {
                return { ok: true, outcome: 'local_only' };
            }
            const ref = db.collection('trades').doc(tradeId);
            try {
                const res = await db.runTransaction(async (tx) => {
                    const snap = await tx.get(ref);
                    if (!snap.exists) {
                        return { ok: true, outcome: 'not_found' };
                    }
                    const data = snap.data() || {};
                    if (data.sellerUid !== currentUser.uid) {
                        return { ok: false, reason: 'Esta oferta pertenece a otro jugador.' };
                    }
                    if (data.status === 'completed') {
                        if (!data.sellerSettled) {
                            tx.update(ref, {
                                sellerSettled: true,
                                settledAt: new Date().toISOString()
                            });
                        }
                        return {
                            ok: true,
                            outcome: 'already_completed',
                            trade: {
                                id: tradeId,
                                ownerKey: String(data.ownerKey || ''),
                                offerCardId: String(data.offerCardId || ''),
                                offerCardName: String(data.offerCardName || ''),
                                wantCardId: String(data.wantCardId || ''),
                                wantCardName: String(data.wantCardName || ''),
                                claimedByName: String(data.claimedByName || 'Otro jugador')
                            }
                        };
                    }
                    tx.delete(ref);
                    return { ok: true, outcome: 'cancelled' };
                });
                return res;
            } catch (err) {
                return { ok: false, reason: formatFirebaseError(err) };
            }
        }

        function generateRoomCode() {
            const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
            let out = '';
            for (let i = 0; i < 6; i++) {
                out += chars[Math.floor(Math.random() * chars.length)];
            }
            return out;
        }

        function subscribePvpRoom(roomId) {
            if (!db || !roomId) return;
            if (unsubActivePvpRoom) unsubActivePvpRoom();
            activePvpRoomId = roomId;
            unsubActivePvpRoom = db.collection('pvpRooms').doc(roomId).onSnapshot(
                (doc) => {
                    if (!doc.exists) {
                        activePvpRoom = null;
                        activePvpRoomId = null;
                        if (unsubActivePvpRoom) {
                            unsubActivePvpRoom();
                            unsubActivePvpRoom = null;
                        }
                        onPvpRoomUpdate(null);
                        return;
                    }
                    activePvpRoom = { id: doc.id, ...(doc.data() || {}) };
                    onPvpRoomUpdate(getActivePvpRoom());
                },
                (err) => {
                    setStatus({ state: 'error', label: formatFirebaseError(err), errorCode: err && err.code ? err.code : 'pvp_error' });
                }
            );
        }

        async function createPvpRoom({ hostName, hostTeam }) {
            const ready = await ensureReady();
            if (!ready) return { ok: false, reason: status.label };
            const code = generateRoomCode();
            const nowIso = new Date().toISOString();
            const roomData = {
                id: code,
                status: 'waiting',
                hostUid: currentUser.uid,
                hostName: String(hostName || 'Jugador').slice(0, 24),
                hostTeam,
                guestUid: null,
                guestName: null,
                guestTeam: [],
                hostActiveIndex: 0,
                guestActiveIndex: 0,
                turnUid: currentUser.uid,
                turnNumber: 1,
                winnerUid: null,
                reward: 10.00,
                lastEvents: [],
                log: [`⏳ Sala ${code} creada por ${String(hostName || 'Jugador').slice(0, 24)}. Esperando rival...`],
                createdAt: nowIso,
                updatedAt: nowIso
            };
            try {
                await db.collection('pvpRooms').doc(code).set(roomData);
                activePvpRoom = roomData;
                subscribePvpRoom(code);
                return { ok: true, roomId: code, room: getActivePvpRoom() };
            } catch (err) {
                return { ok: false, reason: formatFirebaseError(err) };
            }
        }

        async function joinPvpRoom({ roomId, guestName, guestTeam }) {
            const ready = await ensureReady();
            if (!ready) return { ok: false, reason: status.label };
            const code = String(roomId || '').trim().toUpperCase().slice(0, 8);
            if (!code) return { ok: false, reason: 'Ingresá un código de sala válido.' };
            const ref = db.collection('pvpRooms').doc(code);
            try {
                const res = await db.runTransaction(async (tx) => {
                    const snap = await tx.get(ref);
                    if (!snap.exists) {
                        return { ok: false, reason: `No existe ninguna sala con el código ${code}.` };
                    }
                    const data = snap.data() || {};
                    if (data.status !== 'waiting') {
                        return { ok: false, reason: 'Esa sala ya está en combate o finalizada.' };
                    }
                    if (data.hostUid === currentUser.uid) {
                        return { ok: false, reason: 'No podés unirte a tu propia sala.' };
                    }
                    const cleanGuest = String(guestName || 'Rival').slice(0, 24);
                    const nextLog = [`⚔️ ¡${cleanGuest} se unió! Comienza el turno de ${data.hostName}.`, ...(Array.isArray(data.log) ? data.log : [])].slice(0, 30);
                    tx.update(ref, {
                        status: 'playing',
                        guestUid: currentUser.uid,
                        guestName: cleanGuest,
                        guestTeam,
                        turnUid: data.hostUid,
                        turnNumber: 1,
                        lastEvents: [
                            { type: 'enter', side: 'host' },
                            { type: 'enter', side: 'guest' }
                        ],
                        log: nextLog,
                        updatedAt: new Date().toISOString()
                    });
                    return { ok: true, roomId: code };
                });
                if (res.ok) subscribePvpRoom(code);
                return res;
            } catch (err) {
                return { ok: false, reason: formatFirebaseError(err) };
            }
        }

        async function submitPvpTurn({ roomId, action, targetIndex = -1, battleModule }) {
            const ready = await ensureReady();
            if (!ready) return { ok: false, reason: status.label };
            const code = roomId || activePvpRoomId;
            if (!code || !battleModule) return { ok: false, reason: 'No hay partida 1vs1 activa.' };
            const ref = db.collection('pvpRooms').doc(code);
            try {
                return await db.runTransaction(async (tx) => {
                    const snap = await tx.get(ref);
                    if (!snap.exists) return { ok: false, reason: 'La sala ya no existe.' };
                    const data = snap.data() || {};
                    const step = battleModule.executePvpTurn(data, currentUser.uid, action, targetIndex, Math.random);
                    if (!step.ok) return { ok: false, reason: step.message };
                    tx.update(ref, {
                        ...step.patch,
                        updatedAt: new Date().toISOString()
                    });
                    return { ok: true };
                });
            } catch (err) {
                return { ok: false, reason: formatFirebaseError(err) };
            }
        }

        async function leavePvpRoom(roomId, leaverName) {
            const code = roomId || activePvpRoomId;
            if (unsubActivePvpRoom) {
                unsubActivePvpRoom();
                unsubActivePvpRoom = null;
            }
            activePvpRoomId = null;
            activePvpRoom = null;
            onPvpRoomUpdate(null);

            if (!code || !isReady()) return { ok: true };
            const ref = db.collection('pvpRooms').doc(code);
            try {
                await db.runTransaction(async (tx) => {
                    const snap = await tx.get(ref);
                    if (!snap.exists) return;
                    const data = snap.data() || {};
                    if (data.status === 'waiting' && data.hostUid === currentUser.uid) {
                        tx.delete(ref);
                        return;
                    }
                    if (data.status === 'playing' && (data.hostUid === currentUser.uid || data.guestUid === currentUser.uid)) {
                        const isHost = data.hostUid === currentUser.uid;
                        const winnerUid = isHost ? data.guestUid : data.hostUid;
                        const nextLog = [`🏳️ ${String(leaverName || 'Jugador').slice(0, 24)} abandonó la sala.`, ...(Array.isArray(data.log) ? data.log : [])].slice(0, 30);
                        tx.update(ref, {
                            status: 'finished',
                            winnerUid,
                            lastEvents: [],
                            log: nextLog,
                            updatedAt: new Date().toISOString()
                        });
                    }
                });
                return { ok: true };
            } catch (err) {
                return { ok: false, reason: formatFirebaseError(err) };
            }
        }

        return Object.freeze({
            init,
            isSdkAvailable,
            isReady,
            getStatus,
            getGlobalTrades,
            getWaitingPvpRooms,
            getActivePvpRoom,
            publishRanking,
            publishTrade,
            acceptTrade,
            cancelTrade,
            createPvpRoom,
            joinPvpRoom,
            submitPvpTurn,
            leavePvpRoom
        });
    }

    const onlineExport = Object.freeze({
        FIREBASE_CONFIG: Object.freeze({ ...FIREBASE_CONFIG }),
        createOnlineClient
    });

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = onlineExport;
    } else {
        root.__SANTI_TCG_MODULES__ = root.__SANTI_TCG_MODULES__ || {};
        root.__SANTI_TCG_MODULES__.online = onlineExport;
    }
})(typeof globalThis !== 'undefined' ? globalThis : this);
