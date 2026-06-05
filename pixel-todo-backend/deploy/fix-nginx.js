const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const tmp = process.env.TEMP || 'C:/Users/Administrator/AppData/Local/Temp';
const apPath = path.join(tmp, '_ssh_ap.bat');
fs.writeFileSync(apPath, '@echo root\r\n');

function sshExec(cmd) {
    return new Promise((resolve, reject) => {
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
        child.on('error', e => { reject(e); });
    });
}

const NGINX_CONF = `server {
    listen 80;
    server_name _;

    root /usr/share/nginx/html/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api/ {
        proxy_pass http://host.docker.internal:8080/api/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_connect_timeout 30s;
        proxy_read_timeout 60s;
    }
}
`;

async function main() {
    // Write the config to remote host
    console.log('=== Writing nginx config to remote host ===');
    // Need to escape for the shell
    const escapedConf = NGINX_CONF.replace(/'/g, "'\\''");
    let r = await sshExec(`echo '${escapedConf}' > /tmp/nginx-fixed.conf`);
    console.log('Write result:', r.err || 'OK');

    // Verify the remote file
    console.log('=== Remote file content ===');
    r = await sshExec('cat /tmp/nginx-fixed.conf');
    console.log(r.out);

    // Copy to container
    console.log('=== Copy to container ===');
    r = await sshExec('docker cp /tmp/nginx-fixed.conf pixel-todo-nginx:/etc/nginx/conf.d/default.conf');
    console.log(r.err || 'OK');

    // Verify container config
    console.log('=== Container config ===');
    r = await sshExec('docker exec pixel-todo-nginx cat /etc/nginx/conf.d/default.conf');
    console.log(r.out);

    // Test and reload
    console.log('=== Nginx config test ===');
    r = await sshExec('docker exec pixel-todo-nginx nginx -t 2>&1');
    console.log(r.out);

    console.log('=== Reload nginx ===');
    r = await sshExec('docker exec pixel-todo-nginx nginx -s reload 2>&1');
    console.log(r.out || r.err);

    // Wait a moment
    await new Promise(resolve => setTimeout(resolve, 1500));

    // Test frontend
    console.log('=== Frontend test (/) ===');
    r = await sshExec('curl -s -o /dev/null -w "%{http_code}" http://localhost/');
    console.log('HTTP status:', r.out);

    console.log('=== Frontend content ===');
    r = await sshExec('curl -s http://localhost/ | head -c 300');
    console.log(r.out);

    // Test API
    console.log('=== API test (/api/) ===');
    r = await sshExec('curl -s -o /dev/null -w "%{http_code}" http://localhost/api/');
    console.log('API HTTP status:', r.out);

    console.log('=== DONE ===');
    try { fs.unlinkSync(apPath); } catch(e) {}
}

main().catch(e => { console.error(e); try { fs.unlinkSync(apPath); } catch(e2) {} });
