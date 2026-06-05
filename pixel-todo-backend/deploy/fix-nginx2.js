const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const tmp = process.env.TEMP || 'C:/Users/Administrator/AppData/Local/Temp';
const apPath = path.join(tmp, '_ssh_ap.bat');
fs.writeFileSync(apPath, '@echo root\r\n');

function sshExec(cmd) {
    return new Promise((resolve) => {
        const child = spawn('C:/Windows/System32/OpenSSH/ssh.exe', [
            '-o', 'StrictHostKeyChecking=no',
            '-o', 'UserKnownHostsFile=/dev/null',
            '-o', 'ConnectTimeout=10',
            'root@192.168.153.128',
            cmd
        ], {
            env: Object.assign({}, process.env, { SSH_ASKPASS: apPath, SSH_ASKPASS_REQUIRE: 'force', DISPLAY: 'dummy:0', MSYS_NO_PATHCONV: '1' }),
            stdio: ['ignore', 'pipe', 'pipe']
        });
        let out = '', err = '';
        child.stdout.on('data', d => { out += d.toString(); });
        child.stderr.on('data', d => { err += d.toString(); });
        child.on('close', code => { resolve({code, out, err}); });
    });
}

async function main() {
    // Step 1: Write correct config to host nginx.conf
    console.log('=== Step 1: Overwrite /opt/docker/nginx.conf on host ===');
    const cmd = "printf '%s\\n' " +
        "'server {' " +
        "'    listen 80;' " +
        "'    server_name _;' " +
        "'' " +
        "'    root /usr/share/nginx/html/dist;' " +
        "'    index index.html;' " +
        "'' " +
        "'    location / {' " +
        "'        try_files \\$uri \\$uri/ /index.html;' " +
        "'    }' " +
        "'' " +
        "'    location /api/ {' " +
        "'        proxy_pass http://host.docker.internal:8080/api/;' " +
        "'        proxy_set_header Host \\$host;' " +
        "'        proxy_set_header X-Real-IP \\$remote_addr;' " +
        "'        proxy_set_header X-Forwarded-For \\$proxy_add_x_forwarded_for;' " +
        "'        proxy_set_header X-Forwarded-Proto \\$scheme;' " +
        "'        proxy_connect_timeout 30s;' " +
        "'        proxy_read_timeout 60s;' " +
        "'    }' " +
        "'}' " +
        "> /opt/docker/nginx.conf";
    let r = await sshExec(cmd);
    console.log('Write:', r.err || 'OK');

    // Step 2: Verify host file
    console.log('=== Step 2: Verify host file ===');
    r = await sshExec('cat /opt/docker/nginx.conf');
    console.log(r.out);

    // Step 3: Restart nginx container to refresh bind mount
    console.log('=== Step 3: Restart nginx container ===');
    r = await sshExec('cd /opt/docker && docker compose restart nginx 2>&1');
    console.log(r.out || r.err);

    // Step 4: Verify container config after restart
    console.log('=== Step 4: Verify container config ===');
    r = await sshExec('docker exec pixel-todo-nginx cat /etc/nginx/conf.d/default.conf');
    console.log(r.out);

    // Step 5: Test
    await new Promise(resolve => setTimeout(resolve, 2000));

    console.log('=== Step 5: Test frontend ===');
    r = await sshExec('curl -s -o /dev/null -w "%{http_code}" http://localhost/');
    console.log('Frontend HTTP:', r.out);

    console.log('=== Frontend body ===');
    r = await sshExec('curl -s http://localhost/');
    console.log(r.out);

    console.log('=== API test ===');
    r = await sshExec('curl -s http://localhost/api/');
    console.log(r.out);

    console.log('=== DONE ===');
    try { fs.unlinkSync(apPath); } catch(e) {}
}

main().catch(e => { console.error(e); try { fs.unlinkSync(apPath); } catch(e2) {} });
