const fs = require('fs');
const path = require('path');

// Simple JSON file storage for alarms. This keeps the app functional without MySQL.
const DATA_FILE = path.join(__dirname, '..', 'data', 'alarmas.json');

function ensureDataFile() {
    const dir = path.dirname(DATA_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, JSON.stringify([]), 'utf8');
}

async function readAll() {
    ensureDataFile();
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    return JSON.parse(raw || '[]');
}

async function writeAll(items) {
    ensureDataFile();
    fs.writeFileSync(DATA_FILE, JSON.stringify(items, null, 2), 'utf8');
}

module.exports = {
    async crear(usuario_id, medicina, fecha, hora) {
        const items = await readAll();
        const id = items.length ? (Number(items[items.length - 1].id) + 1) : 1;
        const alarma = { id, usuario_id, medicina, fecha, hora };
        items.push(alarma);
        await writeAll(items);
        return alarma;
    },

    async listarPorUsuario(usuario_id) {
        const items = await readAll();
        return items.filter(a => String(a.usuario_id) === String(usuario_id));
    }
};
