import fs from 'fs';
import path from 'path';

// 运行日志落盘：思路是把控制台输出同时镜像到 logs/<label>-YYYY-MM-DD.log。
// 子进程用 stdio: 'pipe' + teeChunk 转发，因此 bot 进程的日志也会进同一个文件。
let stream = null;

export function logFilePath(label = 'bot') {
    const dir = path.resolve('logs');
    fs.mkdirSync(dir, { recursive: true });
    const day = new Date().toISOString().slice(0, 10);
    return path.join(dir, `${label}-${day}.log`);
}

function stringify(value) {
    if (typeof value === 'string') return value;
    if (value instanceof Error) return value.stack || value.message;
    try {
        return JSON.stringify(value);
    } catch {
        return String(value);
    }
}

export function teeChunk(chunk) {
    if (stream) stream.write(chunk);
}

export function enableFileLogging(label = 'bot') {
    if (stream) return stream;
    stream = fs.createWriteStream(logFilePath(label), { flags: 'a' });
    for (const level of ['log', 'info', 'warn', 'error']) {
        const original = console[level].bind(console);
        console[level] = (...args) => {
            original(...args);
            const stamp = new Date().toISOString();
            teeChunk(`[${stamp}] [${level}] ${args.map(stringify).join(' ')}\n`);
        };
    }
    const stamp = new Date().toISOString();
    teeChunk(`[${stamp}] ===== logging started (${label}, pid ${process.pid}) =====\n`);
    return stream;
}
