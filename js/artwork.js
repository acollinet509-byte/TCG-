(function initArtworkModule(root) {
    'use strict';

    function renderCardIllustrationSVG(card) {
        const t = (card && card.artType) || '';

        if (t === 'crimson_black_spider') {
            return `
                <svg viewBox="0 0 120 110" class="w-full h-full" role="img" aria-label="Viuda Carmesí — Araña Negra">
                    <defs>
                        <radialGradient id="spiderAura" cx="50%" cy="50%" r="52%">
                            <stop offset="0%" stop-color="#ef4444" stop-opacity="0.5"/>
                            <stop offset="55%" stop-color="#7f1d1d" stop-opacity="0.22"/>
                            <stop offset="100%" stop-color="#050507" stop-opacity="0"/>
                        </radialGradient>
                        <radialGradient id="spiderChitin" cx="38%" cy="30%" r="70%">
                            <stop offset="0%" stop-color="#3f3f46"/>
                            <stop offset="40%" stop-color="#18181b"/>
                            <stop offset="100%" stop-color="#030305"/>
                        </radialGradient>
                        <linearGradient id="crimsonMark" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stop-color="#fca5a5"/>
                            <stop offset="45%" stop-color="#ef4444"/>
                            <stop offset="100%" stop-color="#991b1b"/>
                        </linearGradient>
                    </defs>
                    <circle cx="60" cy="55" r="50" fill="url(#spiderAura)"/>
                    <g stroke="#ef4444" stroke-width="0.75" opacity="0.28" fill="none">
                        <line x1="60" y1="8" x2="60" y2="102"/>
                        <line x1="12" y1="55" x2="108" y2="55"/>
                        <line x1="22" y1="18" x2="98" y2="92"/>
                        <line x1="98" y1="18" x2="22" y2="92"/>
                        <polygon points="60,22 86,34 94,55 86,78 60,90 34,78 26,55 34,34"/>
                        <polygon points="60,34 76,42 82,55 76,69 60,77 44,69 38,55 44,42"/>
                    </g>
                    <g fill="none" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M51 48 L30 22 L18 36" stroke="#09090b" stroke-width="4.2"/>
                        <path d="M51 48 L30 22 L18 36" stroke="#ef4444" stroke-width="1.2"/>
                        <path d="M49 53 L21 40 L11 58" stroke="#09090b" stroke-width="4.2"/>
                        <path d="M49 53 L21 40 L11 58" stroke="#dc2626" stroke-width="1.2"/>
                        <path d="M49 59 L21 66 L14 86" stroke="#09090b" stroke-width="4.2"/>
                        <path d="M49 59 L21 66 L14 86" stroke="#ef4444" stroke-width="1.2"/>
                        <path d="M52 64 L31 84 L24 101" stroke="#09090b" stroke-width="4.2"/>
                        <path d="M52 64 L31 84 L24 101" stroke="#b91c1c" stroke-width="1.2"/>
                        <path d="M69 48 L90 22 L102 36" stroke="#09090b" stroke-width="4.2"/>
                        <path d="M69 48 L90 22 L102 36" stroke="#ef4444" stroke-width="1.2"/>
                        <path d="M71 53 L99 40 L109 58" stroke="#09090b" stroke-width="4.2"/>
                        <path d="M71 53 L99 40 L109 58" stroke="#dc2626" stroke-width="1.2"/>
                        <path d="M71 59 L99 66 L106 86" stroke="#09090b" stroke-width="4.2"/>
                        <path d="M71 59 L99 66 L106 86" stroke="#ef4444" stroke-width="1.2"/>
                        <path d="M68 64 L89 84 L96 101" stroke="#09090b" stroke-width="4.2"/>
                        <path d="M68 64 L89 84 L96 101" stroke="#b91c1c" stroke-width="1.2"/>
                    </g>
                    <ellipse cx="60" cy="36" rx="15" ry="19" fill="url(#spiderChitin)" stroke="#ef4444" stroke-width="1.4"/>
                    <polygon points="53,26 67,26 60,36 67,46 53,46 60,36" fill="url(#crimsonMark)"/>
                    <path d="M51 31 Q54 23 60 22" fill="none" stroke="#71717a" stroke-width="1.1" stroke-linecap="round" opacity="0.6"/>
                    <ellipse cx="60" cy="59" rx="11" ry="10" fill="url(#spiderChitin)" stroke="#dc2626" stroke-width="1.4"/>
                    <path d="M54 67 L51 77 L56 73 Z" fill="#ef4444" stroke="#fecaca" stroke-width="0.7"/>
                    <path d="M66 67 L69 77 L64 73 Z" fill="#ef4444" stroke="#fecaca" stroke-width="0.7"/>
                    <circle cx="56" cy="65" r="2.2" fill="#ef4444"/>
                    <circle cx="64" cy="65" r="2.2" fill="#ef4444"/>
                    <circle cx="52.5" cy="63" r="1.4" fill="#f87171"/>
                    <circle cx="67.5" cy="63" r="1.4" fill="#f87171"/>
                    <circle cx="56.5" cy="64.5" r="0.7" fill="#ffffff"/>
                    <circle cx="64.5" cy="64.5" r="0.7" fill="#ffffff"/>
                    <circle cx="20" cy="24" r="1.8" fill="#f87171"/>
                    <circle cx="100" cy="24" r="1.8" fill="#f87171"/>
                    <circle cx="16" cy="92" r="1.6" fill="#ef4444"/>
                    <circle cx="104" cy="92" r="1.6" fill="#ef4444"/>
                </svg>
            `;
        }

        if (t === 'juicio_final_mask') {
            return `
                <svg viewBox="0 0 120 110" class="w-full h-full" role="img" aria-label="Juicio Final">
                    <defs>
                        <radialGradient id="jfAura" cx="50%" cy="48%" r="52%">
                            <stop offset="0%" stop-color="#10b981" stop-opacity="0.45"/>
                            <stop offset="60%" stop-color="#64748b" stop-opacity="0.18"/>
                            <stop offset="100%" stop-color="#020617" stop-opacity="0"/>
                        </radialGradient>
                        <linearGradient id="metalLight" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stop-color="#ffffff"/>
                            <stop offset="40%" stop-color="#cbd5e1"/>
                            <stop offset="100%" stop-color="#475569"/>
                        </linearGradient>
                        <linearGradient id="metalDark" x1="100%" y1="0%" x2="0%" y2="100%">
                            <stop offset="0%" stop-color="#94a3b8"/>
                            <stop offset="55%" stop-color="#334155"/>
                            <stop offset="100%" stop-color="#0f172a"/>
                        </linearGradient>
                        <linearGradient id="cloakMain" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stop-color="#34d399"/>
                            <stop offset="45%" stop-color="#059669"/>
                            <stop offset="100%" stop-color="#022c22"/>
                        </linearGradient>
                        <linearGradient id="cloakShadow" x1="0%" y1="0%" x2="0%" y2="100%">
                            <stop offset="0%" stop-color="#065f46"/>
                            <stop offset="100%" stop-color="#011812"/>
                        </linearGradient>
                    </defs>
                    <circle cx="60" cy="55" r="50" fill="url(#jfAura)"/>
                    <circle cx="60" cy="54" r="39" fill="none" stroke="#34d399" stroke-width="1" stroke-dasharray="6 4" opacity="0.55"/>
                    <circle cx="60" cy="54" r="44" fill="none" stroke="#cbd5e1" stroke-width="0.8" stroke-dasharray="2 6" opacity="0.45"/>
                    <path d="M14 98 L24 46 Q38 14 60 12 Q82 14 96 46 L106 98 Q60 107 14 98 Z" fill="url(#cloakMain)" stroke="#6ee7b7" stroke-width="1.4"/>
                    <path d="M27 98 L35 50 L43 99 Z" fill="url(#cloakShadow)" opacity="0.75"/>
                    <path d="M93 98 L85 50 L77 99 Z" fill="url(#cloakShadow)" opacity="0.75"/>
                    <path d="M24 46 L14 98 M96 46 L106 98" stroke="#cbd5e1" stroke-width="1.6" stroke-linecap="round"/>
                    <path d="M36 52 Q38 18 60 16 Q82 18 84 52 Q74 68 60 70 Q46 68 36 52 Z" fill="#020617" stroke="#047857" stroke-width="1.5"/>
                    <path d="M22 64 L39 58 L42 71 L24 76 Z" fill="url(#metalDark)" stroke="#e2e8f0" stroke-width="1"/>
                    <path d="M98 64 L81 58 L78 71 L96 76 Z" fill="url(#metalDark)" stroke="#e2e8f0" stroke-width="1"/>
                    <polygon points="60,72 70,80 60,90 50,80" fill="url(#metalLight)" stroke="#10b981" stroke-width="1.4"/>
                    <circle cx="60" cy="81" r="3" fill="#10b981"/>
                    <path d="M42 35 L60 24 L60 69 L45 58 Z" fill="url(#metalLight)"/>
                    <path d="M78 35 L60 24 L60 69 L75 58 Z" fill="url(#metalDark)"/>
                    <path d="M42 35 L60 24 L78 35 L75 58 L60 69 L45 58 Z" fill="none" stroke="#f8fafc" stroke-width="1.3" stroke-linejoin="round"/>
                    <polygon points="60,21 63,31 60,35 57,31" fill="#10b981"/>
                    <line x1="60" y1="35" x2="60" y2="68" stroke="#0f172a" stroke-width="1.6"/>
                    <polygon points="45,43 57,47 55,51 46,48" fill="#34d399"/>
                    <polygon points="75,43 63,47 65,51 74,48" fill="#34d399"/>
                    <line x1="47" y1="45.5" x2="55" y2="48" stroke="#ecfdf5" stroke-width="1.1" stroke-linecap="round"/>
                    <line x1="73" y1="45.5" x2="65" y2="48" stroke="#ecfdf5" stroke-width="1.1" stroke-linecap="round"/>
                    <path d="M50 56 L57 59 M51 60 L57 63" stroke="#1e293b" stroke-width="1.5" stroke-linecap="round"/>
                    <path d="M70 56 L63 59 M69 60 L63 63" stroke="#94a3b8" stroke-width="1.5" stroke-linecap="round"/>
                    <circle cx="24" cy="28" r="2" fill="#6ee7b7"/>
                    <circle cx="96" cy="30" r="2.2" fill="#e2e8f0"/>
                    <circle cx="19" cy="82" r="1.8" fill="#34d399"/>
                    <circle cx="101" cy="80" r="1.8" fill="#cbd5e1"/>
                </svg>
            `;
        }

        if (t === 'unique_red_dragon') {
            return `<svg viewBox="0 0 120 110" class="w-full h-full unique-art-3d" role="img" aria-label="Dragón Rubí tridimensional">
                <defs><linearGradient id="rubyBody" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff1f2"/><stop offset=".22" stop-color="#fb7185"/><stop offset=".55" stop-color="#dc1235"/><stop offset="1" stop-color="#450a16"/></linearGradient><linearGradient id="rubyWing"><stop stop-color="#ffb4c1"/><stop offset=".55" stop-color="#e11d48"/><stop offset="1" stop-color="#4c0519"/></linearGradient><radialGradient id="rubyGlow"><stop stop-color="#ffccd5" stop-opacity=".9"/><stop offset="1" stop-color="#ef123c" stop-opacity="0"/></radialGradient></defs>
                <ellipse cx="60" cy="57" rx="55" ry="49" fill="url(#rubyGlow)"/>
                <path d="M53 53 Q22 8 10 25 Q16 50 42 68 Q24 67 18 87 Q47 83 60 69 Q76 88 104 82 Q94 62 77 63 Q106 42 99 18 Q75 24 66 51Z" fill="url(#rubyWing)" stroke="#ffd1da" stroke-width="2"/>
                <path d="M38 62 Q35 39 53 29 L61 13 L69 30 Q88 35 83 61 L72 79 L55 84Z" fill="url(#rubyBody)" stroke="#fff1f2" stroke-width="2"/>
                <path d="M48 40 L39 23 L57 32 M70 32 L87 20 L79 43" fill="#9f1239" stroke="#fecdd3" stroke-width="2"/>
                <path d="M48 53 L57 57 M68 57 L77 53" stroke="#450a16" stroke-width="4" stroke-linecap="round"/><path d="M55 68 Q62 74 70 67" fill="none" stroke="#fff1f2" stroke-width="2"/>
                <path d="M58 82 L48 101 L65 91 L77 103 L72 80" fill="#fb7185" stroke="#fff1f2" stroke-width="1.5"/>
                <path d="M18 16 L21 23 L28 26 L21 29 L18 37 L15 29 L8 26 L15 23Z M99 75 L102 82 L109 85 L102 88 L99 96 L96 88 L89 85 L96 82Z" fill="#fff1f2"/>
            </svg>`;
        }

        if (t.startsWith('xmas_')) {
            const icons = {
                xmas_tree: `
                    <polygon points="60,16 32,56 46,56 26,86 94,86 74,56 88,56" fill="#10b981"/>
                    <rect x="53" y="86" width="14" height="16" rx="2" fill="#92400e"/>
                    <circle cx="60" cy="14" r="5" fill="#facc15"/>
                    <circle cx="48" cy="48" r="3.5" fill="#ef4444"/>
                    <circle cx="70" cy="64" r="3.5" fill="#facc15"/>
                    <circle cx="44" cy="74" r="3.5" fill="#38bdf8"/>
                `,
                xmas_bell: `
                    <path d="M40 68 C40 42, 80 42, 80 68 L86 78 L34 78 Z" fill="#fbbf24"/>
                    <circle cx="60" cy="82" r="6" fill="#f59e0b"/>
                    <path d="M48 36 L60 44 L72 36" stroke="#ef4444" stroke-width="5" fill="none" stroke-linecap="round"/>
                `,
                xmas_candy: `
                    <path d="M52 86 L52 44 A14 14 0 0 1 80 44" stroke="#f8fafc" stroke-width="11" fill="none" stroke-linecap="round"/>
                    <path d="M52 86 L52 44 A14 14 0 0 1 80 44" stroke="#ef4444" stroke-width="11" stroke-dasharray="9 9" fill="none" stroke-linecap="round"/>
                `,
                xmas_gift: `
                    <rect x="34" y="44" width="52" height="44" rx="6" fill="#ef4444"/>
                    <rect x="30" y="36" width="60" height="12" rx="4" fill="#dc2626"/>
                    <rect x="56" y="36" width="8" height="52" fill="#facc15"/>
                    <circle cx="52" cy="30" r="6" fill="#facc15"/>
                    <circle cx="68" cy="30" r="6" fill="#facc15"/>
                `,
                xmas_snowman: `
                    <circle cx="60" cy="72" r="20" fill="#f8fafc"/>
                    <circle cx="60" cy="44" r="14" fill="#f8fafc"/>
                    <polygon points="60,44 74,47 60,50" fill="#f97316"/>
                    <circle cx="55" cy="41" r="2" fill="#0f172a"/>
                    <circle cx="65" cy="41" r="2" fill="#0f172a"/>
                    <rect x="46" y="54" width="28" height="5" rx="2" fill="#ef4444"/>
                `,
                xmas_reindeer: `
                    <circle cx="60" cy="62" r="18" fill="#b45309"/>
                    <circle cx="60" cy="66" r="5" fill="#ef4444"/>
                    <path d="M46 46 L38 26 M42 34 L34 32 M74 46 L82 26 M78 34 L86 32" stroke="#fde68a" stroke-width="3.5" stroke-linecap="round"/>
                    <circle cx="53" cy="57" r="2.5" fill="#0f172a"/>
                    <circle cx="67" cy="57" r="2.5" fill="#0f172a"/>
                `,
                xmas_sleigh: `
                    <path d="M28 78 Q60 88 92 74" stroke="#facc15" stroke-width="4" fill="none" stroke-linecap="round"/>
                    <path d="M34 52 L82 52 L74 72 L40 72 Z" fill="#dc2626"/>
                    <circle cx="48" cy="44" r="7" fill="#34d399"/>
                    <circle cx="64" cy="42" r="8" fill="#fbbf24"/>
                `,
                xmas_wreath: `
                    <circle cx="60" cy="56" r="26" stroke="#10b981" stroke-width="12" fill="none"/>
                    <circle cx="42" cy="42" r="3.5" fill="#ef4444"/>
                    <circle cx="78" cy="44" r="3.5" fill="#ef4444"/>
                    <circle cx="60" cy="82" r="4" fill="#ef4444"/>
                    <polygon points="60,28 50,20 70,20" fill="#facc15"/>
                `,
                xmas_flake: `
                    <g stroke="#7dd3fc" stroke-width="4" stroke-linecap="round">
                        <line x1="60" y1="22" x2="60" y2="90"/>
                        <line x1="26" y1="56" x2="94" y2="56"/>
                        <line x1="36" y1="32" x2="84" y2="80"/>
                        <line x1="84" y1="32" x2="36" y2="80"/>
                    </g>
                    <circle cx="60" cy="56" r="7" fill="#e0f2fe"/>
                `,
                xmas_candle: `
                    <rect x="48" y="48" width="24" height="40" rx="4" fill="#fef3c7"/>
                    <path d="M60 22 C68 32, 68 42, 60 45 C52 42, 52 32, 60 22 Z" fill="#f59e0b"/>
                    <ellipse cx="60" cy="88" rx="22" ry="5" fill="#dc2626"/>
                `,
                xmas_guardian: `
                    <circle cx="60" cy="56" r="34" fill="rgba(250,204,21,0.16)"/>
                    <polygon points="60,18 36,52 48,52 30,82 90,82 72,52 84,52" fill="#059669"/>
                    <polygon points="60,12 64,22 74,22 66,28 69,38 60,32 51,38 54,28 46,22 56,22" fill="#facc15"/>
                `,
                xmas_star: `
                    <circle cx="60" cy="56" r="36" fill="rgba(251,191,36,0.2)"/>
                    <polygon points="60,16 70,42 98,42 75,58 84,86 60,69 36,86 45,58 22,42 50,42" fill="#facc15"/>
                    <circle cx="60" cy="54" r="10" fill="#fef9c3"/>
                `,
                xmas_ornament: `
                    <rect x="53" y="20" width="14" height="10" rx="2" fill="#facc15"/>
                    <circle cx="60" cy="60" r="28" fill="#ef4444" stroke="#fca5a5" stroke-width="2"/>
                    <path d="M34 56 Q60 66 86 56" stroke="#fde047" stroke-width="4" fill="none"/>
                    <circle cx="48" cy="46" r="5" fill="#fecaca" opacity=".6"/>
                `,
                xmas_gingerbread: `
                    <circle cx="60" cy="34" r="14" fill="#b45309"/>
                    <rect x="44" y="47" width="32" height="36" rx="10" fill="#b45309"/>
                    <path d="M30 55 L46 55 M74 55 L90 55" stroke="#b45309" stroke-width="10" stroke-linecap="round"/>
                    <circle cx="55" cy="32" r="2" fill="#fff"/><circle cx="65" cy="32" r="2" fill="#fff"/>
                    <circle cx="60" cy="58" r="3" fill="#ef4444"/><circle cx="60" cy="70" r="3" fill="#10b981"/>
                `,
                xmas_fireplace: `
                    <rect x="26" y="34" width="68" height="58" rx="4" fill="#7f1d1d" stroke="#fca5a5" stroke-width="2"/>
                    <rect x="38" y="48" width="44" height="44" rx="18" fill="#0f172a"/>
                    <path d="M46 86 Q50 62 60 54 Q72 64 74 86 Z" fill="#f97316"/>
                    <path d="M52 86 Q56 70 60 66 Q66 72 68 86 Z" fill="#fde047"/>
                `,
                xmas_mittens: `
                    <rect x="30" y="42" width="24" height="38" rx="12" fill="#dc2626"/>
                    <rect x="66" y="42" width="24" height="38" rx="12" fill="#059669"/>
                    <rect x="28" y="74" width="28" height="10" rx="4" fill="#f8fafc"/>
                    <rect x="64" y="74" width="28" height="10" rx="4" fill="#f8fafc"/>
                `,
                xmas_stocking: `
                    <rect x="44" y="24" width="32" height="12" rx="4" fill="#f8fafc"/>
                    <path d="M48 36 L72 36 L72 72 Q72 88 52 88 L38 88 Q28 88 28 76 Q28 66 44 66 L48 66 Z" fill="#ef4444"/>
                    <circle cx="56" cy="52" r="4" fill="#facc15"/>
                `,
                xmas_nutcracker: `
                    <rect x="42" y="18" width="36" height="18" rx="3" fill="#1e293b"/>
                    <circle cx="60" cy="48" r="14" fill="#fde68a"/>
                    <rect x="44" y="62" width="32" height="28" rx="4" fill="#dc2626"/>
                    <path d="M46 72 L74 72" stroke="#facc15" stroke-width="4"/>
                    <circle cx="55" cy="46" r="2" fill="#0f172a"/><circle cx="65" cy="46" r="2" fill="#0f172a"/>
                `,
                xmas_aurora: `
                    <circle cx="60" cy="55" r="38" fill="#0f172a"/>
                    <path d="M22 66 Q45 30 66 56 T98 40" stroke="#34d399" stroke-width="8" fill="none" opacity=".8"/>
                    <path d="M22 76 Q48 44 70 66 T98 54" stroke="#38bdf8" stroke-width="6" fill="none" opacity=".7"/>
                    <circle cx="40" cy="34" r="2" fill="#fff"/><circle cx="82" cy="30" r="2" fill="#fde047"/>
                `,
                xmas_comet: `
                    <path d="M24 80 Q52 54 78 34" stroke="#38bdf8" stroke-width="10" stroke-linecap="round" opacity=".6"/>
                    <path d="M30 82 Q55 58 78 34" stroke="#fde047" stroke-width="5" stroke-linecap="round"/>
                    <polygon points="80,22 84,32 94,34 84,38 80,48 76,38 66,34 76,32" fill="#fef08a"/>
                `,
                xmas_angel: `
                    <path d="M24 52 Q36 32 54 50 M96 52 Q84 32 66 50" fill="#e0f2fe" stroke="#bae6fd" stroke-width="2"/>
                    <circle cx="60" cy="36" r="10" fill="#fef3c7"/>
                    <ellipse cx="60" cy="22" rx="11" ry="3" fill="none" stroke="#facc15" stroke-width="2.5"/>
                    <polygon points="60,46 42,88 78,88" fill="#f8fafc"/>
                `,
                xmas_crown: `
                    <circle cx="60" cy="56" r="34" fill="rgba(56,189,248,0.18)"/>
                    <polygon points="28,74 34,38 48,54 60,30 72,54 86,38 92,74" fill="#38bdf8" stroke="#e0f2fe" stroke-width="2"/>
                    <circle cx="60" cy="60" r="5" fill="#fde047"/>
                `
            };
            return `<svg viewBox="0 0 120 110" class="w-full h-full">${icons[t] || icons.xmas_tree}</svg>`;
        }

        if (t.startsWith('dragon_')) {
            const dragons = {
                dragon_forest:    { main:'#16a34a', light:'#86efac', dark:'#14532d', glow:'#4ade80', accent:'#d9f99d', wing:'#15803d', detail:'leaf' },
                dragon_fire:      { main:'#ea580c', light:'#fdba74', dark:'#7c2d12', glow:'#fb923c', accent:'#fde047', wing:'#c2410c', detail:'flame' },
                dragon_ocean:     { main:'#0284c7', light:'#7dd3fc', dark:'#0c4a6e', glow:'#38bdf8', accent:'#a5f3fc', wing:'#0369a1', detail:'water' },
                dragon_earth:     { main:'#a16207', light:'#fcd34d', dark:'#422006', glow:'#d97706', accent:'#fef3c7', wing:'#854d0e', detail:'rock' },
                dragon_wind:      { main:'#0d9488', light:'#99f6e4', dark:'#134e4a', glow:'#5eead4', accent:'#e0f2fe', wing:'#0f766e', detail:'wind' },
                dragon_shadow:    { main:'#6d28d9', light:'#c4b5fd', dark:'#2e1065', glow:'#a78bfa', accent:'#f0abfc', wing:'#4c1d95', detail:'shadow' },
                dragon_lightning: { main:'#4f46e5', light:'#a5b4fc', dark:'#1e1b4b', glow:'#818cf8', accent:'#fde047', wing:'#3730a3', detail:'bolt' },
                dragon_ice:       { main:'#0891b2', light:'#cffafe', dark:'#164e63', glow:'#67e8f9', accent:'#ffffff', wing:'#0e7490', detail:'ice' },
                dragon_solar:     { main:'#ca8a04', light:'#fef08a', dark:'#713f12', glow:'#facc15', accent:'#fff7ae', wing:'#a16207', detail:'sun' },
                dragon_void:      { main:'#7e22ce', light:'#e9d5ff', dark:'#3b0764', glow:'#d946ef', accent:'#67e8f9', wing:'#581c87', detail:'cosmos' },
                dragon_celestial: { main:'#2563eb', light:'#bfdbfe', dark:'#172554', glow:'#60a5fa', accent:'#fef08a', wing:'#1d4ed8', detail:'stars' },
                dragon_magma:     { main:'#dc2626', light:'#fca5a5', dark:'#450a0a', glow:'#f97316', accent:'#fde047', wing:'#991b1b', detail:'flame' },
                dragon_storm:     { main:'#0369a1', light:'#bae6fd', dark:'#082f49', glow:'#38bdf8', accent:'#fde047', wing:'#075985', detail:'bolt' },
                dragon_crystal:   { main:'#06b6d4', light:'#cffafe', dark:'#083344', glow:'#22d3ee', accent:'#ffffff', wing:'#0e7490', detail:'ice' },
                dragon_emerald:   { main:'#059669', light:'#6ee7b7', dark:'#022c22', glow:'#34d399', accent:'#fef08a', wing:'#047857', detail:'leaf' },
                dragon_obsidian:  { main:'#334155', light:'#cbd5e1', dark:'#020617', glow:'#94a3b8', accent:'#f43f5e', wing:'#1e293b', detail:'rock' },
                dragon_crimson:   { main:'#be123c', light:'#fda4af', dark:'#4c0519', glow:'#fb7185', accent:'#fde047', wing:'#9f1239', detail:'flame' },
                dragon_frost:     { main:'#0284c7', light:'#e0f2fe', dark:'#0c4a6e', glow:'#7dd3fc', accent:'#ffffff', wing:'#0369a1', detail:'ice' },
                dragon_astral:    { main:'#6366f1', light:'#c7d2fe', dark:'#1e1b4b', glow:'#818cf8', accent:'#f0abfc', wing:'#4338ca', detail:'cosmos' },
                dragon_amber:     { main:'#d97706', light:'#fde68a', dark:'#451a03', glow:'#fbbf24', accent:'#fffbeb', wing:'#b45309', detail:'sun' },
                dragon_nova:      { main:'#9333ea', light:'#f3e8ff', dark:'#3b0764', glow:'#c084fc', accent:'#fde047', wing:'#6b21a8', detail:'stars' }
            };
            const d = dragons[t] || dragons.dragon_forest;
            let aura = '';
            if (d.detail === 'flame') aura = `<path d="M25 76 Q8 58 27 42 Q24 57 39 57 Q31 39 48 24 Q47 48 61 50 Q77 42 72 25 Q96 48 85 70" fill="${d.glow}" opacity=".72"/>`;
            else if (d.detail === 'water') aura = `<path d="M15 82 Q28 70 40 82 T65 82 T95 82 M22 91 Q35 80 48 91 T76 91" fill="none" stroke="${d.accent}" stroke-width="3" stroke-linecap="round" opacity=".8"/>`;
            else if (d.detail === 'leaf') aura = `<path d="M18 38 Q8 18 31 20 Q32 39 18 38 M89 34 Q96 12 72 18 Q73 37 89 34" fill="${d.accent}" opacity=".9"/>`;
            else if (d.detail === 'rock') aura = `<path d="M17 78 L29 59 L37 78 M83 78 L94 55 L103 78" fill="${d.accent}" opacity=".75"/>`;
            else if (d.detail === 'wind') aura = `<path d="M10 42 Q35 22 52 39 T100 34 M12 83 Q37 64 55 79 T104 73" fill="none" stroke="${d.accent}" stroke-width="3" stroke-linecap="round"/>`;
            else if (d.detail === 'shadow') aura = `<path d="M18 25 Q2 54 24 85 M102 24 Q117 55 96 86" fill="none" stroke="${d.accent}" stroke-width="4" opacity=".8"/>`;
            else if (d.detail === 'bolt') aura = `<path d="M20 18 L43 48 L31 48 L48 76 M100 22 L77 49 L89 49 L72 78" fill="none" stroke="${d.accent}" stroke-width="5" stroke-linejoin="round"/>`;
            else if (d.detail === 'ice') aura = `<g stroke="${d.accent}" stroke-width="3" stroke-linecap="round"><path d="M18 24 L30 42 M30 24 L18 42 M91 68 L103 86 M103 68 L91 86"/></g>`;
            else if (d.detail === 'sun') aura = `<circle cx="60" cy="54" r="42" fill="none" stroke="${d.accent}" stroke-width="2" stroke-dasharray="4 6"/>`;
            else if (d.detail === 'cosmos') aura = `<g fill="${d.accent}"><circle cx="19" cy="28" r="3"/><circle cx="99" cy="35" r="2.5"/><circle cx="20" cy="82" r="2"/><circle cx="99" cy="82" r="3"/></g>`;
            else aura = `<g fill="${d.accent}"><path d="M20 28 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3z"/><path d="M98 66 l2 6 6 2 -6 2 -2 6 -2 -6 -6 -2 6 -2z"/></g>`;

            return `
                <svg viewBox="0 0 120 110" class="w-full h-full" role="img" aria-label="Dragón elemental">
                    <defs>
                        <radialGradient id="dragonGlow-${t}-${card.id}" cx="50%" cy="48%" r="60%">
                            <stop offset="0%" stop-color="${d.glow}" stop-opacity=".42"/>
                            <stop offset="100%" stop-color="${d.glow}" stop-opacity="0"/>
                        </radialGradient>
                        <linearGradient id="dragonBody-${t}-${card.id}" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stop-color="${d.light}"/>
                            <stop offset="55%" stop-color="${d.main}"/>
                            <stop offset="100%" stop-color="${d.dark}"/>
                        </linearGradient>
                    </defs>
                    <circle cx="60" cy="55" r="51" fill="url(#dragonGlow-${t}-${card.id})"/>
                    ${aura}
                    <path d="M47 54 Q25 17 10 29 Q12 55 34 75 Q39 63 53 68 Z" fill="${d.wing}" stroke="${d.light}" stroke-width="2.2" stroke-linejoin="round"/>
                    <path d="M73 54 Q95 17 110 29 Q108 55 86 75 Q81 63 67 68 Z" fill="${d.wing}" stroke="${d.light}" stroke-width="2.2" stroke-linejoin="round"/>
                    <path d="M42 57 L20 39 L34 66 M78 57 L100 39 L86 66" fill="none" stroke="${d.light}" stroke-width="2" opacity=".85"/>
                    <path d="M72 76 Q96 91 91 101 Q79 100 73 91" fill="none" stroke="${d.main}" stroke-width="8" stroke-linecap="round"/>
                    <path d="M88 96 L103 91 L96 105 Z" fill="${d.accent}" stroke="${d.dark}" stroke-width="1.5"/>
                    <ellipse cx="60" cy="72" rx="24" ry="25" fill="url(#dragonBody-${t}-${card.id})" stroke="${d.light}" stroke-width="2"/>
                    <ellipse cx="60" cy="79" rx="13" ry="14" fill="${d.accent}" opacity=".78"/>
                    <path d="M45 61 Q43 44 52 38 L69 38 Q78 47 75 63" fill="${d.main}" stroke="${d.light}" stroke-width="2"/>
                    <path d="M46 37 L38 18 L55 29 M74 37 L82 18 L65 29" fill="${d.dark}" stroke="${d.light}" stroke-width="2" stroke-linejoin="round"/>
                    <path d="M43 44 Q60 27 77 44 L74 58 Q60 69 46 58 Z" fill="url(#dragonBody-${t}-${card.id})" stroke="${d.light}" stroke-width="2"/>
                    <ellipse cx="60" cy="57" rx="13" ry="8" fill="${d.light}" opacity=".9"/>
                    <ellipse cx="51" cy="46" rx="3.8" ry="5" fill="${d.accent}"/>
                    <ellipse cx="69" cy="46" rx="3.8" ry="5" fill="${d.accent}"/>
                    <ellipse cx="51" cy="47" rx="1.5" ry="3" fill="#111827"/>
                    <ellipse cx="69" cy="47" rx="1.5" ry="3" fill="#111827"/>
                    <path d="M55 59 Q60 63 65 59" fill="none" stroke="${d.dark}" stroke-width="2" stroke-linecap="round"/>
                    <path d="M48 35 L43 24 L54 31 M72 35 L77 24 L66 31" fill="${d.accent}" stroke="${d.dark}" stroke-width="1.5"/>
                    <path d="M56 30 L60 20 L64 30" fill="${d.glow}" stroke="${d.light}" stroke-width="1.5"/>
                    <path d="M43 88 L39 94 M53 94 L51 100 M67 94 L69 100 M77 88 L81 94" stroke="${d.accent}" stroke-width="3" stroke-linecap="round"/>
                    <circle cx="60" cy="73" r="3" fill="${d.light}" opacity=".9"/>
                </svg>
            `;
        }

        if (card.expansion === 'pocket_beasts') {
            const palettes = {
                'Bosque':['#16a34a','#86efac','#14532d','#bef264'], 'Fuego':['#ea580c','#fdba74','#7c2d12','#fde047'],
                'Agua':['#0284c7','#7dd3fc','#0c4a6e','#a5f3fc'], 'Tierra':['#a16207','#fcd34d','#422006','#d6d3d1'],
                'Viento':['#0d9488','#99f6e4','#134e4a','#e0f2fe'], 'Sombra':['#6d28d9','#c4b5fd','#2e1065','#f0abfc'],
                'Eléctrico':['#4f46e5','#a5b4fc','#1e1b4b','#fde047'], 'Hielo':['#0891b2','#cffafe','#164e63','#ffffff'],
                'Luz':['#ca8a04','#fef08a','#713f12','#fff7ae'], 'Acero':['#475569','#cbd5e1','#0f172a','#38bdf8'],
                'Astral':['#6366f1','#c7d2fe','#1e1b4b','#f0abfc'], 'Solar':['#d97706','#fde68a','#78350f','#fb923c']
            };
            const c = palettes[card.element] || palettes['Bosque'];
            const seed = Number((card.id.match(/(\d+)/) || [0, 1])[1]);
            const ear = seed % 4, wing = seed % 3, horn = seed % 5, tail = seed % 4;
            const ears = [
                `<path d="M43 42 L29 17 L52 31 Z M77 42 L91 17 L68 31 Z" fill="${c[1]}" stroke="${c[2]}" stroke-width="2"/>`,
                `<path d="M42 39 Q22 8 38 15 L56 34 M78 39 Q98 8 82 15 L64 34" fill="${c[1]}" stroke="${c[2]}" stroke-width="3"/>`,
                `<path d="M44 37 L48 12 L59 31 L72 12 L76 37" fill="${c[1]}" stroke="${c[2]}" stroke-width="2"/>`,
                `<path d="M39 39 Q22 25 30 12 Q47 17 51 35 M81 39 Q98 25 90 12 Q73 17 69 35" fill="${c[1]}" stroke="${c[2]}" stroke-width="2"/>`
            ][ear];
            const wings = wing === 0
                ? `<path d="M43 59 Q12 24 13 62 Q18 82 43 77 M77 59 Q108 24 107 62 Q102 82 77 77" fill="${c[0]}" stroke="${c[1]}" stroke-width="2"/>`
                : wing === 1
                    ? `<path d="M42 61 L16 39 L25 72 L42 80 M78 61 L104 39 L95 72 L78 80" fill="${c[0]}" stroke="${c[1]}" stroke-width="2"/>`
                    : `<path d="M43 61 Q22 35 12 48 Q20 78 44 81 M77 61 Q98 35 108 48 Q100 78 76 81" fill="${c[0]}" stroke="${c[1]}" stroke-width="2"/>`;
            const horns = horn % 2
                ? `<path d="M48 35 L43 19 L55 30 M72 35 L77 19 L65 30" stroke="${c[3]}" stroke-width="5" fill="none" stroke-linecap="round"/>`
                : `<path d="M48 34 L54 15 L60 31 L66 15 L72 34" fill="${c[3]}" stroke="${c[2]}" stroke-width="1.5"/>`;
            const tails = [
                `<path d="M76 78 Q100 88 94 101 L108 94" fill="none" stroke="${c[0]}" stroke-width="7" stroke-linecap="round"/>`,
                `<path d="M75 78 Q101 85 99 99" fill="none" stroke="${c[0]}" stroke-width="8" stroke-linecap="round"/><path d="M92 96 L108 90 L102 106 Z" fill="${c[3]}"/>`,
                `<path d="M75 78 Q96 94 86 103" fill="none" stroke="${c[0]}" stroke-width="8" stroke-linecap="round"/><circle cx="86" cy="101" r="5" fill="${c[3]}"/>`,
                `<path d="M76 78 Q99 85 104 76" fill="none" stroke="${c[0]}" stroke-width="8" stroke-linecap="round"/>`
            ][tail];
            return `<svg viewBox="0 0 120 110" class="w-full h-full" role="img" aria-label="${card.name}">
                <defs><radialGradient id="beastGlow-${card.id}"><stop stop-color="${c[1]}" stop-opacity=".55"/><stop offset="1" stop-color="${c[1]}" stop-opacity="0"/></radialGradient><linearGradient id="beastBody-${card.id}" x2="0.8" y2="1"><stop stop-color="${c[1]}"/><stop offset=".6" stop-color="${c[0]}"/><stop offset="1" stop-color="${c[2]}"/></linearGradient></defs>
                <circle cx="60" cy="55" r="51" fill="url(#beastGlow-${card.id})"/>${wings}${tails}${ears}${horns}
                <ellipse cx="60" cy="69" rx="25" ry="27" fill="url(#beastBody-${card.id})" stroke="${c[1]}" stroke-width="2"/>
                <ellipse cx="60" cy="78" rx="13" ry="14" fill="${c[3]}" opacity=".72"/>
                <ellipse cx="60" cy="47" rx="22" ry="20" fill="url(#beastBody-${card.id})" stroke="${c[1]}" stroke-width="2"/>
                <ellipse cx="50" cy="48" rx="4" ry="5" fill="#fff"/><ellipse cx="70" cy="48" rx="4" ry="5" fill="#fff"/><circle cx="51" cy="49" r="2.5" fill="#111827"/><circle cx="71" cy="49" r="2.5" fill="#111827"/>
                <ellipse cx="60" cy="59" rx="9" ry="5" fill="${c[1]}"/><path d="M54 62 Q60 68 66 62" stroke="${c[2]}" stroke-width="2" fill="none" stroke-linecap="round"/>
                <path d="M43 87 L38 96 M53 91 L51 99 M67 91 L69 99 M77 87 L82 96" stroke="${c[3]}" stroke-width="3" stroke-linecap="round"/>
                <circle cx="60" cy="72" r="3" fill="${c[1]}"/></svg>`;
        }

        const fighterPalettes = {
            aura_striker:['#7c3aed','#c4b5fd','#312e81','#facc15'], wind_monk:['#0891b2','#a5f3fc','#164e63','#e0f2fe'],
            steel_guard:['#64748b','#cbd5e1','#1e293b','#38bdf8'], solar_fighter:['#ca8a04','#fde68a','#713f12','#fb923c'],
            void_fighter:['#6d28d9','#d8b4fe','#2e1065','#f0abfc'], quantum_fighter:['#2563eb','#93c5fd','#172554','#22d3ee'],
            astral_fighter:['#9333ea','#e9d5ff','#3b0764','#f0abfc'], golden_aura_kairo:['#d97706','#fef3c7','#78350f','#fde047'],
            silver_instinct_kairo:['#64748b','#f1f5f9','#1e293b','#67e8f9'], multiverse_zenon:['#7e22ce','#e9d5ff','#2e1065','#38bdf8'],
            flame_monk:['#dc2626','#fca5a5','#450a0a','#fb923c'], frost_blade:['#0284c7','#bae6fd','#082f49','#e0f2fe'],
            thunder_fist:['#4f46e5','#c7d2fe','#1e1b4b','#fde047'], shadow_ninja:['#334155','#cbd5e1','#020617','#f43f5e']
        };
        const f = fighterPalettes[t] || fighterPalettes.aura_striker;
        const n = Number((card.id.match(/(\d+)/) || [0, 1])[1]);
        const hair = n % 4;
        const weapon = n % 3;
        const hairShape = [
            `<path d="M39 43 Q32 12 53 20 L60 11 L67 21 Q91 12 81 46 L73 34 L62 39 L51 32 Z" fill="${f[3]}" stroke="${f[2]}" stroke-width="2"/>`,
            `<path d="M39 43 Q35 13 60 18 Q86 13 81 43 L72 32 L60 36 L48 32 Z" fill="${f[1]}" stroke="${f[2]}" stroke-width="2"/>`,
            `<path d="M39 42 L31 20 L50 29 L59 12 L68 29 L89 19 L80 45 Z" fill="${f[3]}" stroke="${f[2]}" stroke-width="2"/>`,
            `<path d="M39 43 Q29 24 43 15 L57 26 L72 12 Q91 25 81 45 L72 33 L49 35 Z" fill="${f[0]}" stroke="${f[1]}" stroke-width="2"/>`
        ][hair];
        const weaponShape = weapon === 0
            ? `<path d="M88 42 L104 14 L98 48 L106 58 L92 55 Z" fill="${f[3]}" stroke="#fff" stroke-width="1.5"/>`
            : weapon === 1
                ? `<path d="M88 25 L103 40 L88 55 L73 40 Z" fill="${f[3]}" stroke="#fff" stroke-width="1.5"/><path d="M88 40 L108 70" stroke="${f[1]}" stroke-width="4"/>`
                : `<path d="M91 18 L98 34 L114 41 L98 48 L91 64 L84 48 L68 41 L84 34 Z" fill="${f[3]}" stroke="#fff" stroke-width="1.5"/>`;
        return `<svg viewBox="0 0 120 110" class="w-full h-full" role="img" aria-label="${card.name}">
            <defs><radialGradient id="fighterAura-${card.id}"><stop stop-color="${f[3]}" stop-opacity=".55"/><stop offset="1" stop-color="${f[3]}" stop-opacity="0"/></radialGradient><linearGradient id="fighterArmor-${card.id}" x2="1" y2="1"><stop stop-color="${f[1]}"/><stop offset=".55" stop-color="${f[0]}"/><stop offset="1" stop-color="${f[2]}"/></linearGradient></defs>
            <circle cx="60" cy="54" r="50" fill="url(#fighterAura-${card.id})"/><path d="M18 83 Q4 48 29 28 M102 83 Q116 48 91 28" fill="none" stroke="${f[3]}" stroke-width="3" opacity=".8"/>
            ${weaponShape}<path d="M39 62 L20 78 L34 88 L48 75 M81 62 L94 76 L83 87 L70 75" fill="${f[0]}" stroke="${f[1]}" stroke-width="2"/>
            <path d="M42 62 L34 91 L60 104 L86 91 L78 62 Q60 50 42 62" fill="url(#fighterArmor-${card.id})" stroke="${f[1]}" stroke-width="2"/>
            <path d="M48 67 L60 80 L72 67 L69 94 L60 99 L51 94 Z" fill="${f[3]}" opacity=".85"/>
            <path d="M43 38 Q43 22 60 21 Q77 22 77 38 L74 57 Q60 69 46 57 Z" fill="#f1c7a5" stroke="${f[2]}" stroke-width="2"/>
            ${hairShape}<path d="M46 46 L55 46 M65 46 L74 46" stroke="${f[2]}" stroke-width="3" stroke-linecap="round"/><circle cx="51" cy="48" r="2" fill="#111827"/><circle cx="69" cy="48" r="2" fill="#111827"/>
            <path d="M55 57 Q60 61 65 57" fill="none" stroke="#7c2d12" stroke-width="1.8" stroke-linecap="round"/>
            <path d="M44 65 L60 74 L76 65" fill="none" stroke="${f[3]}" stroke-width="3"/><circle cx="60" cy="77" r="5" fill="${f[1]}" stroke="${f[3]}" stroke-width="2"/>
            <path d="M32 92 L22 101 M88 92 L98 101" stroke="${f[1]}" stroke-width="4" stroke-linecap="round"/></svg>`;
    }

    const artworkExport = Object.freeze({
        renderCardIllustrationSVG
    });

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = artworkExport;
    } else {
        root.__SANTI_TCG_MODULES__ = root.__SANTI_TCG_MODULES__ || {};
        root.__SANTI_TCG_MODULES__.artwork = artworkExport;
    }
})(typeof globalThis !== 'undefined' ? globalThis : this);
