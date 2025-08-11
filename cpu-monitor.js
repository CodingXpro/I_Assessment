const os = require('os');
const { exec } = require('child_process');

setInterval(() => {
    const cpus = os.loadavg()[0]; // 1 min average load
    const cpuPercent = (cpus / os.cpus().length) * 100;

    if (cpuPercent > 70) {
        console.log(`CPU usage high: ${cpuPercent.toFixed(2)}%. Restarting server...`);
        exec('pm2 restart pm2-server', (err) => {
            if (err) console.error(err);
        });
    }
}, 5000);
