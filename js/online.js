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

        return Object.freeze({
            init,
            isSdkAvailable,
            isReady,
            getStatus,
            getGlobalTrades,
            publishRanking,
            publishTrade,
            acceptTrade,
            cancelTrade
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
