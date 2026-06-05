// SSH helper - uses SSH_ASKPASS for password auth (proven working)
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const HOST = process.argv[2];
const USER = process.argv[3];
const PASSWORD = process.argv[4];
const COMMAND = process.argv[5];
const UPLOAD_FILE = process.argv[6];
const UPLOAD_DEST = process.argv[7];

function makeAskpass() {
    const tmp = process.env.TEMP || 'C:/Users/Administrator/AppData/Local/Temp';
    const apPath = path.join(tmp, '_ssh_ap.bat');
    // Must use \r\n for Windows batch files
    fs.writeFileSync(apPath, '@echo ' + PASSWORD + '\r\n');
    return apPath;
}

function runExe(exePath, args) {
    return new Promise((resolve, reject) => {
        const askpass = makeAskpass();

        const env = Object.assign({}, process.env, {
            SSH_ASKPASS: askpass,
            SSH_ASKPASS_REQUIRE: 'force',
            DISPLAY: 'dummy:0',
            MSYS_NO_PATHCONV: '1',
            MSYS2_ARG_CONV_EXCL: '*'
        });

        const child = spawn(exePath, args, {
            env: env,
            stdio: ['ignore', 'pipe', 'pipe'],
            windowsHide: true
        });

        let stdout = '';
        let stderr = '';

        child.stdout.on('data', (data) => { stdout += data.toString(); });
        child.stderr.on('data', (data) => { stderr += data.toString(); });

        child.on('close', (code) => {
            try { fs.unlinkSync(askpass); } catch(e) {}
            if (code === 0) {
                resolve(stdout);
            } else {
                reject(new Error(`Exit ${code}: ${stderr || stdout}`));
            }
        });

        child.on('error', (err) => {
            try { fs.unlinkSync(askpass); } catch(e) {}
            reject(err);
        });
    });
}

async function sshExec(host, user, password, command) {
    const sshBin = 'C:/Windows/System32/OpenSSH/ssh.exe';
    const args = [
        '-o', 'StrictHostKeyChecking=no',
        '-o', 'UserKnownHostsFile=/dev/null',
        user + '@' + host,
        command
    ];
    return await runExe(sshBin, args);
}

async function scpUpload(host, user, password, localFile, remoteDest) {
    const scpBin = 'C:/Windows/System32/OpenSSH/scp.exe';
    const args = [
        '-o', 'StrictHostKeyChecking=no',
        '-o', 'UserKnownHostsFile=/dev/null',
        '-r',
        localFile,
        user + '@' + host + ':' + remoteDest
    ];
    return await runExe(scpBin, args);
}

async function main() {
    try {
        if (UPLOAD_FILE && UPLOAD_DEST) {
            console.log(`[UPLOAD] ${UPLOAD_FILE} -> ${USER}@${HOST}:${UPLOAD_DEST}`);
            const r = await scpUpload(HOST, USER, PASSWORD, UPLOAD_FILE, UPLOAD_DEST);
            console.log(r || 'OK');
        }

        if (COMMAND) {
            console.log(`[EXEC] ${USER}@${HOST}: ${COMMAND}`);
            const r = await sshExec(HOST, USER, PASSWORD, COMMAND);
            console.log(r);
        }

        console.log('[DONE]');
    } catch (err) {
        console.error('[ERROR]', err.message);
        process.exit(1);
    }
}

main();
