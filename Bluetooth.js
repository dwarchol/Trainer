// ─── BLUETOOTH ───────────────────────────────────────────────
// Supports GAN and MoYu (WeiLong V10 AI / WCU protocol)

const SERVICES = {
    GAN: ['0000fff0-0000-1000-8000-00805f9b34fb', '6e400001-b5a3-f393-e0a9-e50e24dcca9e'],
    MOYU: ['0000aaaa-0000-1000-8000-00805f9b34fb', '0000fff0-0000-1000-8000-00805f9b34fb'],
};

const FILTERS = {
    GAN: [{ namePrefix: 'GAN' }, { namePrefix: 'gan' }],
    MOYU: [{ namePrefix: 'WCU_MY32' }, { namePrefix: 'WCU' }, { namePrefix: 'MoYu' }, { namePrefix: 'MOYU' }],
};

// MoYu WCU move encoding (nibble-based)
const MOVE_MAP = {
    0x00: 'U', 0x01: "U'", 0x02: 'U2',
    0x03: 'R', 0x04: "R'", 0x05: 'R2',
    0x06: 'F', 0x07: "F'", 0x08: 'F2',
    0x09: 'L', 0x0A: "L'", 0x0B: 'L2',
    0x0C: 'D', 0x0D: "D'", 0x0E: 'D2',
    0x0F: 'B', 0x10: "B'", 0x11: 'B2',
};

async function connectBT(brand) {
    if (!navigator.bluetooth) {
        alert('Web Bluetooth requires Chrome or Edge on desktop / Android.');
        return;
    }

    const btn = document.getElementById(brand === 'GAN' ? 'btnGAN' : 'btnMoyu');
    btn.textContent = 'Scanning…';

    try {
        const device = await navigator.bluetooth.requestDevice({
            filters: FILTERS[brand],
            optionalServices: SERVICES[brand],
        });

        device.addEventListener('gattserverdisconnected', () => {
            document.getElementById('btDot').classList.remove('connected');
            btn.classList.remove('connected');
            btn.textContent = 'Connect ' + brand;
        });

        const server = await device.gatt.connect();

        // Try each service UUID until one connects
        let svc = null;
        for (const uuid of SERVICES[brand]) {
            try { svc = await server.getPrimaryService(uuid); break; } catch { }
        }
        if (!svc) {
            const svcs = await server.getPrimaryServices();
            svc = svcs[0];
        }

        // Find a notifiable characteristic
        const chars = await svc.getCharacteristics();
        const ch = chars.find(c => c.properties.notify) || chars[0];

        if (ch && ch.properties.notify) {
            await ch.startNotifications();
            ch.addEventListener('characteristicvaluechanged', onCubeData);
        }

        document.getElementById('btDot').classList.add('connected');
        btn.textContent = device.name || ('Connected ' + brand);
        btn.classList.add('connected');

    } catch (err) {
        btn.textContent = 'Connect ' + brand;
        if (err.name !== 'NotFoundError') console.error(err);
    }
}

function onCubeData(e) {
    const data = new Uint8Array(e.target.value.buffer);
    if (data.length < 4) return;

    // MoYu WCU packet: header is 4 bytes, moves follow as nibble pairs
    const payload = data.slice(4);
    for (let i = 0; i < payload.length; i++) {
        const hi = (payload[i] >> 4) & 0x0F;
        const lo = payload[i] & 0x0F;
        if (MOVE_MAP[hi] !== undefined) processMove(MOVE_MAP[hi]);
        if (lo !== 0x0F && MOVE_MAP[lo] !== undefined) processMove(MOVE_MAP[lo]);
    }
}