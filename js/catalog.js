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
        christmas: '✨ Edición Limitada',
        pocket_beasts: 'Pocket Beasts',
        dragon_kingdom: '🐉 Dragon Kingdom',
        aura_fighters: 'Aura Fighters'
    });

    const RETIRED_EXPANSIONS = Object.freeze(new Set(['christmas']));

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
        { id: 'xm-11', expansion: 'christmas', name: 'Guardián Nochebuena', element: 'Invierno Legendario', rarity: 'legendary', price: 95.00, artType: 'xmas_guardian' },
        { id: 'xm-12', expansion: 'christmas', name: 'Estrella de Belén Suprema', element: 'Astro Legendario', rarity: 'legendary', price: 110.00, artType: 'xmas_star' },
        { id: 'xm-13', expansion: 'christmas', name: 'Esfera Rubí Festiva', element: 'Festivo', rarity: 'common', price: 1.40, artType: 'xmas_ornament' },
        { id: 'xm-14', expansion: 'christmas', name: 'Galleta Jengibre Dorada', element: 'Dulce', rarity: 'common', price: 1.50, artType: 'xmas_gingerbread' },
        { id: 'xm-15', expansion: 'christmas', name: 'Chimenea Hogar Cálido', element: 'Fuego', rarity: 'uncommon', price: 2.80, artType: 'xmas_fireplace' },
        { id: 'xm-16', expansion: 'christmas', name: 'Guantes Nieve Polar', element: 'Invierno', rarity: 'uncommon', price: 3.00, artType: 'xmas_mittens' },
        { id: 'xm-17', expansion: 'christmas', name: 'Bota Sorpresa Áurea', element: 'Festivo', rarity: 'uncommon', price: 3.20, artType: 'xmas_stocking' },
        { id: 'xm-18', expansion: 'christmas', name: 'Cascanueces Real', element: 'Acero', rarity: 'rare', price: 6.80, artType: 'xmas_nutcracker' },
        { id: 'xm-19', expansion: 'christmas', name: 'Aurora Invernal', element: 'Aurora', rarity: 'rare', price: 7.20, artType: 'xmas_aurora' },
        { id: 'xm-20', expansion: 'christmas', name: 'Cometa de Medianoche', element: 'Cielo', rarity: 'epic', price: 16.50, artType: 'xmas_comet' },
        { id: 'xm-21', expansion: 'christmas', name: 'Ángel Luz de Invierno', element: 'Luz', rarity: 'epic', price: 18.50, artType: 'xmas_angel' },
        { id: 'xm-22', expansion: 'christmas', name: 'Corona Glacial Suprema', element: 'Hielo', rarity: 'ultra_rare', price: 70.00, artType: 'xmas_crown' },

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
        { id: 'pb-38', expansion: 'pocket_beasts', name: 'Solarius Bestia Legendaria', element: 'Solar Legendario', rarity: 'legendary', price: 88.00, artType: 'dragon_solar' },
        { id: 'pb-39', expansion: 'pocket_beasts', name: 'Aetheris Bestia Legendaria', element: 'Éter Legendario', rarity: 'legendary', price: 96.00, artType: 'dragon_void' },
        { id: 'pb-40', expansion: 'pocket_beasts', name: 'Caelum Bestia Legendaria', element: 'Cielo Legendario', rarity: 'legendary', price: 105.00, artType: 'dragon_celestial' },
        { id: 'pb-41', expansion: 'pocket_beasts', name: 'Zorrito Llama Viva', element: 'Fuego', rarity: 'common', price: 1.15, artType: 'ember_beast' },
        { id: 'pb-42', expansion: 'pocket_beasts', name: 'Lutra Ola Serena', element: 'Agua', rarity: 'common', price: 1.20, artType: 'tide_beast' },
        { id: 'pb-43', expansion: 'pocket_beasts', name: 'Búho Brisa Verde', element: 'Viento', rarity: 'common', price: 1.25, artType: 'gale_beast' },
        { id: 'pb-44', expansion: 'pocket_beasts', name: 'Topo Cuarzo Duro', element: 'Tierra', rarity: 'common', price: 1.30, artType: 'stone_beast' },
        { id: 'pb-45', expansion: 'pocket_beasts', name: 'Lince Destello Rayo', element: 'Eléctrico', rarity: 'uncommon', price: 2.20, artType: 'volt_beast' },
        { id: 'pb-46', expansion: 'pocket_beasts', name: 'Foca Cristal Ártico', element: 'Hielo', rarity: 'uncommon', price: 2.35, artType: 'frost_beast' },
        { id: 'pb-47', expansion: 'pocket_beasts', name: 'Ciervo Musgo Real', element: 'Bosque', rarity: 'uncommon', price: 2.45, artType: 'sprout_beast' },
        { id: 'pb-48', expansion: 'pocket_beasts', name: 'Murciélago Umbra', element: 'Sombra', rarity: 'uncommon', price: 2.50, artType: 'shadow_beast' },
        { id: 'pb-49', expansion: 'pocket_beasts', name: 'Fénix Brasas Altas', element: 'Fuego', rarity: 'rare', price: 5.20, artType: 'ember_beast' },
        { id: 'pb-50', expansion: 'pocket_beasts', name: 'Escorpión Acero Azul', element: 'Acero', rarity: 'rare', price: 5.40, artType: 'stone_beast' },
        { id: 'pb-51', expansion: 'pocket_beasts', name: 'Mantarraya Astral', element: 'Astral', rarity: 'rare', price: 5.70, artType: 'tide_beast' },
        { id: 'pb-52', expansion: 'pocket_beasts', name: 'León Alba Dorada', element: 'Solar', rarity: 'rare', price: 5.90, artType: 'volt_beast' },
        { id: 'pb-53', expansion: 'pocket_beasts', name: 'Grifo Céfiro Dorado', element: 'Viento', rarity: 'epic', price: 14.00, artType: 'gale_beast' },
        { id: 'pb-54', expansion: 'pocket_beasts', name: 'Kraken Marea Negra', element: 'Agua', rarity: 'epic', price: 15.00, artType: 'tide_beast' },
        { id: 'pb-55', expansion: 'pocket_beasts', name: 'Pantera Eclipse Lunar', element: 'Sombra', rarity: 'epic', price: 15.80, artType: 'shadow_beast' },
        { id: 'pb-56', expansion: 'pocket_beasts', name: 'Quimera Prisma Eterno', element: 'Luz', rarity: 'ultra_rare', price: 64.00, artType: 'dragon_amber' },

        // Dragon Kingdom (11) — Set especial ($8.00/sobre)
        { id: 'dk-01', expansion: 'dragon_kingdom', name: 'Draco Selva Real', element: 'Bosque', rarity: 'rare', price: 2.00, artType: 'dragon_forest' },
        { id: 'dk-02', expansion: 'dragon_kingdom', name: 'Ignis Sol Naciente', element: 'Fuego', rarity: 'rare', price: 2.20, artType: 'dragon_fire' },
        { id: 'dk-03', expansion: 'dragon_kingdom', name: 'Leviatán Océano', element: 'Agua', rarity: 'epic', price: 7.50, artType: 'dragon_ocean' },
        { id: 'dk-04', expansion: 'dragon_kingdom', name: 'Titán Tectónico', element: 'Tierra', rarity: 'epic', price: 8.50, artType: 'dragon_earth' },
        { id: 'dk-05', expansion: 'dragon_kingdom', name: 'Zéfiro Huracán', element: 'Viento', rarity: 'epic', price: 9.50, artType: 'dragon_wind' },
        { id: 'dk-06', expansion: 'dragon_kingdom', name: 'Nyxor Eclipse', element: 'Sombra', rarity: 'ultra_rare', price: 42.00, artType: 'dragon_shadow' },
        { id: 'dk-07', expansion: 'dragon_kingdom', name: 'Ráiden Cénit', element: 'Eléctrico', rarity: 'ultra_rare', price: 48.00, artType: 'dragon_lightning' },
        { id: 'dk-08', expansion: 'dragon_kingdom', name: 'Boreal Cristal', element: 'Hielo', rarity: 'ultra_rare', price: 45.00, artType: 'dragon_ice' },
        { id: 'dk-09', expansion: 'dragon_kingdom', name: 'Solarius Dragón Solar', element: 'Solar Legendario', rarity: 'legendary', price: 92.00, artType: 'dragon_solar' },
        { id: 'dk-10', expansion: 'dragon_kingdom', name: 'Aetheris Dragón del Vacío', element: 'Éter Legendario', rarity: 'legendary', price: 104.00, artType: 'dragon_void' },
        { id: 'dk-11', expansion: 'dragon_kingdom', name: 'Caelum Dragón Celestial', element: 'Cielo Legendario', rarity: 'legendary', price: 115.00, artType: 'dragon_celestial' },
        { id: 'dk-12', expansion: 'dragon_kingdom', name: 'Pyrodraco Magma', element: 'Fuego', rarity: 'rare', price: 2.10, artType: 'dragon_magma' },
        { id: 'dk-13', expansion: 'dragon_kingdom', name: 'Tempestad Nube Azul', element: 'Eléctrico', rarity: 'rare', price: 2.20, artType: 'dragon_storm' },
        { id: 'dk-14', expansion: 'dragon_kingdom', name: 'Esmeralda Hoja Antigua', element: 'Bosque', rarity: 'rare', price: 2.30, artType: 'dragon_emerald' },
        { id: 'dk-15', expansion: 'dragon_kingdom', name: 'Obsidiana Roca Viva', element: 'Tierra', rarity: 'epic', price: 8.00, artType: 'dragon_obsidian' },
        { id: 'dk-16', expansion: 'dragon_kingdom', name: 'Glaciard Pico Blanco', element: 'Hielo', rarity: 'epic', price: 8.80, artType: 'dragon_frost' },
        { id: 'dk-17', expansion: 'dragon_kingdom', name: 'Carmesí Ala Roja', element: 'Fuego', rarity: 'epic', price: 9.20, artType: 'dragon_crimson' },
        { id: 'dk-18', expansion: 'dragon_kingdom', name: 'Cristalux Prisma Puro', element: 'Hielo', rarity: 'ultra_rare', price: 44.00, artType: 'dragon_crystal' },
        { id: 'dk-19', expansion: 'dragon_kingdom', name: 'Astralix Guardián Estelar', element: 'Astral', rarity: 'ultra_rare', price: 50.00, artType: 'dragon_astral' },
        { id: 'dk-20', expansion: 'dragon_kingdom', name: 'Ámbar Emperador Dorado', element: 'Solar Legendario', rarity: 'legendary', price: 120.00, artType: 'dragon_amber' },
        { id: 'dk-21', expansion: 'dragon_kingdom', name: 'Novarius Dragón Génesis', element: 'Éter Legendario', rarity: 'legendary', price: 126.00, artType: 'dragon_nova' },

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
        { id: 'af-38', expansion: 'aura_fighters', name: 'Aurelio Aura Legendaria', element: 'Aura Legendaria', rarity: 'legendary', price: 90.00, artType: 'golden_aura_kairo' },
        { id: 'af-39', expansion: 'aura_fighters', name: 'Valkor Señor Legendario', element: 'Cosmos Legendario', rarity: 'legendary', price: 102.00, artType: 'silver_instinct_kairo' },
        { id: 'af-40', expansion: 'aura_fighters', name: 'Cronos Supremo del Set', element: 'Tiempo Astral', rarity: 'ultra_rare', price: 72.00, artType: 'quantum_fighter' },
        { id: 'af-41', expansion: 'aura_fighters', name: 'Juicio Final', element: 'Destino Metálico', rarity: 'legendary', price: 125.00, artType: 'juicio_final_mask' },
        { id: 'af-42', expansion: 'aura_fighters', name: 'Viuda Carmesí', element: 'Veneno Abisal', rarity: 'legendary', price: 130.00, artType: 'crimson_black_spider' },
        { id: 'af-43', expansion: 'aura_fighters', name: 'Ignacio Chispa Marcial', element: 'Solar', rarity: 'common', price: 1.25, artType: 'flame_monk' },
        { id: 'af-44', expansion: 'aura_fighters', name: 'Nieve Hoja Ligera', element: 'Hielo', rarity: 'common', price: 1.30, artType: 'frost_blade' },
        { id: 'af-45', expansion: 'aura_fighters', name: 'Rayo Puño Rápido', element: 'Eléctrico', rarity: 'common', price: 1.30, artType: 'thunder_fist' },
        { id: 'af-46', expansion: 'aura_fighters', name: 'Sombra Paso Oculto', element: 'Sombra', rarity: 'common', price: 1.35, artType: 'shadow_ninja' },
        { id: 'af-47', expansion: 'aura_fighters', name: 'Bárbara Escudo Acero', element: 'Acero', rarity: 'uncommon', price: 2.40, artType: 'steel_guard' },
        { id: 'af-48', expansion: 'aura_fighters', name: 'Céfiro Viento Libre', element: 'Viento', rarity: 'uncommon', price: 2.55, artType: 'wind_monk' },
        { id: 'af-49', expansion: 'aura_fighters', name: 'Kira Llama Roja', element: 'Solar', rarity: 'uncommon', price: 2.65, artType: 'flame_monk' },
        { id: 'af-50', expansion: 'aura_fighters', name: 'Draven Filo Nocturno', element: 'Vacío', rarity: 'uncommon', price: 2.75, artType: 'shadow_ninja' },
        { id: 'af-51', expansion: 'aura_fighters', name: 'Glacies Espada Polar', element: 'Hielo', rarity: 'rare', price: 5.80, artType: 'frost_blade' },
        { id: 'af-52', expansion: 'aura_fighters', name: 'Voltio Impacto Cero', element: 'Eléctrico', rarity: 'rare', price: 6.10, artType: 'thunder_fist' },
        { id: 'af-53', expansion: 'aura_fighters', name: 'Selenia Luz Astral', element: 'Astral', rarity: 'rare', price: 6.40, artType: 'astral_fighter' },
        { id: 'af-54', expansion: 'aura_fighters', name: 'Tormenta Hierro Vivo', element: 'Acero', rarity: 'rare', price: 6.80, artType: 'steel_guard' },
        { id: 'af-55', expansion: 'aura_fighters', name: 'Fénix Monje Carmesí', element: 'Solar', rarity: 'epic', price: 14.80, artType: 'flame_monk' },
        { id: 'af-56', expansion: 'aura_fighters', name: 'Kurogane Ninja Abisal', element: 'Sombra', rarity: 'epic', price: 15.60, artType: 'shadow_ninja' },
        { id: 'af-57', expansion: 'aura_fighters', name: 'Thundrax Puño Trueno', element: 'Eléctrico', rarity: 'epic', price: 16.50, artType: 'thunder_fist' },
        { id: 'af-58', expansion: 'aura_fighters', name: 'Zero Escarcha Suprema', element: 'Hielo', rarity: 'ultra_rare', price: 66.00, artType: 'frost_blade' },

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

    const PASS_SEASON = '1.0.1';

    const PASS_DEFINITIONS = Object.freeze([
        Object.freeze({
            id: 'caballero',
            name: 'Pase Caballero',
            badge: '7 DÍAS',
            price: 3000,
            coinBonusRate: 0.05,
            coinBonusLabel: '+5% monedas al abrir sobres',
            cardRangeLabel: '1 carta diaria aleatoria (Común a Épica)',
            rarities: Object.freeze(['common', 'uncommon', 'rare', 'epic']),
            durationDays: 7,
            durationLabel: '7 días',
            theme: 'sky'
        }),
        Object.freeze({
            id: 'dragon',
            name: 'Pase Dragón',
            badge: '15 DÍAS',
            price: 50000,
            coinBonusRate: 0.10,
            coinBonusLabel: '+10% monedas al abrir sobres',
            cardRangeLabel: '1 carta diaria aleatoria (Común a Épica)',
            rarities: Object.freeze(['common', 'uncommon', 'rare', 'epic']),
            durationDays: 15,
            durationLabel: '15 días',
            theme: 'emerald'
        }),
        Object.freeze({
            id: 'mitico',
            name: 'Pase Mítico',
            badge: '30 DÍAS',
            price: 100000,
            coinBonusRate: 0.20,
            coinBonusLabel: '+20% monedas al abrir sobres',
            cardRangeLabel: '1 carta diaria aleatoria (Rara a Ultra Rara)',
            rarities: Object.freeze(['rare', 'epic', 'ultra_rare']),
            durationDays: 30,
            durationLabel: '30 días',
            theme: 'purple'
        }),
        Object.freeze({
            id: 'legendario',
            name: 'Pase Legendario',
            badge: 'TEMPORADA',
            price: 300000,
            coinBonusRate: 0.50,
            coinBonusLabel: '+50% monedas al abrir sobres',
            cardRangeLabel: '1 carta diaria aleatoria (Ultra Rara para arriba)',
            rarities: Object.freeze(['ultra_rare', 'legendary', 'top10']),
            durationDays: null,
            durationLabel: 'Hasta reinicio de pases',
            theme: 'amber'
        })
    ]);

    const PASS_BY_ID = Object.freeze(
        PASS_DEFINITIONS.reduce((acc, pass) => {
            acc[pass.id] = pass;
            return acc;
        }, Object.create(null))
    );

    const catalogExport = Object.freeze({
        INITIAL_BALANCE,
        SELL_RATE,
        MAX_PACKS_PER_PURCHASE,
        DAILY_REWARDS,
        PACK_PRICES,
        EXPANSION_LABELS,
        RETIRED_EXPANSIONS,
        RARITY_LABELS,
        RARITY_PACK_FREQUENCY,
        ULTRA_RARE_300_IDS,
        CARDS_CATALOG,
        CARDS_BY_ID,
        TOP10_CARDS,
        LEGENDARY_CARDS,
        UNIQUE_RED_CARD,
        PASS_SEASON,
        PASS_DEFINITIONS,
        PASS_BY_ID
    });

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = catalogExport;
    } else {
        root.__SANTI_TCG_MODULES__ = root.__SANTI_TCG_MODULES__ || {};
        root.__SANTI_TCG_MODULES__.catalog = catalogExport;
    }
})(typeof globalThis !== 'undefined' ? globalThis : this);
