import { connectDb } from "./config/db.js";
import {SpeseLegend} from "./modules/projects/spese/models/spese-legend.model.js";


const legends = [
    ["Stipendio", "💸 Guadagno", "Guadagno 🪙"],
    ["Altra entrata", "💸 Guadagno", "Guadagno 🪙"],
    ["Interessi", "💸 Guadagno", "Guadagno 🪙"],
    ["Investimento - entrata", "💸 Guadagno", "Guadagno 🪙"],
    ["Grattino - Vincita", "💸 Guadagno", "Guadagno 🪙"],
    ["Buoni Pasto", "💸 Guadagno", "Guadagno 🪙"],
    ["Investimento", "💶 Investimenti", "Futuro 🔴"],
    ["Affitto", "🏠 Affitto", "Primarie 🟢"],
    ["Bolletta luce", "💡 Bolletta", "Primarie 🟢"],
    ["Bolletta gas", "💡 Bolletta", "Primarie 🟢"],
    ["Bolletta acqua", "💡 Bolletta", "Primarie 🟢"],
    ["Bolletta internet", "💡 Bolletta", "Primarie 🟢"],
    ["Spese condominiali", "💡 Bolletta", "Primarie 🟢"],
    ["Tari", "💡 Bolletta", "Primarie 🟢"],
    ["Treno", "🚌 Trasporti", "Primarie 🟢"],
    ["Aereo", "🚌 Trasporti", "Primarie 🟢"],
    ["Autobus", "🚌 Trasporti", "Primarie 🟢"],
    ["Benzina", "🚌 Trasporti", "Primarie 🟢"],
    ["Taxi", "🚌 Trasporti", "Primarie 🟢"],
    ["Autostrada", "🚌 Trasporti", "Primarie 🟢"],
    ["Parcheggio", "🚌 Trasporti", "Primarie 🟢"],
    ["Tram", "🚌 Trasporti", "Primarie 🟢"],
    ["Spesa", "🛒 Spesa", "Primarie 🟢"],
    ["Coop", "🛒 Spesa", "Primarie 🟢"],
    ["Parrucchiere", "💅 Cura personale", "Primarie 🟢"],
    ["Occhiali - Lenti", "💅 Cura personale", "Primarie 🟢"],
    ["Università", "📚 Istruzione", "Primarie 🟢"],
    ["Farmacia", "🚑 Sanità", "Primarie 🟢"],
    ["Visita Medica", "🚑 Sanità", "Primarie 🟢"],
    ["Cibo - Lavoro", "🍝 Mensa", "Primarie 🟢"],
    ["Telefono internet", "📱 Telefono", "Primarie 🟢"],
    ["Cointestate", "🙎‍♀️ Cointestate", "Contestate 🔵"],
    ["Aperitivo/Bevuta", "🍔 Cibo fuori", "Secondarie 🟤"],
    ["Pranzo", "🍔 Cibo fuori", "Secondarie 🟤"],
    ["Cena", "🍔 Cibo fuori", "Secondarie 🟤"],
    ["Colazione", "🍔 Cibo fuori", "Secondarie 🟤"],
    ["Vestiti", "👕 Abbigliamento", "Secondarie 🟤"],
    ["Amazon", "🛍️ Acquisti", "Secondarie 🟤"],
    ["AliExpress", "🛍️ Acquisti", "Secondarie 🟤"],
    ["Regalo", "🛍️ Acquisti", "Secondarie 🟤"],
    ["Altri acquisti", "🛍️ Acquisti", "Secondarie 🟤"],
    ["Cinema", "🎉 Svago", "Secondarie 🟤"],
    ["Discoteca", "🎉 Svago", "Secondarie 🟤"],
    ["Mirabilandia", "🎉 Svago", "Secondarie 🟤"],
    ["Partita", "🎉 Svago", "Secondarie 🟤"],
    ["Concerto", "🎉 Svago", "Secondarie 🟤"],
    ["Altro svago", "🎉 Svago", "Secondarie 🟤"],
    ["HP", "🎫 Abbonamento", "Secondarie 🟤"],
    ["Render", "🎫 Abbonamento", "Secondarie 🟤"],
    ["Amazon Prime", "🎫 Abbonamento", "Secondarie 🟤"],
    ["Spotify", "🎫 Abbonamento", "Secondarie 🟤"],
    ["Google", "🎫 Abbonamento", "Secondarie 🟤"],
    ["Netflix", "🎫 Abbonamento", "Secondarie 🟤"],
    ["ChatGPT", "🎫 Abbonamento", "Secondarie 🟤"],
    ["Hotel", "✈️ Vacanza", "Secondarie 🟤"],
    ["Commissioni Bancarie", "🌟 Extra", "Secondarie 🟤"],
    ["Extra", "🌟 Extra", "Secondarie 🟤"],
    ["Palestra", "🏋️ Sport", "Secondarie 🟤"],
    ["Beach Volley", "🏋️ Sport", "Secondarie 🟤"],
    ["Calcetto", "🏋️ Sport", "Secondarie 🟤"],
    ["Grattino", "🐎 Scommesse", "Secondarie 🟤"],
    ["Schedina", "🐎 Scommesse", "Secondarie 🟤"],
];

const colorByPriority = {
    "Guadagno 🪙": "#22c55e",
    "Primarie 🟢": "#16a34a",
    "Secondarie 🟤": "#92400e",
    "Futuro 🔴": "#dc2626",
    "Contestate 🔵": "#2563eb",
};

async function seed() {
    await connectDb();

    let created = 0;
    let updated = 0;

    for (const [description, category, priority] of legends) {
        const result = await SpeseLegend.updateOne(
            { description },
            {
                $set: {
                    description,
                    category,
                    priority,
                    color: colorByPriority[priority] || "#64748b",
                },
            },
            { upsert: true }
        );

        if (result.upsertedCount) created++;
        else if (result.modifiedCount) updated++;
    }

    console.log(`Seed spese_legends completato`);
    console.log(`Create: ${created}`);
    console.log(`Aggiornate: ${updated}`);

    process.exit(0);
}

seed().catch((err) => {
    console.error("[seed spese_legends] fatal:", err);
    process.exit(1);
});