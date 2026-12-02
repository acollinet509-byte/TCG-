(function initCatalogModule(root) {
    'use strict';

    const INITIAL_BALANCE = 25.00;
    const SELL_RATE = 0.60;
    const MAX_PACKS_PER_PURCHASE = 20;
    const DAILY_REWARDS = Object.freeze([10, 15, 20, 25, 30, 40, 50]);

    const PACK_PRICES = Object.freeze({
        christmas: 6.00,
        pocket_beasts: 5.00,
        dragon_kingdom: 8.00,
        aura_fighters: 5.50
    });

    const EXPANSION_LABELS = Object.freeze({
        christmas: '🎄 Especial Navidad',
        pocket_beasts: 'Pocket Beasts',
        dragon_kingdom: '🐉 Dragon Kingdom',
        aura_fighters: 'Aura Fighters'
    });

    const RARITY_LABELS = Object.freeze({
        common: 'Común',
        uncommon: 'Poco Común',
        rare: 'Rara',
        epic: 'Épica',
        ultra_rare: 'Ultra Rara',
        legendary: 'Legendaria',
        top10: 'TOP 10',
        unique: 'ÚNICA • 1/1000'
    });

    const RARITY_PACK_FREQUENCY = Object.freeze({
        uncommon: 4,
        rare: 12,
        epic: 40,
        ultra_rare: 200,
        legendary: 500,
        top10: 700
    });

    const ULTRA_RARE_300_IDS = Object.freeze(['af-41', 'af-42']);

    const RAW_CARDS = [
        // Especial Navidad (12) — Sobre $6.00
        { id: 'xm-01', expansion: 'christmas', name: 'Pino Nevada Dorada', element: 'Invierno', rarity: 'common', price: 1.40, artType: 'xmas_tree' },
        { id: 'xm-02', expansion: 'christmas', name: 'Campana Escarcha', element: 'Invierno', rarity: 'common', price: 1.50, artType: 'xmas_bell' },
        { id: 'xm-03', expansion: 'christmas', name: 'Bastón Caramelo', element: 'Dulce', rarity: 'uncommon', price: 2.80, artType: 'xmas_candy' },
        { id: 'xm-04', expansion: 'christmas', name: 'Regalo Cinta Rubí', element: 'Festivo', rarity: 'uncommon', price: 3.10, artType: 'xmas_gift' },
        { id: 'xm-05', expansion: 'christmas', name: 'Muñeco Nieve Astral', element: 'Hielo', rarity: 'rare', price: 6.50, artType: 'xmas_snowman' },
        { id: 'xm-06', expansion: 'christmas', name: 'Reno Luz Polar', element: 'Aurora', rarity: 'rare', price: 7.50, artType: 'xmas_reindeer' },
        { id: 'xm-07', expansion: 'christmas', name: 'Trineo Estrellas', element: 'Cielo', rarity: 'epic', price: 16.00, artType: 'xmas_sleigh' },
        { id: 'xm-08', expansion: 'christmas', name: 'Corona Acebo Real', element: 'Bosque', rarity: 'epic', price: 18.00, artType: 'xmas_wreath' },
        { id: 'xm-09', expansion: 'christmas', name: 'Copo Cristal Boreal', element: 'Hielo', rarity: 'ultra_rare', price: 68.00, artType: 'xmas_flake' },
        { id: 'xm-10', expansion: 'christmas', name: 'Vela Llama Áurea', element: 'Luz', rarity: 'ultra_rare', price: 74.00, artType: 'xmas_candle' },
        { id: 'xm-11', expansion: 'christmas', name: 'Guardián Nochebuena', element: 'Invierno Legendario', rarity: 'legendary', price: 185.00, artType: 'xmas_guardian' },
        { id: 'xm-12', expansion: 'christmas', name: 'Estrella de Belén Suprema', element: 'Astro Legendario', rarity: 'legendary', price: 210.00, artType: 'xmas_star' },

        // Pocket Beasts (40) — Sobre $5.00
        { id: 'pb-01', expansion: 'pocket_beasts', name: 'Brotis Hoja', element: 'Bosque', rarity: 'common', price: 1.15, artType: 'sprout_beast' },
        { id: 'pb-02', expansion: 'pocket_beasts', name: 'Chispita Brasa', element: 'Fuego', rarity: 'common', price: 1.20, artType: 'ember_beast' },
        { id: 'pb-03', expansion: 'pocket_beasts', name: 'Gotita Marea', element: 'Agua', rarity: 'common', price: 1.15, artType: 'tide_beast' },
        { id: 'pb-04', expansion: 'pocket_beasts', name: 'Rocoso Piedra', element: 'Tierra', rarity: 'common', price: 1.25, artType: 'stone_beast' },
        { id: 'pb-05', expansion: 'pocket_beasts', name: 'Brisita Viento', element: 'Viento', rarity: 'common', price: 1.25, artType: 'gale_beast' },
        { id: 'pb-06', expansion: 'pocket_beasts', name: 'Musgoro Silvestre', element: 'Bosque', rarity: 'uncommon', price: 2.10, artType: 'sprout_beast' },
        { id: 'pb-07', expansion: 'pocket_beasts', name: 'Ascuador Ígneo', element: 'Fuego', rarity: 'uncommon', price: 2.30, artType: 'ember_beast' },
        { id: 'pb-08', expansion: 'pocket_beasts', name: 'Coralino Azul', element: 'Agua', rarity: 'uncommon', price: 2.20, artType: 'tide_beast' },
        { id: 'pb-09', expansion: 'pocket_beasts', name: 'Granitón Firme', element: 'Tierra', rarity: 'uncommon', price: 2.40, artType: 'stone_beast' },
        { id: 'pb-10', expansion: 'pocket_beasts', name: 'Ciclón Ágil', element: 'Viento', rarity: 'uncommon', price: 2.30, artType: 'gale_beast' },
        { id: 'pb-11', expansion: 'pocket_beasts', name: 'Esporón Nocturno', element: 'Sombra', rarity: 'uncommon', price: 2.45, artType: 'shadow_beast' },
        { id: 'pb-12', expansion: 'pocket_beasts', name: 'Centella Rayo', element: 'Eléctrico', rarity: 'rare', price: 5.00, artType: 'volt_beast' },
        { id: 'pb-13', expansion: 'pocket_beasts', name: 'Escarchón Glaciar', element: 'Hielo', rarity: 'rare', price: 5.30, artType: 'frost_beast' },
        { id: 'pb-14', expansion: 'pocket_beasts', name: 'Silvano Ancestral', element: 'Bosque', rarity: 'rare', price: 5.40, artType: 'sprout_beast' },
        { id: 'pb-15', expansion: 'pocket_beasts', name: 'Magmarón Forja', element: 'Fuego', rarity: 'rare', price: 5.60, artType: 'ember_beast' },
        { id: 'pb-16', expansion: 'pocket_beasts', name: 'Abisal Profundo', element: 'Agua', rarity: 'rare', price: 5.50, artType: 'tide_beast' },
        { id: 'pb-17', expansion: 'pocket_beasts', name: 'Basaltor Coloso', element: 'Tierra', rarity: 'rare', price: 5.80, artType: 'stone_beast' },
        { id: 'pb-18', expansion: 'pocket_beasts', name: 'Umbrío Espectral', element: 'Sombra', rarity: 'epic', price: 13.00, artType: 'shadow_beast' },
        { id: 'pb-19', expansion: 'pocket_beasts', name: 'Voltaris Tormenta', element: 'Eléctrico', rarity: 'epic', price: 14.00, artType: 'volt_beast' },
        { id: 'pb-20', expansion: 'pocket_beasts', name: 'Glaciaris Corona', element: 'Hielo', rarity: 'epic', price: 14.50, artType: 'frost_beast' },
        { id: 'pb-21', expansion: 'pocket_beasts', name: 'Draco Selva Real', element: 'Bosque', rarity: 'top10', price: 155.00, artType: 'dragon_forest' },
        { id: 'pb-22', expansion: 'pocket_beasts', name: 'Ignis Sol Naciente', element: 'Fuego', rarity: 'ultra_rare', price: 56.00, artType: 'dragon_fire' },
        { id: 'pb-23', expansion: 'pocket_beasts', name: 'Leviatán Océano', element: 'Agua', rarity: 'top10', price: 165.00, artType: 'dragon_ocean' },
        { id: 'pb-24', expansion: 'pocket_beasts', name: 'Titán Tectónico', element: 'Tierra', rarity: 'ultra_rare', price: 62.00, artType: 'dragon_earth' },
        { id: 'pb-25', expansion: 'pocket_beasts', name: 'Zéfiro Huracán', element: 'Viento', rarity: 'ultra_rare', price: 60.00, artType: 'dragon_wind' },
        { id: 'pb-26', expansion: 'pocket_beasts', name: 'Nyxor Eclipse', element: 'Sombra', rarity: 'top10', price: 175.00, artType: 'dragon_shadow' },
        { id: 'pb-27', expansion: 'pocket_beasts', name: 'Ráiden Cénit', element: 'Eléctrico', rarity: 'top10', price: 185.00, artType: 'dragon_lightning' },
        { id: 'pb-28', expansion: 'pocket_beasts', name: 'Boreal Cristal', element: 'Hielo', rarity: 'top10', price: 195.00, artType: 'dragon_ice' },
        { id: 'pb-29', expansion: 'pocket_beasts', name: 'Sylphid Brisa Astral', element: 'Viento', rarity: 'rare', price: 5.50, artType: 'gale_beast' },
        { id: 'pb-30', expansion: 'pocket_beasts', name: 'Cinderel Brasas', element: 'Fuego', rarity: 'uncommon', price: 2.35, artType: 'ember_beast' },
        { id: 'pb-31', expansion: 'pocket_beasts', name: 'Hydronis Marea Alta', element: 'Agua', rarity: 'epic', price: 14.00, artType: 'tide_beast' },
        { id: 'pb-32', expansion: 'pocket_beasts', name: 'Terrakion Monte', element: 'Tierra', rarity: 'epic', price: 15.00, artType: 'stone_beast' },
        { id: 'pb-33', expansion: 'pocket_beasts', name: 'Lumina Aurora', element: 'Luz', rarity: 'rare', price: 6.00, artType: 'volt_beast' },
        { id: 'pb-34', expansion: 'pocket_beasts', name: 'Vespera Crepúsculo', element: 'Sombra', rarity: 'rare', price: 5.80, artType: 'shadow_beast' },
        { id: 'pb-35', expansion: 'pocket_beasts', name: 'Gromor Trueno', element: 'Eléctrico', rarity: 'uncommon', price: 2.50, artType: 'volt_beast' },
        { id: 'pb-36', expansion: 'pocket_beasts', name: 'Krysos Diamante', element: 'Hielo', rarity: 'epic', price: 15.50, artType: 'frost_beast' },
        { id: 'pb-37', expansion: 'pocket_beasts', name: 'Arboris Raíz Eterna', element: 'Bosque', rarity: 'epic', price: 14.50, artType: 'sprout_beast' },
        { id: 'pb-38', expansion: 'pocket_beasts', name: 'Solarius Bestia Legendaria', element: 'Solar Legendario', rarity: 'legendary', price: 148.00, artType: 'dragon_solar' },
        { id: 'pb-39', expansion: 'pocket_beasts', name: 'Aetheris Bestia Legendaria', element: 'Éter Legendario', rarity: 'legendary', price: 160.00, artType: 'dragon_void' },
        { id: 'pb-40', expansion: 'pocket_beasts', name: 'Caelum Bestia Legendaria', element: 'Cielo Legendario', rarity: 'legendary', price: 175.00, artType: 'dragon_celestial' },

        // Dragon Kingdom (11) — Set especial ($8.00/sobre)
        { id: 'dk-01', expansion: 'dragon_kingdom', name: 'Draco Selva Real', element: 'Bosque', rarity: 'rare', price: 2.00, artType: 'dragon_forest' },
        { id: 'dk-02', expansion: 'dragon_kingdom', name: 'Ignis Sol Naciente', element: 'Fuego', rarity: 'rare', price: 2.20, artType: 'dragon_fire' },
        { id: 'dk-03', expansion: 'dragon_kingdom', name: 'Leviatán Océano', element: 'Agua', rarity: 'epic', price: 7.50, artType: 'dragon_ocean' },
        { id: 'dk-04', expansion: 'dragon_kingdom', name: 'Titán Tectónico', element: 'Tierra', rarity: 'epic', price: 8.50, artType: 'dragon_earth' },
        { id: 'dk-05', expansion: 'dragon_kingdom', name: 'Zéfiro Huracán', element: 'Viento', rarity: 'epic', price: 9.50, artType: 'dragon_wind' },
        { id: 'dk-06', expansion: 'dragon_kingdom', name: 'Nyxor Eclipse', element: 'Sombra', rarity: 'ultra_rare', price: 42.00, artType: 'dragon_shadow' },
        { id: 'dk-07', expansion: 'dragon_kingdom', name: 'Ráiden Cénit', element: 'Eléctrico', rarity: 'ultra_rare', price: 48.00, artType: 'dragon_lightning' },
        { id: 'dk-08', expansion: 'dragon_kingdom', name: 'Boreal Cristal', element: 'Hielo', rarity: 'ultra_rare', price: 45.00, artType: 'dragon_ice' },
        { id: 'dk-09', expansion: 'dragon_kingdom', name: 'Solarius Dragón Solar', element: 'Solar Legendario', rarity: 'legendary', price: 165.00, artType: 'dragon_solar' },
        { id: 'dk-10', expansion: 'dragon_kingdom', name: 'Aetheris Dragón del Vacío', element: 'Éter Legendario', rarity: 'legendary', price: 185.00, artType: 'dragon_void' },
        { id: 'dk-11', expansion: 'dragon_kingdom', name: 'Caelum Dragón Celestial', element: 'Cielo Legendario', rarity: 'legendary', price: 210.00, artType: 'dragon_celestial' },

        // Aura Fighters (42) — Sobre $5.50
        { id: 'af-01', expansion: 'aura_fighters', name: 'Kael Puño Chispa', element: 'Aura', rarity: 'common', price: 1.25, artType: 'aura_striker' },
        { id: 'af-02', expansion: 'aura_fighters', name: 'Lyra Paso Veloz', element: 'Viento', rarity: 'common', price: 1.25, artType: 'wind_monk' },
        { id: 'af-03', expansion: 'aura_fighters', name: 'Dante Guardia Férrea', element: 'Acero', rarity: 'common', price: 1.30, artType: 'steel_guard' },
        { id: 'af-04', expansion: 'aura_fighters', name: 'Sora Pulso Solar', element: 'Solar', rarity: 'common', price: 1.30, artType: 'solar_fighter' },
        { id: 'af-05', expansion: 'aura_fighters', name: 'Zarek Sombra Ágil', element: 'Vacío', rarity: 'common', price: 1.35, artType: 'void_fighter' },
        { id: 'af-06', expansion: 'aura_fighters', name: 'Renzo Llama Marcial', element: 'Solar', rarity: 'uncommon', price: 2.30, artType: 'solar_fighter' },
        { id: 'af-07', expansion: 'aura_fighters', name: 'Mina Ráfaga Celeste', element: 'Viento', rarity: 'uncommon', price: 2.30, artType: 'wind_monk' },
        { id: 'af-08', expansion: 'aura_fighters', name: 'Bram Coraza Titán', element: 'Acero', rarity: 'uncommon', price: 2.50, artType: 'steel_guard' },
        { id: 'af-09', expansion: 'aura_fighters', name: 'Talia Onda Aura', element: 'Aura', rarity: 'uncommon', price: 2.60, artType: 'aura_striker' },
        { id: 'af-10', expansion: 'aura_fighters', name: 'Kuro Filo Umbral', element: 'Vacío', rarity: 'uncommon', price: 2.70, artType: 'void_fighter' },
        { id: 'af-11', expansion: 'aura_fighters', name: 'Vex Pulso Cuántico', element: 'Cuántico', rarity: 'uncommon', price: 2.80, artType: 'quantum_fighter' },
        { id: 'af-12', expansion: 'aura_fighters', name: 'Orion Impacto Astral', element: 'Astral', rarity: 'rare', price: 5.50, artType: 'astral_fighter' },
        { id: 'af-13', expansion: 'aura_fighters', name: 'Nova Destello Ígneo', element: 'Solar', rarity: 'rare', price: 5.80, artType: 'solar_fighter' },
        { id: 'af-14', expansion: 'aura_fighters', name: 'Ryuho Maestro Zen', element: 'Aura', rarity: 'rare', price: 6.00, artType: 'aura_striker' },
        { id: 'af-15', expansion: 'aura_fighters', name: 'Aegis Bastión Cobalto', element: 'Acero', rarity: 'rare', price: 6.20, artType: 'steel_guard' },
        { id: 'af-16', expansion: 'aura_fighters', name: 'Zephyrus Viento Cortante', element: 'Viento', rarity: 'rare', price: 5.90, artType: 'wind_monk' },
        { id: 'af-17', expansion: 'aura_fighters', name: 'Nihil Espectro Veloz', element: 'Vacío', rarity: 'rare', price: 6.50, artType: 'void_fighter' },
        { id: 'af-18', expansion: 'aura_fighters', name: 'Quantis Fractura', element: 'Cuántico', rarity: 'epic', price: 14.00, artType: 'quantum_fighter' },
        { id: 'af-19', expansion: 'aura_fighters', name: 'Astraea Cometa', element: 'Astral', rarity: 'epic', price: 15.00, artType: 'astral_fighter' },
        { id: 'af-20', expansion: 'aura_fighters', name: 'Helios Llama Dorada', element: 'Solar', rarity: 'epic', price: 15.50, artType: 'solar_fighter' },
        { id: 'af-21', expansion: 'aura_fighters', name: 'Kairo Instinto Supremo', element: 'Aura', rarity: 'top10', price: 170.00, artType: 'golden_aura_kairo' },
        { id: 'af-22', expansion: 'aura_fighters', name: 'Valen Soberano Estelar', element: 'Astral', rarity: 'top10', price: 185.00, artType: 'silver_instinct_kairo' },
        { id: 'af-23', expansion: 'aura_fighters', name: 'Erebos Señor del Vacío', element: 'Vacío', rarity: 'top10', price: 195.00, artType: 'multiverse_zenon' },
        { id: 'af-24', expansion: 'aura_fighters', name: 'Chronos Pulso Temporal', element: 'Cuántico', rarity: 'top10', price: 210.00, artType: 'silver_instinct_kairo' },
        { id: 'af-25', expansion: 'aura_fighters', name: 'Sol Invictus Marcial', element: 'Solar', rarity: 'ultra_rare', price: 64.00, artType: 'solar_fighter' },
        { id: 'af-26', expansion: 'aura_fighters', name: 'Sable Diamante', element: 'Acero', rarity: 'ultra_rare', price: 60.00, artType: 'steel_guard' },
        { id: 'af-27', expansion: 'aura_fighters', name: 'Tempest Viento Divino', element: 'Viento', rarity: 'ultra_rare', price: 62.00, artType: 'wind_monk' },
        { id: 'af-28', expansion: 'aura_fighters', name: 'Omega Núcleo de Aura', element: 'Aura', rarity: 'top10', price: 230.00, artType: 'multiverse_zenon' },
        { id: 'af-29', expansion: 'aura_fighters', name: 'Lumen Puño Radiante', element: 'Solar', rarity: 'rare', price: 6.10, artType: 'solar_fighter' },
        { id: 'af-30', expansion: 'aura_fighters', name: 'Kenshi Hoja Serena', element: 'Viento', rarity: 'uncommon', price: 2.65, artType: 'wind_monk' },
        { id: 'af-31', expansion: 'aura_fighters', name: 'Vortek Ondas de Choque', element: 'Cuántico', rarity: 'rare', price: 6.60, artType: 'quantum_fighter' },
        { id: 'af-32', expansion: 'aura_fighters', name: 'Galaxio Nebulosa', element: 'Astral', rarity: 'epic', price: 16.00, artType: 'astral_fighter' },
        { id: 'af-33', expansion: 'aura_fighters', name: 'Bastión Adamantio', element: 'Acero', rarity: 'epic', price: 15.50, artType: 'steel_guard' },
        { id: 'af-34', expansion: 'aura_fighters', name: 'Umbralisa Sombra Pura', element: 'Vacío', rarity: 'epic', price: 17.00, artType: 'void_fighter' },
        { id: 'af-35', expansion: 'aura_fighters', name: 'Zanpak Espíritu', element: 'Aura', rarity: 'rare', price: 6.40, artType: 'aura_striker' },
        { id: 'af-36', expansion: 'aura_fighters', name: 'Pulsar Energía', element: 'Cuántico', rarity: 'rare', price: 7.00, artType: 'quantum_fighter' },
        { id: 'af-37', expansion: 'aura_fighters', name: 'Mirage Paso Fantasma', element: 'Viento', rarity: 'epic', price: 15.80, artType: 'wind_monk' },
        { id: 'af-38', expansion: 'aura_fighters', name: 'Aurelio Aura Legendaria', element: 'Aura Legendaria', rarity: 'legendary', price: 160.00, artType: 'golden_aura_kairo' },
        { id: 'af-39', expansion: 'aura_fighters', name: 'Valkor Señor Legendario', element: 'Cosmos Legendario', rarity: 'legendary', price: 180.00, artType: 'silver_instinct_kairo' },
        { id: 'af-40', expansion: 'aura_fighters', name: 'Cronos Supremo del Set', element: 'Tiempo Astral', rarity: 'ultra_rare', price: 72.00, artType: 'quantum_fighter' },
        { id: 'af-41', expansion: 'aura_fighters', name: 'Juicio Final', element: 'Destino Metálico', rarity: 'legendary', price: 240.00, artType: 'juicio_final_mask' },
        { id: 'af-42', expansion: 'aura_fighters', name: 'Viuda Carmesí', element: 'Veneno Abisal', rarity: 'legendary', price: 260.00, artType: 'crimson_black_spider' },

        // Carta secreta única: puede salir una sola vez por cuenta (~1/1000 sobres)
        { id: 'unique-001', expansion: 'pocket_beasts', name: 'PACK OPENING', element: 'Fuego Carmesí', rarity: 'unique', price: 1000000, artType: 'unique_red_dragon' }
    ];

    const CARDS_CATALOG = Object.freeze(RAW_CARDS.map(card => Object.freeze({ ...card })));
    const CARDS_BY_ID = Object.freeze(
        CARDS_CATALOG.reduce((acc, card) => {
            acc[card.id] = card;
            return acc;
        }, Object.create(null))
    );
    const TOP10_CARDS = Object.freeze(CARDS_CATALOG.filter(c => c.rarity === 'top10'));
    const LEGENDARY_CARDS = Object.freeze(CARDS_CATALOG.filter(c => c.rarity === 'legendary'));
    const UNIQUE_RED_CARD = CARDS_BY_ID['unique-001'];

    const LORE_CHAPTERS = Object.freeze([
        Object.freeze({
            title: 'Capítulo I — La semilla del mundo',
            subtitle: 'Una señal bajo el Bosque Antiguo',
            cards: Object.freeze(['pb-01', 'af-01']),
            text: 'En el corazón del Bosque Antiguo, Brotis Hoja descubre una pequeña luz entre sus raíces. Kael Puño Chispa reconoce esa energía: es una señal de que una de las siete cerraduras de Auralis se ha roto. Aunque todavía son principiantes, ambos deciden investigar el misterio y proteger su mundo antes de que la grieta siga creciendo.'
        })
    ]);

    const catalogExport = Object.freeze({
        INITIAL_BALANCE,
        SELL_RATE,
        MAX_PACKS_PER_PURCHASE,
        DAILY_REWARDS,
        PACK_PRICES,
        EXPANSION_LABELS,
        RARITY_LABELS,
        RARITY_PACK_FREQUENCY,
        ULTRA_RARE_300_IDS,
        CARDS_CATALOG,
        CARDS_BY_ID,
        TOP10_CARDS,
        LEGENDARY_CARDS,
        UNIQUE_RED_CARD,
        LORE_CHAPTERS
    });

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = catalogExport;
    } else {
        root.__SANTI_TCG_MODULES__ = root.__SANTI_TCG_MODULES__ || {};
        root.__SANTI_TCG_MODULES__.catalog = catalogExport;
    }
})(typeof globalThis !== 'undefined' ? globalThis : this);
