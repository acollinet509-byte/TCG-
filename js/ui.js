(function initUIModule(root) {
    'use strict';

    function createUI({ catalog, artwork, economy, storage, battle }) {
        let lastTiltedEl = null;

        function escapeHTML(str) {
            return String(str ?? '')
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#39;');
        }

        function getRarityLabel(r) {
            return catalog.RARITY_LABELS[r] || 'Común';
        }

        function getRarityFrameClass(r, artType = '') {
            if (artType === 'juicio_final_mask') return 'juicio-final-frame';
            if (artType === 'crimson_black_spider') return 'crimson-spider-frame';
            return {
                common: 'common-frame',
                uncommon: 'uncommon-frame',
                rare: 'rare-frame',
                epic: 'epic-frame',
                ultra_rare: 'ultra-rare-frame',
                legendary: 'legendary-frame',
                top10: 'top10-frame',
                unique: 'unique-red-frame'
            }[r] || 'common-frame';
        }

        function getExpansionLabel(exp) {
            return catalog.EXPANSION_LABELS[exp] || 'Aura Fighters';
        }

        function initSnowLayer() {
            try {
                const canvas = document.getElementById('fireworks-layer');
                if (!canvas || typeof canvas.getContext !== 'function' || typeof window === 'undefined' || typeof window.requestAnimationFrame !== 'function') {
                    return;
                }
                const ctx = canvas.getContext('2d');
                if (!ctx) return;

                let width = canvas.width = window.innerWidth || 1280;
                let height = canvas.height = window.innerHeight || 720;

                const onResize = () => {
                    width = canvas.width = window.innerWidth || 1280;
                    height = canvas.height = window.innerHeight || 720;
                };
                window.addEventListener('resize', onResize);

                const palette = ['#fbbf24', '#fde047', '#34d399', '#38bdf8', '#fb7185', '#c084fc'];
                const rockets = [];
                const sparks = [];
                let lastLaunch = 0;

                function launchRocket() {
                    rockets.push({
                        x: width * (0.12 + Math.random() * 0.76),
                        y: height + 10,
                        vx: (Math.random() - 0.5) * 1.4,
                        vy: -(5.2 + Math.random() * 2.8),
                        targetY: height * (0.14 + Math.random() * 0.34),
                        color: palette[Math.floor(Math.random() * palette.length)]
                    });
                }

                function explode(x, y, color) {
                    const count = 26 + Math.floor(Math.random() * 14);
                    for (let i = 0; i < count; i++) {
                        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.22;
                        const speed = 1.4 + Math.random() * 3.1;
                        sparks.push({
                            x,
                            y,
                            vx: Math.cos(angle) * speed,
                            vy: Math.sin(angle) * speed,
                            alpha: 1,
                            decay: 0.014 + Math.random() * 0.014,
                            radius: 1.4 + Math.random() * 1.6,
                            color
                        });
                    }
                }

                function frame(ts) {
                    ctx.globalCompositeOperation = 'destination-out';
                    ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
                    ctx.fillRect(0, 0, width, height);
                    ctx.globalCompositeOperation = 'lighter';

                    if (ts - lastLaunch > 780 + Math.random() * 550) {
                        launchRocket();
                        lastLaunch = ts;
                    }

                    for (let i = rockets.length - 1; i >= 0; i--) {
                        const r = rockets[i];
                        r.x += r.vx;
                        r.y += r.vy;
                        r.vy += 0.045;

                        ctx.beginPath();
                        ctx.arc(r.x, r.y, 2.1, 0, Math.PI * 2);
                        ctx.fillStyle = r.color;
                        ctx.fill();

                        if (r.y <= r.targetY || r.vy >= -0.6) {
                            explode(r.x, r.y, r.color);
                            rockets.splice(i, 1);
                        }
                    }

                    for (let i = sparks.length - 1; i >= 0; i--) {
                        const s = sparks[i];
                        s.x += s.vx;
                        s.y += s.vy;
                        s.vx *= 0.985;
                        s.vy = s.vy * 0.985 + 0.038;
                        s.alpha -= s.decay;

                        if (s.alpha <= 0) {
                            sparks.splice(i, 1);
                            continue;
                        }

                        ctx.globalAlpha = Math.max(0, s.alpha);
                        ctx.beginPath();
                        ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
                        ctx.fillStyle = s.color;
                        ctx.fill();
                    }
                    ctx.globalAlpha = 1;
                    window.requestAnimationFrame(frame);
                }

                launchRocket();
                window.requestAnimationFrame(frame);
            } catch (err) {
                console.error('Error iniciando fuegos artificiales:', err);
            }
        }

        function dismissIntroSplash() {
            const splash = document.getElementById('intro-splash');
            if (!splash) return;
            splash.style.opacity = '0';
            splash.style.transform = 'scale(1.03)';
            setTimeout(() => splash.classList.add('hidden'), 450);
        }

        function initIntroSplash() {
            setTimeout(dismissIntroSplash, 2700);
        }

        function showToast(msg, type = 'info') {
            const container = document.getElementById('toast-container');
            if (!container) return;
            while (container.children.length >= 4) {
                container.removeChild(container.firstElementChild);
            }
            const map = {
                success: 'bg-emerald-950/95 border-emerald-400/50 text-emerald-200',
                error: 'bg-rose-950/95 border-rose-400/50 text-rose-200',
                warning: 'bg-amber-950/95 border-amber-400/50 text-amber-200',
                info: 'bg-slate-900/95 border-sky-400/50 text-sky-200'
            };
            const el = document.createElement('div');
            el.className = `px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold shadow-lg transition-all duration-300 pointer-events-auto leading-tight ${map[type] || map.info}`;
            el.textContent = msg;
            container.appendChild(el);
            setTimeout(() => {
                el.style.opacity = '0';
                setTimeout(() => el.remove(), 200);
            }, 1800);
        }

        function setupHolo3DTiltDelegation() {
            document.addEventListener('mousemove', (event) => {
                const target = event.target && typeof event.target.closest === 'function'
                    ? event.target.closest('[data-holo-3d="true"]')
                    : null;
                if (lastTiltedEl && lastTiltedEl !== target) {
                    lastTiltedEl.style.transform = 'perspective(750px) rotateX(0deg) rotateY(0deg) scale(1)';
                    lastTiltedEl = null;
                }
                if (!target) return;
                const rect = target.getBoundingClientRect();
                if (!rect.width || !rect.height) return;
                const x = (event.clientX - rect.left) / rect.width - 0.5;
                const y = (event.clientY - rect.top) / rect.height - 0.5;
                const rotateY = (x * 24).toFixed(2);
                const rotateX = (-y * 24).toFixed(2);
                target.style.transform = `perspective(750px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.03)`;
                lastTiltedEl = target;
            });

            document.addEventListener('mouseleave', () => {
                if (lastTiltedEl) {
                    lastTiltedEl.style.transform = 'perspective(750px) rotateX(0deg) rotateY(0deg) scale(1)';
                    lastTiltedEl = null;
                }
            });
        }

        function renderCardFaceHTML(card, opts = {}) {
            const isJuicioFinal = card.artType === 'juicio_final_mask';
            const isCrimsonSpider = card.artType === 'crimson_black_spider';
            const isHolo3D = isJuicioFinal || isCrimsonSpider;
            const isHolo = isHolo3D || card.rarity === 'top10' || card.rarity === 'legendary' || card.rarity === 'epic' || card.rarity === 'unique';
            const frameClass = getRarityFrameClass(card.rarity, card.artType);
            const qtyBadge = opts.qtyBadge
                ? `<span class="text-[10px] font-black px-2 py-0.5 rounded-full bg-slate-950/90 text-emerald-300 border border-emerald-400/40">x${Number(opts.qtyBadge)}</span>`
                : '';
            const top10Tag = (card.rarity === 'top10' && opts.showTop10Tag !== false)
                ? `<span class="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-amber-400 text-slate-950">TOP 10</span>`
                : isJuicioFinal
                    ? `<span class="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-emerald-400 text-slate-950">HOLO 3D</span>`
                    : isCrimsonSpider
                        ? `<span class="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-red-500 text-white">HOLO 3D</span>`
                        : '';
            const holoAttr = isHolo3D ? 'data-holo-3d="true"' : '';
            const shimmerClass = isJuicioFinal
                ? 'juicio-final-holo opacity-85'
                : isCrimsonSpider
                    ? 'crimson-spider-holo opacity-85'
                    : (card.rarity === 'unique' ? 'unique-red-holo opacity-75' : 'holo-shimmer opacity-75');
            const badgeTone = isJuicioFinal
                ? 'text-emerald-300 border-emerald-400/40'
                : isCrimsonSpider
                    ? 'text-red-300 border-red-500/45'
                    : 'text-amber-200 border-white/10';
            const artBoxBorder = isJuicioFinal
                ? 'border-emerald-400/35 holo-3d-depth'
                : isCrimsonSpider
                    ? 'border-red-500/40 holo-3d-depth'
                    : 'border-white/10';
            const titleTone = isJuicioFinal
                ? 'text-emerald-200'
                : isCrimsonSpider
                    ? 'text-red-200'
                    : 'text-white';

            return `
                <div ${holoAttr} class="relative w-full h-full rounded-2xl p-3 flex flex-col justify-between overflow-hidden select-none ${frameClass}">
                    ${isHolo ? `<div class="pointer-events-none absolute inset-0 ${shimmerClass}"></div><div class="pointer-events-none absolute inset-y-0 w-1/2 holo-foil-bar"></div>` : ''}
                    <div class="relative z-10 flex items-center justify-between gap-1 ${isHolo3D ? 'holo-3d-depth' : ''}">
                        <span class="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded bg-slate-950/85 ${badgeTone} border">
                            ${escapeHTML(getRarityLabel(card.rarity))}
                        </span>
                        <div class="flex items-center gap-1">${top10Tag}${qtyBadge}</div>
                    </div>

                    <div class="relative z-10 my-2 h-28 rounded-xl bg-slate-950/65 border ${artBoxBorder} p-1.5 flex items-center justify-center">
                        ${artwork.renderCardIllustrationSVG(card)}
                    </div>

                    <div class="relative z-10 space-y-1 ${isHolo3D ? 'holo-3d-depth' : ''}">
                        <p class="text-xs sm:text-sm font-black ${titleTone} leading-tight truncate">${escapeHTML(card.name)}</p>
                        <div class="flex items-center justify-between text-[10px] font-bold text-slate-300">
                            <span>${escapeHTML(card.element)}</span>
                            <span class="text-emerald-300 font-black">${economy.formatMoney(card.price)}</span>
                        </div>
                        <p class="text-[9px] font-semibold text-slate-400 truncate">${escapeHTML(getExpansionLabel(card.expansion))}</p>
                    </div>
                </div>
            `;
        }

        function computeOwnedTop10Count(profile) {
            return catalog.TOP10_CARDS.filter(c => Number(profile.collection[c.id] || 0) > 0).length;
        }

        function computeUniqueCardsCount(profile) {
            return catalog.CARDS_CATALOG.filter(c => Number(profile.collection[c.id] || 0) > 0).length;
        }

        function updateDailyBadge(store) {
            const status = storage.checkDailyClaimStatus(store);
            const profile = storage.getActiveProfile(store);
            const streakBadge = document.getElementById('daily-streak-badge');
            const sub = document.getElementById('daily-reward-sub');
            const dot = document.getElementById('daily-reward-dot');
            if (!streakBadge || !sub || !dot) return;

            const nowMs = Date.now();
            const hasPassDailyPending = (catalog.PASS_DEFINITIONS || []).some(def => {
                const entry = profile.passes && profile.passes[def.id];
                return economy.isPassActive(entry, nowMs) && entry.lastDailyCoinsClaimDate !== status.today;
            });

            streakBadge.textContent = `Racha: ${status.streak}/7`;
            if (status.reason === 'clock_rollback') {
                sub.textContent = 'Reloj atrasado • Restaurá fecha real';
                dot.className = 'w-2.5 h-2.5 rounded-full bg-rose-400';
            } else if (status.claimedToday && !hasPassDailyPending) {
                sub.textContent = 'Reclamado hoy • Volvé mañana';
                dot.className = 'w-2.5 h-2.5 rounded-full bg-emerald-400';
            } else if (status.claimedToday && hasPassDailyPending) {
                sub.textContent = '¡Tenés monedas de Pase disponibles hoy!';
                dot.className = 'w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse';
            } else {
                sub.textContent = '¡Disponible hoy! Día 7 = Carta Holo';
                dot.className = 'w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse';
            }
        }

        function updateAccountUI(store) {
            const badge = document.getElementById('account-session-badge');
            const status = document.getElementById('account-status-text');
            if (!badge || !status) return;
            const account = storage.getActiveAccount(store);
            const profile = storage.getActiveProfile(store);
            if (account && account.email) {
                badge.textContent = `Sesión iniciada: ${account.name || profile.playerName}`;
                badge.className = 'text-[11px] font-black px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-500/30';
                status.textContent = `Cuenta vinculada a ${account.email}`;
            } else {
                badge.textContent = 'Sesión local / invitada';
                badge.className = 'text-[11px] font-bold px-2 py-0.5 rounded-md bg-slate-800 text-slate-300';
                status.textContent = 'Creá o iniciá sesión para vincular tu perfil.';
            }
        }

        function updateHUD(store) {
            const profile = storage.getActiveProfile(store);
            const bal = economy.formatMoney(profile.balance);
            const net = economy.formatMoney(
                economy.computeNetWorth(profile.balance, profile.collection)
            );
            document.getElementById('hud-balance').textContent = bal;
            document.getElementById('hud-balance-mobile').textContent = bal;
            document.getElementById('hud-networth').textContent = net;
            const mobileNet = document.getElementById('hud-networth-mobile');
            if (mobileNet) mobileNet.textContent = net;

            const pityLabel = document.getElementById('hud-pity-counter');
            if (pityLabel) pityLabel.textContent = 'Top 10: 1/700';

            const unique = computeUniqueCardsCount(profile);
            const top10 = computeOwnedTop10Count(profile);
            const pendingPacks = (profile.currentPack ? 1 : 0) + profile.packQueue.length;
            const navRevealCount = document.getElementById('nav-reveal-count');
            if (navRevealCount) navRevealCount.textContent = String(pendingPacks);
            document.getElementById('nav-album-count').textContent = `${unique}/${catalog.CARDS_CATALOG.length}`;
            document.getElementById('nav-top10-count').textContent = `${top10}/10`;
            document.getElementById('album-summary-text').textContent = `${unique} de ${catalog.CARDS_CATALOG.length}`;
            document.getElementById('album-value-text').textContent = economy.formatMoney(
                economy.computeCollectionValue(profile.collection)
            );
            document.getElementById('top10-progress-label').textContent = `${top10} / 10`;

            document.getElementById('stats-packs-opened').textContent = String(profile.packsOpened);
            document.getElementById('stats-queue-count').textContent = String(pendingPacks);
            const shopRevealAllBtn = document.getElementById('btn-shop-reveal-all-packs');
            if (shopRevealAllBtn) {
                shopRevealAllBtn.disabled = pendingPacks === 0;
                shopRevealAllBtn.textContent = pendingPacks > 0
                    ? `Revelar todos los sobres (${pendingPacks})`
                    : 'Revelar todos los sobres';
            }

            const dupBtn = document.getElementById('btn-sell-all-duplicates');
            if (dupBtn) {
                const dupSummary = economy.computeDuplicatesSaleSummary(profile.collection);
                dupBtn.disabled = dupSummary.totalDuplicates === 0;
                dupBtn.textContent = dupSummary.totalDuplicates > 0
                    ? `Vender repetidos (${dupSummary.totalDuplicates} • +${economy.formatMoney(dupSummary.totalEarned)})`
                    : 'Vender repetidos ($0.00)';
            }

            const battleWins = document.getElementById('battle-stats-wins');
            if (battleWins) {
                battleWins.textContent = `${Number(profile.battlesWon || 0)} / ${Number(profile.battlesPlayed || 0)}`;
            }

            document.getElementById('pending-sync-count').textContent = String(store.pendingSyncQueue.length);

            updateDailyBadge(store);
            updateAccountUI(store);
        }

        function renderDailyRewardModal(store) {
            const status = storage.checkDailyClaimStatus(store);
            const grid = document.getElementById('daily-days-grid');
            const btn = document.getElementById('btn-claim-daily');
            const modalStatus = document.getElementById('daily-modal-status');

            grid.innerHTML = catalog.DAILY_REWARDS.map((amt, idx) => {
                const day = idx + 1;
                const done = day <= status.streak && (status.claimedToday || day < status.nextDay);
                const active = status.canClaim && day === status.nextDay;
                return `
                    <div class="rounded-xl p-2 text-center border ${active ? 'bg-amber-400/20 border-amber-400 text-amber-200' : done ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300' : 'bg-slate-950 border-slate-800 text-slate-400'}">
                        <span class="block text-[10px] font-extrabold">Día ${day}</span>
                        <span class="block text-xs sm:text-sm font-black mt-0.5">$${amt}</span>
                        ${day === 7 ? '<span class="block text-[9px] font-black text-amber-300 mt-0.5">+HOLO</span>' : ''}
                    </div>
                `;
            }).join('');

            btn.disabled = !status.canClaim;
            if (status.reason === 'clock_rollback') {
                btn.textContent = 'Reloj inválido';
                modalStatus.textContent = 'Se detectó un retroceso en el reloj del dispositivo. Restaurá la fecha real para reclamar.';
            } else if (status.claimedToday) {
                btn.textContent = 'Ya reclamado hoy';
                modalStatus.textContent = 'Ya reclamaste tu recompensa diaria normal.';
            } else {
                btn.textContent = `Reclamar Día ${status.nextDay}`;
                modalStatus.textContent = `Premio de hoy: $${catalog.DAILY_REWARDS[status.nextDay - 1]}${status.nextDay === 7 ? ' + Carta Holo' : ''}`;
            }

            const passListHost = document.getElementById('daily-pass-rewards-list');
            if (passListHost) {
                const profile = storage.getActiveProfile(store);
                const nowMs = Date.now();
                const streakDay = status.claimedToday
                    ? Math.max(1, Number(profile.dailyStreak || 1))
                    : status.nextDay;
                const descByPass = {
                    caballero: 'Doble de monedas que la normal',
                    dragon: '+5% más que Pase Caballero',
                    mitico: '+10% más que Pase Dragón',
                    legendario: streakDay === 7
                        ? 'Premio especial Racha 7/7'
                        : '+30% más que todas las diarias'
                };
                const borderByPass = {
                    caballero: 'border-sky-400/35 bg-sky-950/35',
                    dragon: 'border-emerald-400/35 bg-emerald-950/35',
                    mitico: 'border-purple-400/35 bg-purple-950/35',
                    legendario: 'border-amber-400/50 bg-amber-950/35'
                };

                passListHost.innerHTML = (catalog.PASS_DEFINITIONS || []).map(def => {
                    const entry = profile.passes && profile.passes[def.id];
                    const active = economy.isPassActive(entry, nowMs);
                    const amount = economy.computePassDailyCoinReward(def.id, streakDay);
                    const claimed = active && entry.lastDailyCoinsClaimDate === status.today;
                    const canClaimPass = active && !claimed && status.reason !== 'clock_rollback';

                    let btnLabel = `Requiere ${def.name}`;
                    if (active) {
                        btnLabel = claimed ? 'Reclamado hoy ✓' : `Reclamar +${economy.formatMoney(amount)}`;
                    }

                    return `
                        <div class="rounded-xl border p-3 flex flex-col justify-between gap-2.5 ${active ? (borderByPass[def.id] || 'border-slate-700 bg-slate-950') : 'border-slate-800 bg-slate-950/70 opacity-75'}">
                            <div class="flex items-start justify-between gap-2">
                                <div class="min-w-0">
                                    <p class="text-xs font-black text-white truncate">${escapeHTML(def.name)}</p>
                                    <p class="text-[11px] text-slate-400">${escapeHTML(descByPass[def.id] || '')}</p>
                                </div>
                                <span class="text-xs font-black text-emerald-300 shrink-0">
                                    ${economy.formatMoney(amount)}
                                </span>
                            </div>
                            <button type="button" data-action="claim-pass-daily-coins" data-pass-id="${escapeHTML(def.id)}" ${canClaimPass ? '' : 'disabled'} class="w-full py-1.5 rounded-lg text-[11px] font-black transition ${canClaimPass ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950' : 'bg-slate-800 text-slate-400 cursor-not-allowed'}">
                                ${escapeHTML(btnLabel)}
                            </button>
                        </div>
                    `;
                }).join('');
            }

            document.getElementById('daily-reward-modal').classList.remove('hidden');
        }

        function closeDailyRewardModal() {
            document.getElementById('daily-reward-modal').classList.add('hidden');
        }

        function renderDragonShowcase() {
            const host = document.getElementById('dragon-showcase-grid');
            if (!host) return;
            const dragons = catalog.CARDS_CATALOG.filter(card => card.expansion === 'dragon_kingdom');
            host.innerHTML = dragons.map(card => `
                <div class="h-[245px] sm:h-[270px] min-w-0">
                    ${renderCardFaceHTML(card)}
                </div>
            `).join('');
        }

        function renderBatchSummary(batchSummary) {
            const summaryHost = document.getElementById('batch-reveal-summary');
            if (!summaryHost) return;
            if (!batchSummary || !Array.isArray(batchSummary.cards) || batchSummary.cards.length === 0) {
                summaryHost.innerHTML = '';
                summaryHost.classList.add('hidden');
                return;
            }

            const countsById = new Map();
            for (const card of batchSummary.cards) {
                countsById.set(card.id, (countsById.get(card.id) || 0) + 1);
            }
            const uniquePulled = [...countsById.entries()]
                .map(([id, qty]) => ({ card: catalog.CARDS_BY_ID[id], qty }))
                .filter(entry => entry.card)
                .sort((a, b) => b.card.price - a.card.price);

            summaryHost.classList.remove('hidden');
            summaryHost.innerHTML = `
                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                        <span class="text-[11px] font-black uppercase tracking-wider text-emerald-300">✦ Resumen de apertura masiva</span>
                        <h5 class="text-base font-black text-white">
                            ${batchSummary.packsRevealed} sobre(s) revelado(s) • ${batchSummary.cards.length} cartas guardadas en tu álbum
                        </h5>
                    </div>
                    <button type="button" data-tab="album" class="px-3.5 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-black text-xs transition self-start sm:self-auto">
                        Ver en Álbum
                    </button>
                </div>
                <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                    ${uniquePulled.map(({ card, qty }) => `
                        <div class="h-72">${renderCardFaceHTML(card, { qtyBadge: qty })}</div>
                    `).join('')}
                </div>
            `;
        }

        function renderPackStage(store, batchSummary = null) {
            const profile = storage.getActiveProfile(store);
            const currentPack = profile.currentPack;
            const pendingTotal = (currentPack ? 1 : 0) + profile.packQueue.length;
            const badge = document.getElementById('stage-pack-badge');
            const title = document.getElementById('stage-pack-title');
            const sub = document.getElementById('stage-pack-subtitle');
            const grid = document.getElementById('active-pack-cards');
            const btnNext = document.getElementById('btn-reveal-next');
            const btnAll = document.getElementById('btn-reveal-all-current');
            const btnCollect = document.getElementById('btn-collect-pack');
            const btnAllPacks = document.getElementById('btn-reveal-all-packs');

            if (btnAllPacks) {
                btnAllPacks.disabled = pendingTotal === 0;
                btnAllPacks.textContent = pendingTotal > 0
                    ? `Revelar todos los sobres (${pendingTotal})`
                    : 'Revelar todos los sobres';
            }

            if (!currentPack) {
                badge.textContent = batchSummary ? 'Apertura completada' : 'Mesa de Apertura';
                title.textContent = batchSummary
                    ? `Se revelaron ${batchSummary.packsRevealed} sobre(s)`
                    : 'Sin sobre activo en mesa';
                sub.textContent = batchSummary
                    ? 'Todas las cartas obtenidas ya se sumaron a tu álbum.'
                    : 'Comprá un sobre en la pestaña Sobres para revelarlo carta por carta o en lote.';
                btnNext.disabled = true;
                btnAll.disabled = true;
                btnCollect.disabled = true;
                if (batchSummary) {
                    grid.innerHTML = '';
                    renderBatchSummary(batchSummary);
                } else {
                    renderBatchSummary(null);
                    grid.innerHTML = `
                        <div class="col-span-full py-12 text-center bg-slate-950/60 border border-dashed border-slate-800 rounded-2xl space-y-3">
                            <p class="text-sm font-bold text-slate-300">No tenés sobres pendientes en la mesa</p>
                            <p class="text-xs text-slate-500">Elegí Navidad, Pocket Beasts, Dragon Kingdom o Aura Fighters en la pestaña Sobres.</p>
                            <button type="button" data-tab="sobres" class="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs transition">
                                Ir a comprar sobres
                            </button>
                        </div>
                    `;
                }
                return;
            }

            renderBatchSummary(null);
            const expName = getExpansionLabel(currentPack.expansion);
            const revCount = currentPack.cards.filter(c => c.revealed).length;
            const allRev = revCount === currentPack.cards.length;

            badge.textContent = (currentPack.hitTop10 || currentPack.hitLeg)
                ? `¡SOBRE #${currentPack.packNumber} • ¡SUERTE CON LAS RAREZAS!`
                : `Sobre #${currentPack.packNumber} • ${expName}`;
            title.textContent = `Revelando cartas (${revCount}/${currentPack.cards.length})`;
            sub.textContent = `Tocá cada carta para darla vuelta. En cola: ${profile.packQueue.length}.`;

            btnNext.disabled = allRev;
            btnAll.disabled = allRev;
            btnCollect.disabled = !allRev;

            grid.innerHTML = currentPack.cards.map((item, i) => `
                <div class="perspective-1200 h-72 cursor-pointer" data-action="reveal-card" data-index="${i}">
                    <div class="card-3d relative w-full h-full ${item.revealed ? 'is-flipped' : ''}">
                        <div class="card-face absolute inset-0 rounded-2xl border bg-gradient-to-br from-slate-900 to-slate-950 border-slate-700 p-4 flex flex-col items-center justify-between text-center">
                            <span class="text-[10px] font-black uppercase tracking-widest text-amber-300">CARTA ${i + 1} / 5</span>
                            <div>
                                <p class="text-xs font-black text-white">${escapeHTML(expName)}</p>
                                <p class="text-[11px] text-slate-400 mt-1">Tocá para revelar</p>
                            </div>
                            <span class="text-[10px] font-bold text-slate-500">🎄 SANTI 22 PRODUCTION</span>
                        </div>
                        <div class="card-face card-front absolute inset-0">
                            ${renderCardFaceHTML(item.card)}
                        </div>
                    </div>
                </div>
            `).join('');
        }

        function updateFilterButtonGroup(selector, attrName, activeValue) {
            document.querySelectorAll(selector).forEach(btn => {
                if (!btn.getAttribute('data-base-class')) {
                    const inactiveClass = btn.className
                        .replace('bg-amber-400', 'bg-slate-950 border border-slate-800 hover:bg-slate-800')
                        .replace('text-slate-950', 'text-slate-300')
                        .replace('font-black', 'font-bold');
                    btn.setAttribute('data-base-class', inactiveClass);
                }
                const active = btn.getAttribute(attrName) === activeValue;
                const baseMarker = selector.startsWith('.') ? selector.slice(1) : '';
                btn.className = active
                    ? `${baseMarker} px-3 py-1 rounded-xl text-xs font-black bg-amber-400 text-slate-950`
                    : btn.getAttribute('data-base-class');
            });
        }

        function renderAlbum(store) {
            const profile = storage.getActiveProfile(store);
            const grid = document.getElementById('album-grid');
            const unique = computeUniqueCardsCount(profile);
            document.getElementById('album-summary-text').textContent = `${unique} de ${catalog.CARDS_CATALOG.length} cartas descubiertas`;

            const filters = store.albumFilters || storage.createDefaultAlbumFilters();
            updateFilterButtonGroup('.album-status-btn', 'data-album-status', filters.status);
            updateFilterButtonGroup('.album-expansion-btn', 'data-album-expansion', filters.expansion);
            updateFilterButtonGroup('.album-rarity-btn', 'data-album-rarity', filters.rarity);

            const searchEl = document.getElementById('album-search-input');
            if (searchEl && document.activeElement !== searchEl) {
                searchEl.value = filters.search || '';
            }
            const sortEl = document.getElementById('album-sort-select');
            if (sortEl) {
                sortEl.value = filters.sort || 'catalog';
            }

            const query = String(filters.search || '').trim().toLowerCase();
            const list = catalog.CARDS_CATALOG.filter(c => {
                const qty = Number(profile.collection[c.id] || 0);
                if (filters.status === 'owned' && qty <= 0) return false;
                if (filters.status === 'duplicates' && qty <= 1) return false;
                if (filters.status === 'missing' && qty > 0) return false;
                if (filters.expansion !== 'all' && c.expansion !== filters.expansion) return false;
                if (filters.rarity !== 'all' && c.rarity !== filters.rarity) return false;
                if (query) {
                    const haystack = `${c.name} ${c.element} ${c.id} ${getRarityLabel(c.rarity)} ${getExpansionLabel(c.expansion)}`.toLowerCase();
                    if (!haystack.includes(query)) return false;
                }
                return true;
            });

            const sorted = [...list];
            if (filters.sort === 'price_desc') {
                sorted.sort((a, b) => b.price - a.price);
            } else if (filters.sort === 'price_asc') {
                sorted.sort((a, b) => a.price - b.price);
            } else if (filters.sort === 'qty_desc') {
                sorted.sort((a, b) => {
                    const qa = Number(profile.collection[a.id] || 0);
                    const qb = Number(profile.collection[b.id] || 0);
                    return (qb - qa) || (b.price - a.price);
                });
            }

            const filteredCountEl = document.getElementById('album-filtered-count');
            if (filteredCountEl) {
                filteredCountEl.textContent = `Mostrando ${sorted.length} de ${catalog.CARDS_CATALOG.length}`;
            }

            if (sorted.length === 0) {
                grid.innerHTML = `
                    <div class="col-span-full py-12 text-center bg-slate-950/60 border border-dashed border-slate-800 rounded-2xl space-y-3">
                        <p class="text-sm font-bold text-slate-300">No hay cartas que coincidan con esos filtros</p>
                        <button type="button" data-action="reset-album-filters" class="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs transition">
                            Limpiar filtros
                        </button>
                    </div>
                `;
                return;
            }

            grid.innerHTML = sorted.map(card => {
                const qty = Number(profile.collection[card.id] || 0);
                if (qty > 0) {
                    const unitSale = economy.formatMoney(economy.getCardSellPrice(card));
                    return `
                        <div class="flex flex-col gap-2">
                            <div class="h-72">${renderCardFaceHTML(card, { qtyBadge: qty })}</div>
                            <div class="flex items-center gap-1.5">
                                <button type="button" data-action="sell-card" data-card-id="${escapeHTML(card.id)}" data-sell-dupes="false" class="flex-1 px-2.5 py-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-black text-[11px] transition">
                                    Vender 1 (${unitSale})
                                </button>
                                ${qty > 1 ? `<button type="button" data-action="sell-card" data-card-id="${escapeHTML(card.id)}" data-sell-dupes="true" class="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-400/30 font-extrabold text-[11px] transition">Vender rep (${qty - 1})</button>` : ''}
                            </div>
                        </div>
                    `;
                }
                return `
                    <div class="h-72 rounded-2xl border border-dashed border-slate-800 bg-slate-950/60 p-4 flex flex-col justify-between opacity-75">
                        <div class="flex items-center justify-between">
                            <span class="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-slate-900 text-slate-500 border border-slate-800">${escapeHTML(getRarityLabel(card.rarity))}</span>
                            <span class="text-[10px] font-bold text-slate-600">${escapeHTML(card.id.toUpperCase())}</span>
                        </div>
                        <div class="text-center space-y-1">
                            <p class="text-sm font-extrabold text-slate-400">${escapeHTML(card.name)}</p>
                            <p class="text-[11px] text-slate-500">${escapeHTML(getExpansionLabel(card.expansion))}</p>
                            <span class="inline-block mt-2 text-[10px] font-bold px-2.5 py-1 rounded-full bg-slate-900 text-slate-500">No descubierta</span>
                        </div>
                        <div class="text-center text-[10px] text-slate-600 font-semibold">Valor: ${economy.formatMoney(card.price)}</div>
                    </div>
                `;
            }).join('');
        }

        function renderPasses(store, nowMs = Date.now()) {
            const profile = storage.getActiveProfile(store);
            const grid = document.getElementById('passes-grid');
            const summary = document.getElementById('passes-active-summary');
            if (!grid) return;

            const best = economy.getBestActivePassBonus(profile, nowMs);
            if (summary) {
                summary.textContent = best.passDef
                    ? `+${Math.round(best.rate * 100)}% monedas al abrir sobres (${best.passDef.name})`
                    : 'Sin pase activo';
            }

            const todayKey = storage.getDayKey(nowMs);
            const themeStyles = {
                sky: 'border-sky-400/40 from-sky-950/60 to-slate-900',
                emerald: 'border-emerald-400/40 from-emerald-950/60 to-slate-900',
                purple: 'border-purple-400/40 from-purple-950/60 to-slate-900',
                amber: 'border-amber-400/50 from-amber-950/60 to-slate-900'
            };
            const badgeStyles = {
                sky: 'bg-sky-400/15 text-sky-300 border-sky-400/30',
                emerald: 'bg-emerald-400/15 text-emerald-300 border-emerald-400/30',
                purple: 'bg-purple-400/15 text-purple-300 border-purple-400/30',
                amber: 'bg-amber-400/20 text-amber-300 border-amber-400/40'
            };

            grid.innerHTML = (catalog.PASS_DEFINITIONS || []).map(def => {
                const entry = profile.passes && profile.passes[def.id];
                const active = economy.isPassActive(entry, nowMs);
                const canAfford = Number(profile.balance || 0) >= def.price;
                let statusText = `Duración: ${def.durationLabel}`;
                if (active) {
                    if (entry.expiresAt === null) {
                        statusText = 'Activo hasta reinicio de pases';
                    } else {
                        const daysLeft = Math.max(1, Math.ceil((entry.expiresAt - nowMs) / 86400000));
                        statusText = `Activo • Quedan ${daysLeft} día(s)`;
                    }
                }
                const claimedToday = active && entry.lastClaimDate === todayKey;

                return `
                    <div class="rounded-2xl border bg-gradient-to-br ${themeStyles[def.theme] || themeStyles.sky} p-5 flex flex-col justify-between gap-4 shadow-xl">
                        <div class="space-y-3">
                            <div class="flex items-center justify-between gap-2">
                                <span class="text-[11px] font-black uppercase px-2.5 py-0.5 rounded-full border ${badgeStyles[def.theme] || badgeStyles.sky}">
                                    ${escapeHTML(def.badge)}
                                </span>
                                <span class="text-xs font-black ${active ? 'text-emerald-300' : 'text-slate-400'}">
                                    ${active ? '✓ ACTIVO' : economy.formatMoney(def.price)}
                                </span>
                            </div>
                            <div>
                                <h4 class="text-xl font-black text-white">${escapeHTML(def.name)}</h4>
                                <p class="text-xs font-semibold text-slate-300 mt-1">${escapeHTML(statusText)}</p>
                            </div>
                            <ul class="space-y-1.5 text-xs text-slate-200 bg-slate-950/60 border border-slate-800/80 rounded-xl p-3">
                                <li>💰 <strong>${escapeHTML(def.coinBonusLabel)}</strong></li>
                                <li>🃏 <strong>${escapeHTML(def.cardRangeLabel)}</strong></li>
                                <li>⏳ <strong>Duración:</strong> ${escapeHTML(def.durationLabel)}</li>
                            </ul>
                        </div>

                        ${active ? `
                            <button type="button" data-action="claim-pass-card" data-pass-id="${escapeHTML(def.id)}" ${claimedToday ? 'disabled' : ''} class="w-full py-2.5 rounded-xl font-black text-xs transition ${claimedToday ? 'bg-slate-800 text-slate-400 cursor-not-allowed' : 'bg-emerald-400 hover:bg-emerald-300 text-slate-950'}">
                                ${claimedToday ? 'Carta diaria reclamada ✓' : '🎁 Reclamar carta diaria'}
                            </button>
                        ` : `
                            <button type="button" data-action="buy-pass" data-pass-id="${escapeHTML(def.id)}" ${canAfford ? '' : 'disabled'} class="w-full py-2.5 rounded-xl font-black text-xs transition ${canAfford ? 'bg-amber-400 hover:bg-amber-300 text-slate-950' : 'bg-slate-800 text-slate-500 cursor-not-allowed'}">
                                Activar (${economy.formatMoney(def.price)})
                            </button>
                        `}
                    </div>
                `;
            }).join('');
        }

        function renderTop10(store) {
            const profile = storage.getActiveProfile(store);
            const grid = document.getElementById('top10-grid');
            document.getElementById('top10-progress-label').textContent = `${computeOwnedTop10Count(profile)} / 10`;
            grid.innerHTML = catalog.TOP10_CARDS.map((card, i) => {
                const qty = Number(profile.collection[card.id] || 0);
                return `
                    <div class="flex flex-col gap-2">
                        <div class="flex items-center justify-between px-1">
                            <span class="text-xs font-black text-amber-300">#${i + 1} TOP 10</span>
                            <span class="text-[11px] font-bold ${qty > 0 ? 'text-emerald-300' : 'text-slate-500'}">${qty > 0 ? `x${qty}` : 'Pendiente'}</span>
                        </div>
                        <div class="h-72 ${qty === 0 ? 'opacity-65' : ''}">${renderCardFaceHTML(card, { qtyBadge: qty > 0 ? qty : null, showTop10Tag: false })}</div>
                    </div>
                `;
            }).join('');
        }

        function updateRankingModeButtons(mode) {
            const onlineBtn = document.getElementById('mode-online-btn');
            const offlineBtn = document.getElementById('mode-offline-btn');
            if (!onlineBtn || !offlineBtn) return;
            onlineBtn.className = mode === 'online'
                ? 'px-4 py-2 rounded-xl text-xs font-black bg-sky-400 text-slate-950 transition'
                : 'px-4 py-2 rounded-xl text-xs font-bold bg-slate-950 text-slate-300 border border-slate-800 hover:bg-slate-800 transition';
            offlineBtn.className = mode === 'offline'
                ? 'px-4 py-2 rounded-xl text-xs font-black bg-amber-400 text-slate-950 transition'
                : 'px-4 py-2 rounded-xl text-xs font-bold bg-slate-950 text-slate-300 border border-slate-800 hover:bg-slate-800 transition';
        }

        function renderRankingTable(store) {
            const profile = storage.getActiveProfile(store);
            const tbody = document.getElementById('ranking-table-body');
            const sortBy = document.getElementById('ranking-sort-select').value;
            const input = document.getElementById('player-name-input');
            if (input && document.activeElement !== input) input.value = profile.playerName || '';

            updateRankingModeButtons(store.rankingMode);
            const isOnline = store.rankingMode === 'online';
            const list = isOnline ? (store.onlineRanking || []) : (store.offlineRanking || []);

            const sorted = [...list].sort((a, b) => {
                if (sortBy === 'top10') return (Number(b.top10Count || 0) - Number(a.top10Count || 0)) || (Number(b.netWorth || 0) - Number(a.netWorth || 0));
                if (sortBy === 'packs') return (Number(b.packsOpened || 0) - Number(a.packsOpened || 0)) || (Number(b.netWorth || 0) - Number(a.netWorth || 0));
                return Number(b.netWorth || 0) - Number(a.netWorth || 0);
            });

            if (sorted.length === 0) {
                tbody.innerHTML = `
                    <tr>
                        <td colspan="6" class="py-12 px-4 text-center">
                            <p class="text-sm font-bold text-slate-300">
                                ${isOnline ? 'El ranking online está vacío de momento.' : 'No hay snapshots locales guardados.'}
                            </p>
                            <p class="text-xs text-slate-500 mt-1">
                                Pulsá "Publicar récord" para registrar tu puntaje.
                            </p>
                        </td>
                    </tr>
                `;
                return;
            }

            tbody.innerHTML = sorted.map((row, i) => `
                <tr class="hover:bg-slate-800/40 transition">
                    <td class="py-3.5 px-4 font-black text-amber-300">#${i + 1}</td>
                    <td class="py-3.5 px-4 font-extrabold text-white">${escapeHTML(row.playerName)}</td>
                    <td class="py-3.5 px-4 font-black text-emerald-300">${economy.formatMoney(row.netWorth)}</td>
                    <td class="py-3.5 px-4 font-bold text-amber-300">${Number(row.top10Count)} / 10</td>
                    <td class="py-3.5 px-4 font-semibold text-slate-300">${Number(row.packsOpened)}</td>
                    <td class="py-3.5 px-4">
                        <span class="text-[11px] font-black px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                            ${escapeHTML(row.statusLabel || (isOnline ? 'Online' : 'Local'))}
                        </span>
                    </td>
                </tr>
            `).join('');
        }

        function populateTradeSelects(store) {
            const profile = storage.getActiveProfile(store);
            const offerSel = document.getElementById('trade-offer-card');
            const wantSel = document.getElementById('trade-want-card');
            document.getElementById('trade-active-player').textContent = profile.playerName || 'Santi';

            const owned = catalog.CARDS_CATALOG.filter(c => Number(profile.collection[c.id] || 0) > 0);
            offerSel.innerHTML = owned.length
                ? owned.map(c => `<option value="${escapeHTML(c.id)}">${escapeHTML(c.name)} (x${Number(profile.collection[c.id])})</option>`).join('')
                : `<option value="">Sin cartas en colección</option>`;

            wantSel.innerHTML = catalog.CARDS_CATALOG
                .map(c => `<option value="${escapeHTML(c.id)}">${escapeHTML(c.name)} (${economy.formatMoney(c.price)})</option>`)
                .join('');
        }

        function renderOnlineStatus(onlineStatus) {
            const st = onlineStatus && typeof onlineStatus === 'object'
                ? onlineStatus
                : { state: 'unavailable', label: 'Modo local' };
            let badgeClass = 'text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700';
            if (st.state === 'connected') {
                badgeClass = 'text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30';
            } else if (st.state === 'error') {
                badgeClass = 'text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/30';
            } else if (st.state === 'idle') {
                badgeClass = 'text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/30';
            }
            const rankingBadge = document.getElementById('online-connection-badge');
            if (rankingBadge) {
                rankingBadge.textContent = st.label || 'Modo local';
                rankingBadge.className = badgeClass;
            }
            const tradeBadge = document.getElementById('trade-online-badge');
            if (tradeBadge) {
                tradeBadge.textContent = st.label || 'Modo local';
                tradeBadge.className = badgeClass.replace('rounded-full', 'rounded-xl');
            }
            const pvpBadge = document.getElementById('pvp-online-badge');
            if (pvpBadge) {
                pvpBadge.textContent = st.label || 'Modo local';
                pvpBadge.className = badgeClass;
            }
        }

        function renderTradesSection(store, onlineState = null) {
            populateTradeSelects(store);
            const profile = storage.getActiveProfile(store);
            const ownerKey = storage.getActiveOwnerKey(store);
            const list = document.getElementById('trades-list');
            if (!list) return;

            const ownOpen = (profile.tradeOffers || []).filter(o => o.status === 'open' && o.ownerKey === ownerKey);
            const myUid = onlineState && onlineState.uid ? onlineState.uid : null;
            const globalOpen = onlineState && Array.isArray(onlineState.globalTrades)
                ? onlineState.globalTrades.filter(o => o.status === 'open' && (!myUid || o.sellerUid !== myUid))
                : [];

            const parts = [];

            if (globalOpen.length > 0) {
                parts.push(`
                    <div class="space-y-2.5">
                        <p class="text-[11px] font-extrabold uppercase tracking-wider text-sky-300">Ofertas Globales de Otros Jugadores (${globalOpen.length})</p>
                        ${globalOpen.map(o => {
                            const ownedQty = Number(profile.collection[o.wantCardId] || 0);
                            const canAccept = ownedQty > 0;
                            return `
                                <div class="bg-slate-950/80 border border-sky-500/30 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                    <div>
                                        <p class="text-xs font-black text-sky-300">${escapeHTML(o.senderName)} • En línea</p>
                                        <p class="text-xs sm:text-sm font-extrabold text-white mt-0.5">
                                            Te da: <span class="text-emerald-300">${escapeHTML(o.offerCardName)}</span> ↔ Pide: <span class="text-amber-300">${escapeHTML(o.wantCardName)}</span>
                                        </p>
                                        ${o.note ? `<p class="text-xs text-slate-400 mt-0.5">"${escapeHTML(o.note)}"</p>` : ''}
                                        <p class="text-[11px] mt-1 ${canAccept ? 'text-emerald-300' : 'text-slate-500'}">
                                            ${canAccept ? `Tenés x${ownedQty} de la carta pedida` : 'No tenés la carta que pide'}
                                        </p>
                                    </div>
                                    <button type="button" data-action="accept-trade" data-trade-id="${escapeHTML(o.id)}" ${canAccept ? '' : 'disabled'} class="px-3.5 py-2 rounded-xl ${canAccept ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-black' : 'bg-slate-800 text-slate-500 cursor-not-allowed font-bold'} text-xs transition shrink-0">
                                        Aceptar intercambio
                                    </button>
                                </div>
                            `;
                        }).join('')}
                    </div>
                `);
            }

            if (ownOpen.length > 0) {
                parts.push(`
                    <div class="space-y-2.5">
                        <p class="text-[11px] font-extrabold uppercase tracking-wider text-amber-300">Tus Ofertas Activas (${ownOpen.length})</p>
                        ${ownOpen.map(o => `
                            <div class="bg-slate-950/80 border border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                <div>
                                    <p class="text-xs font-black text-amber-300">${escapeHTML(o.senderName)}</p>
                                    <p class="text-xs sm:text-sm font-extrabold text-white mt-0.5">
                                        Ofrece: <span class="text-emerald-300">${escapeHTML(o.offerCardName)}</span> ↔ Busca: <span class="text-sky-300">${escapeHTML(o.wantCardName)}</span>
                                    </p>
                                    ${o.note ? `<p class="text-xs text-slate-400 mt-0.5">"${escapeHTML(o.note)}"</p>` : ''}
                                </div>
                                <button type="button" data-action="cancel-trade" data-trade-id="${escapeHTML(o.id)}" class="px-3.5 py-2 rounded-xl bg-rose-950/70 hover:bg-rose-900 text-rose-200 border border-rose-500/30 text-xs font-bold transition shrink-0">
                                    Cancelar oferta
                                </button>
                            </div>
                        `).join('')}
                    </div>
                `);
            }

            if (!parts.length) {
                list.innerHTML = `
                    <div class="py-12 text-center bg-slate-950/60 border border-dashed border-slate-800 rounded-2xl">
                        <p class="text-sm font-bold text-slate-300">No hay ofertas de intercambio activas en este momento</p>
                    </div>
                `;
                return;
            }
            list.innerHTML = `<div class="space-y-5">${parts.join('')}</div>`;
        }

        function renderBattleSetup(store, battleUI, onlineState = null) {
            if (!battle) return;
            const setupPanel = document.getElementById('battle-setup-panel');
            const arenaPanel = document.getElementById('battle-arena-panel');
            if (!setupPanel || !arenaPanel) return;

            const isPvpMode = battleUI.mode === 'pvp';
            const pvpRoom = onlineState && onlineState.pvpRoom ? onlineState.pvpRoom : null;
            const pvpInArena = isPvpMode && pvpRoom && (pvpRoom.status === 'playing' || pvpRoom.status === 'finished');

            const botModeBtn = document.getElementById('battle-mode-bot-btn');
            const pvpModeBtn = document.getElementById('battle-mode-pvp-btn');
            if (botModeBtn) {
                botModeBtn.className = !isPvpMode
                    ? 'px-3.5 py-1.5 rounded-lg text-xs font-black bg-amber-400 text-slate-950 transition'
                    : 'px-3.5 py-1.5 rounded-lg text-xs font-bold text-slate-300 hover:bg-slate-800 transition';
            }
            if (pvpModeBtn) {
                pvpModeBtn.className = isPvpMode
                    ? 'px-3.5 py-1.5 rounded-lg text-xs font-black bg-sky-400 text-slate-950 transition'
                    : 'px-3.5 py-1.5 rounded-lg text-xs font-bold text-slate-300 hover:bg-slate-800 transition';
            }

            if (battleUI.activeMatch || pvpInArena) {
                setupPanel.classList.add('hidden');
                arenaPanel.classList.remove('hidden');
                return;
            }
            setupPanel.classList.remove('hidden');
            arenaPanel.classList.add('hidden');

            const botSetupBox = document.getElementById('battle-bot-setup-box');
            const botStartRow = document.getElementById('battle-bot-start-row');
            const pvpLobbyBox = document.getElementById('pvp-lobby-box');
            if (botSetupBox) botSetupBox.classList.toggle('hidden', isPvpMode);
            if (botStartRow) botStartRow.classList.toggle('hidden', isPvpMode);
            if (pvpLobbyBox) pvpLobbyBox.classList.toggle('hidden', !isPvpMode);

            if (isPvpMode) {
                const waitingBox = document.getElementById('pvp-waiting-box');
                const lobbyActions = document.getElementById('pvp-lobby-actions');
                const waitingCode = document.getElementById('pvp-waiting-code');
                const isWaiting = pvpRoom && pvpRoom.status === 'waiting';
                if (waitingBox) waitingBox.classList.toggle('hidden', !isWaiting);
                if (lobbyActions) lobbyActions.classList.toggle('hidden', isWaiting);
                if (waitingCode && isWaiting) waitingCode.textContent = pvpRoom.id || '------';

                const createBtn = document.getElementById('btn-pvp-create');
                if (createBtn) {
                    createBtn.disabled = battleUI.selectedTeam.length !== 3;
                }

                const roomsHost = document.getElementById('pvp-open-rooms-list');
                if (roomsHost) {
                    const myUid = onlineState && onlineState.uid ? onlineState.uid : null;
                    const openRooms = onlineState && Array.isArray(onlineState.waitingPvpRooms)
                        ? onlineState.waitingPvpRooms.filter(r => !myUid || r.hostUid !== myUid)
                        : [];
                    if (!openRooms.length) {
                        roomsHost.innerHTML = '<p class="text-xs text-slate-500">No hay salas esperando en este momento.</p>';
                    } else {
                        roomsHost.innerHTML = openRooms.map(r => `
                            <div class="flex items-center justify-between gap-2 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2">
                                <div class="min-w-0">
                                    <p class="text-xs font-black text-white truncate">${escapeHTML(r.hostName)}</p>
                                    <p class="text-[10px] font-bold text-sky-300">Código: ${escapeHTML(r.id)} • Premio +${economy.formatMoney(r.reward || 10)}</p>
                                </div>
                                <div class="flex items-center gap-1.5 shrink-0">
                                    <button type="button" data-action="pvp-join-open-room" data-room-id="${escapeHTML(r.id)}" class="px-2.5 py-1 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-black text-[11px] transition">
                                        Unirse
                                    </button>
                                    <button type="button" data-action="pvp-join-open-loaner" data-room-id="${escapeHTML(r.id)}" class="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-200 font-bold text-[10px] transition">
                                        Préstamo
                                    </button>
                                </div>
                            </div>
                        `).join('');
                    }
                }
            }

            document.querySelectorAll('.battle-diff-btn').forEach(btn => {
                const isSelected = btn.getAttribute('data-battle-difficulty') === battleUI.difficulty;
                btn.className = isSelected
                    ? 'battle-diff-btn text-left p-3 rounded-xl border bg-amber-400 text-slate-950 border-amber-300 transition'
                    : 'battle-diff-btn text-left p-3 rounded-xl border bg-slate-950 text-slate-200 border-slate-800 hover:bg-slate-800 transition';
            });

            const profile = storage.getActiveProfile(store);
            const selectedHost = document.getElementById('battle-selected-team');
            if (selectedHost) {
                const slots = [0, 1, 2];
                selectedHost.innerHTML = slots.map(idx => {
                    const cardId = battleUI.selectedTeam[idx];
                    const card = cardId ? catalog.CARDS_BY_ID[cardId] : null;
                    if (!card) {
                        return `
                            <div class="rounded-xl border border-dashed border-slate-700 bg-slate-950/70 p-3 flex flex-col items-center justify-center min-h-[116px] text-center">
                                <span class="text-[11px] font-black uppercase text-slate-500">Espacio ${idx + 1}</span>
                                <p class="text-xs text-slate-400 mt-1">Elegí una carta abajo</p>
                            </div>
                        `;
                    }
                    const stats = battle.getCardBattleStats(card);
                    return `
                        <div class="rounded-xl border border-emerald-400/40 bg-slate-950/90 p-3 flex flex-col justify-between gap-2 min-h-[116px]">
                            <div class="flex items-start justify-between gap-2">
                                <div class="min-w-0">
                                    <span class="text-[10px] font-black text-emerald-300">${stats.icon} ${escapeHTML(getRarityLabel(card.rarity))}</span>
                                    <p class="text-xs font-black text-white truncate">${escapeHTML(card.name)}</p>
                                </div>
                                <button type="button" data-action="battle-remove-slot" data-slot-index="${idx}" class="px-2 py-0.5 rounded bg-rose-950 text-rose-200 text-[10px] font-bold hover:bg-rose-900">
                                    ✕
                                </button>
                            </div>
                            <div class="grid grid-cols-3 gap-1 text-center text-[10px] font-bold bg-slate-900 rounded-lg p-1.5">
                                <span class="text-emerald-300">HP ${stats.hp}</span>
                                <span class="text-rose-300">ATK ${stats.atk}</span>
                                <span class="text-sky-300">DEF ${stats.def}</span>
                            </div>
                        </div>
                    `;
                }).join('');
            }

            const startBtn = document.getElementById('btn-start-battle');
            if (startBtn) {
                startBtn.disabled = battleUI.selectedTeam.length !== 3;
                startBtn.className = battleUI.selectedTeam.length === 3
                    ? 'px-5 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-black text-xs sm:text-sm transition'
                    : 'px-5 py-2.5 rounded-xl bg-rose-500/40 text-white/60 cursor-not-allowed font-black text-xs sm:text-sm transition';
            }

            const pickerHost = document.getElementById('battle-card-picker');
            const pickerCount = document.getElementById('battle-picker-count');
            const ownedCards = catalog.CARDS_CATALOG
                .filter(c => Number(profile.collection[c.id] || 0) > 0)
                .sort((a, b) => b.price - a.price);

            if (pickerCount) {
                pickerCount.textContent = `${ownedCards.length} carta(s) única(s) disponibles`;
            }

            if (pickerHost) {
                if (ownedCards.length === 0) {
                    pickerHost.innerHTML = `
                        <div class="col-span-full py-8 text-center bg-slate-950/60 border border-dashed border-slate-800 rounded-xl">
                            <p class="text-xs font-bold text-slate-300">Todavía no tenés cartas en tu álbum.</p>
                            <p class="text-[11px] text-slate-400 mt-1">Podés usar el botón "Usar Mazo de Préstamo" arriba para combatir al instante.</p>
                        </div>
                    `;
                } else {
                    const selectedCounts = new Map();
                    battleUI.selectedTeam.forEach(id => selectedCounts.set(id, (selectedCounts.get(id) || 0) + 1));

                    pickerHost.innerHTML = ownedCards.map(card => {
                        const qty = Number(profile.collection[card.id] || 0);
                        const used = selectedCounts.get(card.id) || 0;
                        const stats = battle.getCardBattleStats(card);
                        const canAdd = used < qty && battleUI.selectedTeam.length < 3;
                        return `
                            <button type="button" data-action="battle-pick-card" data-card-id="${escapeHTML(card.id)}" ${canAdd ? '' : 'disabled'} class="text-left rounded-xl border p-2.5 transition ${used > 0 ? 'border-emerald-400 bg-emerald-950/40' : 'border-slate-800 bg-slate-950/80 hover:border-amber-400/50'} disabled:opacity-50 disabled:cursor-not-allowed">
                                <div class="flex items-center justify-between text-[10px] font-black mb-1">
                                    <span class="text-amber-300">${stats.icon} ${escapeHTML(getRarityLabel(card.rarity))}</span>
                                    <span class="text-slate-300">${used}/${qty}</span>
                                </div>
                                <p class="text-xs font-black text-white truncate">${escapeHTML(card.name)}</p>
                                <div class="flex items-center justify-between text-[10px] font-bold text-slate-400 mt-1.5">
                                    <span class="text-emerald-300">HP ${stats.hp}</span>
                                    <span class="text-rose-300">ATK ${stats.atk}</span>
                                    <span class="text-sky-300">DEF ${stats.def}</span>
                                </div>
                            </button>
                        `;
                    }).join('');
                }
            }
        }

        function renderFighterStageHTML(fighter, side) {
            const hpPct = Math.max(0, Math.min(100, Math.round((fighter.hp / fighter.maxHp) * 100)));
            const enPct = Math.max(0, Math.min(100, Math.round(fighter.energy)));
            const hpColor = hpPct > 50 ? 'bg-emerald-400' : hpPct > 25 ? 'bg-amber-400' : 'bg-rose-500';
            return `
                <div id="battle-card-box-${side}" class="space-y-3">
                    <div class="bg-slate-950/85 border border-slate-800 rounded-xl p-3 space-y-2">
                        <div class="flex items-center justify-between gap-2">
                            <span class="text-xs font-black text-white truncate">${fighter.stats.icon} ${escapeHTML(fighter.card.name)}</span>
                            <div class="flex items-center gap-1.5 shrink-0">
                                ${fighter.defending ? '<span class="text-[10px] font-black px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-400/40">🛡️ GUARDIA</span>' : ''}
                                <span class="text-[11px] font-black text-emerald-300">${fighter.hp}/${fighter.maxHp} HP</span>
                            </div>
                        </div>
                        <div class="h-2.5 w-full bg-slate-800 rounded-full overflow-hidden">
                            <div class="battle-bar-fill h-full ${hpColor}" style="width: ${hpPct}%"></div>
                        </div>
                        <div class="flex items-center justify-between text-[10px] font-bold">
                            <span class="text-amber-300">⚡ Energía: ${fighter.energy}/100</span>
                            <span class="text-slate-400">ATK ${fighter.stats.atk} • DEF ${fighter.stats.def}</span>
                        </div>
                        <div class="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                            <div class="battle-bar-fill h-full bg-amber-400" style="width: ${enPct}%"></div>
                        </div>
                    </div>
                    <div class="h-64 max-w-[230px] mx-auto">
                        ${renderCardFaceHTML(fighter.card)}
                    </div>
                </div>
            `;
        }

        function spawnBattleFloatPopup(stageEl, text, colorClass) {
            if (!stageEl || typeof document.createElement !== 'function') return;
            const pop = document.createElement('div');
            pop.className = `battle-float-text text-sm sm:text-base font-black px-2.5 py-1 rounded-lg bg-slate-950/90 border border-white/15 ${colorClass}`;
            pop.textContent = text;
            stageEl.appendChild(pop);
            setTimeout(() => {
                if (typeof pop.remove === 'function') pop.remove();
            }, 950);
        }

        function playBattleAnimations(events) {
            if (!Array.isArray(events) || events.length === 0) return;
            for (const ev of events) {
                const side = ev.side === 'bot' ? 'bot' : 'player';
                const stageEl = document.getElementById(`battle-${side}-stage`);
                const cardBox = document.getElementById(`battle-card-box-${side}`);
                if (!stageEl || !cardBox) continue;

                if (ev.type === 'attack') {
                    cardBox.classList.add(side === 'player' ? 'battle-lunge-player' : 'battle-lunge-bot');
                } else if (ev.type === 'special') {
                    cardBox.classList.add(side === 'player' ? 'battle-special-player' : 'battle-special-bot');
                    spawnBattleFloatPopup(stageEl, '🔥 ¡ESPECIAL!', 'text-amber-300');
                } else if (ev.type === 'hit') {
                    cardBox.classList.add('battle-hit-shake');
                    const prefix = ev.isCrit ? '💥 ¡CRÍTICO ' : ev.typeAdvantage ? '⚡ ' : '';
                    const suffix = ev.blocked ? ' 🛡️' : '';
                    const tone = ev.isCrit ? 'text-amber-300' : 'text-rose-400';
                    spawnBattleFloatPopup(stageEl, `${prefix}-${ev.damage}${suffix}`, tone);
                } else if (ev.type === 'defend') {
                    cardBox.classList.add('battle-shield-pulse');
                    const txt = ev.heal > 0 ? `🛡️ +${ev.heal} HP` : '🛡️ GUARDIA';
                    spawnBattleFloatPopup(stageEl, txt, 'text-sky-300');
                } else if (ev.type === 'enter') {
                    cardBox.classList.add('battle-card-enter');
                    spawnBattleFloatPopup(stageEl, '✨ ¡ENTRA!', 'text-emerald-300');
                }
            }
        }

        function renderBattleArena(store, battleUI, animEvents = [], onlineState = null) {
            if (!battle) return;
            renderBattleSetup(store, battleUI, onlineState);

            const isPvpMode = battleUI.mode === 'pvp';
            const pvpRoom = onlineState && onlineState.pvpRoom ? onlineState.pvpRoom : null;
            if (isPvpMode && pvpRoom && (pvpRoom.status === 'playing' || pvpRoom.status === 'finished')) {
                const myUid = onlineState && onlineState.uid ? onlineState.uid : null;
                const isHost = pvpRoom.hostUid === myUid;
                const myTeam = isHost ? (pvpRoom.hostTeam || []) : (pvpRoom.guestTeam || []);
                const oppTeam = isHost ? (pvpRoom.guestTeam || []) : (pvpRoom.hostTeam || []);
                const myIdx = isHost ? Number(pvpRoom.hostActiveIndex || 0) : Number(pvpRoom.guestActiveIndex || 0);
                const oppIdx = isHost ? Number(pvpRoom.guestActiveIndex || 0) : Number(pvpRoom.hostActiveIndex || 0);
                const oppName = isHost ? (pvpRoom.guestName || 'Rival') : (pvpRoom.hostName || 'Rival');
                const myActive = myTeam[myIdx];
                const oppActive = oppTeam[oppIdx];
                const isMyTurn = pvpRoom.status === 'playing' && pvpRoom.turnUid === myUid;

                const turnBadge = document.getElementById('battle-turn-badge');
                const botLabel = document.getElementById('battle-bot-label');
                const oppTitle = document.getElementById('battle-opponent-title');
                if (oppTitle) oppTitle.textContent = `Rival: ${oppName}`;

                if (turnBadge) {
                    if (pvpRoom.status === 'finished') {
                        const iWon = pvpRoom.winnerUid === myUid;
                        turnBadge.textContent = iWon ? '🏆 ¡Victoria 1vs1!' : '💀 Derrota 1vs1';
                        turnBadge.className = iWon
                            ? 'px-3 py-1 rounded-full text-xs font-black bg-emerald-400 text-slate-950'
                            : 'px-3 py-1 rounded-full text-xs font-black bg-rose-500 text-white';
                    } else if (isMyTurn) {
                        turnBadge.textContent = `Turno ${pvpRoom.turnNumber || 1} • Tu turno`;
                        turnBadge.className = 'px-3 py-1 rounded-full text-xs font-black bg-amber-400 text-slate-950';
                    } else {
                        turnBadge.textContent = `Turno ${pvpRoom.turnNumber || 1} • Esperando a ${oppName}...`;
                        turnBadge.className = 'px-3 py-1 rounded-full text-xs font-black bg-sky-500/80 text-slate-950';
                    }
                }
                if (botLabel) {
                    botLabel.textContent = `Sala ${pvpRoom.id} • vs ${oppName} • Premio: +${economy.formatMoney(pvpRoom.reward || 10)}`;
                }

                const playerStage = document.getElementById('battle-player-stage');
                const botStage = document.getElementById('battle-bot-stage');
                if (playerStage && myActive) playerStage.innerHTML = renderFighterStageHTML(myActive, 'player');
                if (botStage && oppActive) botStage.innerHTML = renderFighterStageHTML(oppActive, 'bot');

                const renderBench = (team, activeIdx) => team.map((f, idx) => `
                    <span title="${escapeHTML(f.card.name)}" class="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black border ${!f.alive ? 'bg-slate-950 border-slate-800 text-slate-600 line-through' : idx === activeIdx ? 'bg-amber-400 border-amber-300 text-slate-950' : 'bg-emerald-950 border-emerald-500/40 text-emerald-300'}">
                        ${f.alive ? f.stats.icon : '✕'}
                    </span>
                `).join('');

                const pBench = document.getElementById('battle-player-bench');
                const bBench = document.getElementById('battle-bot-bench');
                if (pBench) pBench.innerHTML = renderBench(myTeam, myIdx);
                if (bBench) bBench.innerHTML = renderBench(oppTeam, oppIdx);

                const atkBtn = document.getElementById('btn-battle-attack');
                const spcBtn = document.getElementById('btn-battle-special');
                const defBtn = document.getElementById('btn-battle-defend');
                if (atkBtn) atkBtn.disabled = !isMyTurn;
                if (spcBtn) {
                    spcBtn.disabled = !isMyTurn || !myActive || myActive.energy < 60;
                    spcBtn.textContent = myActive ? `🔥 ${myActive.stats.specialName} (-60⚡)` : '🔥 Especial (-60⚡)';
                }
                if (defBtn) defBtn.disabled = !isMyTurn;

                const switchHost = document.getElementById('battle-switch-controls');
                if (switchHost) {
                    const backup = myTeam
                        .map((f, idx) => ({ f, idx }))
                        .filter(item => item.idx !== myIdx && item.f.alive);
                    switchHost.innerHTML = backup.length
                        ? `<p class="text-[10px] font-bold uppercase text-slate-400">Relevo rápido</p>` +
                            backup.map(({ f, idx }) => `
                                <button type="button" data-action="battle-switch" data-switch-index="${idx}" ${isMyTurn ? '' : 'disabled'} class="w-full px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-left text-[11px] font-bold text-slate-200 truncate transition">
                                    🔄 ${f.stats.icon} ${escapeHTML(f.card.name)} (${f.hp} HP)
                                </button>
                            `).join('')
                        : `<p class="text-[10px] text-slate-500 text-center">Sin relevos disponibles</p>`;
                }

                const banner = document.getElementById('battle-result-banner');
                if (banner) {
                    if (pvpRoom.status === 'finished') {
                        const won = pvpRoom.winnerUid === myUid;
                        banner.className = `battle-victory-pop rounded-2xl p-5 text-center space-y-3 border ${won ? 'bg-emerald-950/60 border-emerald-400/50' : 'bg-rose-950/60 border-rose-500/40'}`;
                        banner.innerHTML = `
                            <h4 class="text-xl font-black ${won ? 'text-emerald-300' : 'text-rose-300'}">
                                ${won ? `🏆 ¡Victoria 1vs1! Ganaste +${economy.formatMoney(pvpRoom.reward || 10)}` : `💀 ${escapeHTML(oppName)} ganó el duelo 1vs1`}
                            </h4>
                            <p class="text-xs text-slate-300">
                                ${won ? 'El premio ya se acreditó a tu saldo.' : 'Podés armar otra sala o cambiar tu equipo.'}
                            </p>
                            <div class="flex flex-wrap items-center justify-center gap-2">
                                <button type="button" data-action="pvp-leave-room" class="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs transition">
                                    Volver al lobby 1vs1
                                </button>
                            </div>
                        `;
                    } else {
                        banner.className = 'hidden';
                        banner.innerHTML = '';
                    }
                }

                const logHost = document.getElementById('battle-log');
                if (logHost) {
                    logHost.innerHTML = (pvpRoom.log || []).map(line => `<li>${escapeHTML(line)}</li>`).join('');
                }

                const mappedEvents = (Array.isArray(animEvents) && animEvents.length ? animEvents : (pvpRoom.lastEvents || [])).map(ev => {
                    if (ev.side === 'host' || ev.side === 'guest') {
                        const isMine = (isHost && ev.side === 'host') || (!isHost && ev.side === 'guest');
                        return { ...ev, side: isMine ? 'player' : 'bot' };
                    }
                    return ev;
                });
                playBattleAnimations(mappedEvents);
                return;
            }

            const oppTitle = document.getElementById('battle-opponent-title');
            if (oppTitle) oppTitle.textContent = 'Bot Rival';
            const match = battleUI.activeMatch;
            if (!match) return;

            const turnBadge = document.getElementById('battle-turn-badge');
            const botLabel = document.getElementById('battle-bot-label');
            const isPlayerTurn = match.status === 'player_turn' && !battleUI.animating;
            const playerActive = match.playerTeam[match.playerActiveIndex];
            const botActive = match.botTeam[match.botActiveIndex];

            if (turnBadge) {
                if (match.status === 'victory') {
                    turnBadge.textContent = '🏆 ¡Victoria!';
                    turnBadge.className = 'px-3 py-1 rounded-full text-xs font-black bg-emerald-400 text-slate-950';
                } else if (match.status === 'defeat') {
                    turnBadge.textContent = '💀 Derrota';
                    turnBadge.className = 'px-3 py-1 rounded-full text-xs font-black bg-rose-500 text-white';
                } else if (match.status === 'bot_turn' || battleUI.animating) {
                    turnBadge.textContent = `Turno ${match.turn} • Turno del Bot...`;
                    turnBadge.className = 'px-3 py-1 rounded-full text-xs font-black bg-rose-500/80 text-white';
                } else {
                    turnBadge.textContent = `Turno ${match.turn} • Tu turno`;
                    turnBadge.className = 'px-3 py-1 rounded-full text-xs font-black bg-amber-400 text-slate-950';
                }
            }
            if (botLabel) {
                botLabel.textContent = `vs ${match.botName} (${match.botTitle}) • Premio: +${economy.formatMoney(match.reward)}`;
            }

            const playerStage = document.getElementById('battle-player-stage');
            const botStage = document.getElementById('battle-bot-stage');
            if (playerStage && playerActive) playerStage.innerHTML = renderFighterStageHTML(playerActive, 'player');
            if (botStage && botActive) botStage.innerHTML = renderFighterStageHTML(botActive, 'bot');

            const renderBench = (team, activeIdx) => team.map((f, idx) => `
                <span title="${escapeHTML(f.card.name)}" class="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black border ${!f.alive ? 'bg-slate-950 border-slate-800 text-slate-600 line-through' : idx === activeIdx ? 'bg-amber-400 border-amber-300 text-slate-950' : 'bg-emerald-950 border-emerald-500/40 text-emerald-300'}">
                    ${f.alive ? f.stats.icon : '✕'}
                </span>
            `).join('');

            const pBench = document.getElementById('battle-player-bench');
            const bBench = document.getElementById('battle-bot-bench');
            if (pBench) pBench.innerHTML = renderBench(match.playerTeam, match.playerActiveIndex);
            if (bBench) bBench.innerHTML = renderBench(match.botTeam, match.botActiveIndex);

            const atkBtn = document.getElementById('btn-battle-attack');
            const spcBtn = document.getElementById('btn-battle-special');
            const defBtn = document.getElementById('btn-battle-defend');
            if (atkBtn) atkBtn.disabled = !isPlayerTurn;
            if (spcBtn) {
                spcBtn.disabled = !isPlayerTurn || !playerActive || playerActive.energy < 60;
                spcBtn.textContent = playerActive ? `🔥 ${playerActive.stats.specialName} (-60⚡)` : '🔥 Especial (-60⚡)';
            }
            if (defBtn) defBtn.disabled = !isPlayerTurn;

            const switchHost = document.getElementById('battle-switch-controls');
            if (switchHost) {
                const backup = match.playerTeam
                    .map((f, idx) => ({ f, idx }))
                    .filter(item => item.idx !== match.playerActiveIndex && item.f.alive);
                switchHost.innerHTML = backup.length
                    ? `<p class="text-[10px] font-bold uppercase text-slate-400">Relevo rápido</p>` +
                        backup.map(({ f, idx }) => `
                            <button type="button" data-action="battle-switch" data-switch-index="${idx}" ${isPlayerTurn ? '' : 'disabled'} class="w-full px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-left text-[11px] font-bold text-slate-200 truncate transition">
                                🔄 ${f.stats.icon} ${escapeHTML(f.card.name)} (${f.hp} HP)
                            </button>
                        `).join('')
                    : `<p class="text-[10px] text-slate-500 text-center">Sin relevos disponibles</p>`;
            }

            const banner = document.getElementById('battle-result-banner');
            if (banner) {
                if (match.status === 'victory' || match.status === 'defeat') {
                    const won = match.status === 'victory';
                    banner.className = `battle-victory-pop rounded-2xl p-5 text-center space-y-3 border ${won ? 'bg-emerald-950/60 border-emerald-400/50' : 'bg-rose-950/60 border-rose-500/40'}`;
                    banner.innerHTML = `
                        <h4 class="text-xl font-black ${won ? 'text-emerald-300' : 'text-rose-300'}">
                            ${won ? `🏆 ¡Victoria! Ganaste +${economy.formatMoney(match.reward)}` : `💀 ${escapeHTML(match.botName)} ganó el combate`}
                        </h4>
                        <p class="text-xs text-slate-300">
                            ${won ? 'El premio ya se acreditó a tu saldo.' : 'Podés intentarlo otra vez o armar un equipo con ventaja elemental.'}
                        </p>
                        <div class="flex flex-wrap items-center justify-center gap-2">
                            <button type="button" data-action="battle-rematch" class="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs transition">
                                Jugar revancha
                            </button>
                            <button type="button" data-action="battle-forfeit" class="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs transition">
                                Cambiar equipo / Bot
                            </button>
                        </div>
                    `;
                } else {
                    banner.className = 'hidden';
                    banner.innerHTML = '';
                }
            }

            const logHost = document.getElementById('battle-log');
            if (logHost) {
                logHost.innerHTML = match.log.map(line => `<li>${escapeHTML(line)}</li>`).join('');
            }

            playBattleAnimations(animEvents);
        }

        function applyTabUI(tab) {
            document.querySelectorAll('.tab-panel').forEach(p => p.classList.add('hidden'));
            const panel = document.getElementById(`tab-${tab}`);
            if (panel) panel.classList.remove('hidden');

            document.querySelectorAll('.nav-tab-btn').forEach(btn => {
                const active = btn.getAttribute('data-tab') === tab;
                btn.className = active
                    ? 'nav-tab-btn px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition bg-amber-400 text-slate-950'
                    : 'nav-tab-btn px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition bg-slate-900 text-slate-300 hover:bg-slate-800';
            });
        }

        const TRANSLATIONS = {
            es: {
                hud_balance: 'Saldo',
                hud_networth: 'Patrimonio',
                daily_reward: 'Recompensa diaria',
                btn_settings: 'Config',
                approx_odds: 'Frecuencia aproximada',
                tab_packs: 'Sobres',
                tab_reveal: 'Revelar',
                tab_passes: 'Pases',
                tab_battle: 'Combate',
                tab_album: 'Álbum',
                tab_ranking: 'Ranking',
                tab_trades: 'Intercambios',
                settings_title: 'Configuración',
                settings_sub: 'Elegí el idioma del juego y el modo visual para daltonismo.',
                settings_lang_label: '🌐 Idioma',
                settings_cb_label: '👁️ Modo Daltónico',
                cb_normal: 'Normal (Desactivado)',
                cb_deut: 'Deuteranopía / Protanopía',
                cb_trit: 'Tritanopía (Azul / Amarillo)',
                cb_hc: 'Alto Contraste',
                btn_close: 'Cerrar',
                btn_done: 'Listo',
                shop_badge: '🎆 Edición Especial de Fin de Año • Economía justa (reventa 60%, cartas top muy raras)',
                shop_title: 'Elegí tu Expansión y Abrí Sobres',
                shop_sub: 'Abrí sobres de Pocket Beasts, Dragon Kingdom o Aura Fighters uno por uno con cartas de ilustración única y vendé las que quieras desde tu álbum.',
                passes_title: 'Pases Especiales',
                passes_sub: 'Activá un Pase para sumar más monedas cada vez que abrís sobres y reclamar 1 carta diaria de su rango.',
                battle_title: 'Arena de Combate',
                battle_sub: 'Elegí 3 cartas de tu colección (o mazo de préstamo) para pelear contra el Bot o en 1vs1 Online contra un amigo.',
                album_title: 'Álbum de Colección',
                top10_title: 'Las 10 Cartas Secretas del Top 10',
                ranking_title: 'Cuenta y Ranking',
                trades_title: 'Mesa de Intercambios'
            },
            en: {
                hud_balance: 'Balance',
                hud_networth: 'Net Worth',
                daily_reward: 'Daily Reward',
                btn_settings: 'Settings',
                approx_odds: 'Approx. Odds',
                tab_packs: 'Packs',
                tab_reveal: 'Reveal',
                tab_passes: 'Passes',
                tab_battle: 'Battle',
                tab_album: 'Album',
                tab_ranking: 'Ranking',
                tab_trades: 'Trades',
                settings_title: 'Settings',
                settings_sub: 'Choose the game language and colorblind accessibility mode.',
                settings_lang_label: '🌐 Language',
                settings_cb_label: '👁️ Colorblind Mode',
                cb_normal: 'Normal (Off)',
                cb_deut: 'Deuteranopia / Protanopia',
                cb_trit: 'Tritanopia (Blue / Yellow)',
                cb_hc: 'High Contrast',
                btn_close: 'Close',
                btn_done: 'Done',
                shop_badge: '🎆 New Year Special Edition • Fair economy (60% resale, ultra-scarce top cards)',
                shop_title: 'Pick Your Expansion & Open Packs',
                shop_sub: 'Open Pocket Beasts, Dragon Kingdom or Aura Fighters packs one by one with unique artwork and sell cards from your album.',
                passes_title: 'Special Passes',
                passes_sub: 'Activate a Pass to earn bonus coins when opening packs and claim 1 daily card from its tier.',
                battle_title: 'Battle Arena',
                battle_sub: 'Pick 3 cards from your collection (or loaner deck) to fight the Bot or 1v1 Online against a friend.',
                album_title: 'Collection Album',
                top10_title: 'The 10 Secret Top 10 Cards',
                ranking_title: 'Account & Ranking',
                trades_title: 'Global Trade Desk'
            }
        };

        function applyAccessibilitySettings(store) {
            const settings = (store && store.settings) || { language: 'es', colorblindMode: 'normal' };
            const lang = settings.language === 'en' ? 'en' : 'es';
            const cbMode = settings.colorblindMode || 'normal';

            if (typeof document !== 'undefined' && document.documentElement) {
                document.documentElement.lang = lang;
                if (document.documentElement.classList) {
                    ['cb-normal', 'cb-deuteranopia', 'cb-tritanopia', 'cb-high_contrast'].forEach(cls => {
                        document.documentElement.classList.remove(cls);
                    });
                    if (cbMode !== 'normal') {
                        document.documentElement.classList.add(`cb-${cbMode}`);
                    }
                }
            }

            const dict = TRANSLATIONS[lang] || TRANSLATIONS.es;
            if (typeof document !== 'undefined' && typeof document.querySelectorAll === 'function') {
                document.querySelectorAll('[data-i18n]').forEach(el => {
                    const key = el.getAttribute('data-i18n');
                    if (key && Object.prototype.hasOwnProperty.call(dict, key)) {
                        el.textContent = dict[key];
                    }
                });
            }
        }

        function renderSettingsModal(store) {
            const settings = (store && store.settings) || { language: 'es', colorblindMode: 'normal' };
            const lang = settings.language === 'en' ? 'en' : 'es';
            const cbMode = settings.colorblindMode || 'normal';
            const dict = TRANSLATIONS[lang] || TRANSLATIONS.es;

            const esBtn = document.getElementById('btn-lang-es');
            const enBtn = document.getElementById('btn-lang-en');
            if (esBtn) {
                esBtn.className = lang === 'es'
                    ? 'px-3.5 py-2.5 rounded-xl border text-xs font-black transition bg-amber-400 text-slate-950 border-amber-300'
                    : 'px-3.5 py-2.5 rounded-xl border text-xs font-bold transition bg-slate-950 text-slate-300 border-slate-800 hover:bg-slate-800';
            }
            if (enBtn) {
                enBtn.className = lang === 'en'
                    ? 'px-3.5 py-2.5 rounded-xl border text-xs font-black transition bg-amber-400 text-slate-950 border-amber-300'
                    : 'px-3.5 py-2.5 rounded-xl border text-xs font-bold transition bg-slate-950 text-slate-300 border-slate-800 hover:bg-slate-800';
            }

            ['normal', 'deuteranopia', 'tritanopia', 'high_contrast'].forEach(mode => {
                const btn = document.getElementById(`btn-cb-${mode}`);
                if (!btn) return;
                btn.className = cbMode === mode
                    ? 'px-3 py-2.5 rounded-xl border text-left text-xs font-black transition bg-sky-400 text-slate-950 border-sky-300'
                    : 'px-3 py-2.5 rounded-xl border text-left text-xs font-bold transition bg-slate-950 text-slate-300 border-slate-800 hover:bg-slate-800';
            });

            const cbLabelMap = {
                normal: dict.cb_normal,
                deuteranopia: dict.cb_deut,
                tritanopia: dict.cb_trit,
                high_contrast: dict.cb_hc
            };
            const summary = document.getElementById('settings-active-summary');
            if (summary) {
                summary.textContent = `${lang === 'en' ? 'English' : 'Español'} • ${cbLabelMap[cbMode] || dict.cb_normal}`;
            }

            const modal = document.getElementById('settings-modal');
            if (modal) modal.classList.remove('hidden');
        }

        function closeSettingsModal() {
            const modal = document.getElementById('settings-modal');
            if (modal) modal.classList.add('hidden');
        }

        function renderAllViews(store, battleUI, onlineState = null) {
            applyAccessibilitySettings(store);
            updateHUD(store);
            renderPackStage(store);
            if (battleUI) renderBattleArena(store, battleUI, [], onlineState);
            renderAlbum(store);
            renderPasses(store);
            renderTop10(store);
            renderRankingTable(store);
            renderTradesSection(store, onlineState);
            renderOnlineStatus(onlineState && onlineState.status);
            applyTabUI(store.activeTab || 'sobres');
        }

        return Object.freeze({
            initSnowLayer,
            initIntroSplash,
            dismissIntroSplash,
            showToast,
            setupHolo3DTiltDelegation,
            renderDragonShowcase,
            renderDailyRewardModal,
            closeDailyRewardModal,
            renderSettingsModal,
            closeSettingsModal,
            applyAccessibilitySettings,
            updateHUD,
            renderPackStage,
            renderBattleSetup,
            renderBattleArena,
            renderAlbum,
            renderPasses,
            renderTop10,
            renderRankingTable,
            renderOnlineStatus,
            renderTradesSection,
            applyTabUI,
            renderAllViews
        });
    }

    const uiExport = Object.freeze({ createUI });

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = uiExport;
    } else {
        root.__SANTI_TCG_MODULES__ = root.__SANTI_TCG_MODULES__ || {};
        root.__SANTI_TCG_MODULES__.ui = uiExport;
    }
})(typeof globalThis !== 'undefined' ? globalThis : this);
