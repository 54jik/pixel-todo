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
            env: Object.assign({}, process.env, {
                SSH_ASKPASS: apPath, SSH_ASKPASS_REQUIRE: 'force',
                DISPLAY: 'dummy:0', MSYS_NO_PATHCONV: '1'
            }),
            stdio: ['ignore', 'pipe', 'pipe']
        });
        let out = '', err = '';
        child.stdout.on('data', d => { out += d.toString(); });
        child.stderr.on('data', d => { err += d.toString(); });
        child.on('close', code => { resolve({code, out, err}); });
    });
}

const composeYml = `version: "3.8"

services:
  pixel-todo-backend:
    build:
      context: .
      dockerfile: Dockerfile
    container_name: pixel-todo-backend
    ports:
      - "8080:8080"
    environment:
      - SPRING_PROFILES_ACTIVE=dev
      - TZ=Asia/Shanghai
      - LOGGING_FILE_PATH=/app/logs
    volumes:
      - ./logs:/app/logs
    restart: always
    networks:
      - docker_my-network

networks:
  docker_my-network:
    external: true
`;

async function main() {
    // Write compose via base64
    const b64 = Buffer.from(composeYml).toString('base64');

    console.log('=== Write updated docker-compose.yml ===');
    let r = await sshExec(`echo '${b64}' | base64 -d > /opt/pixel-todo/docker-compose.yml`);
    console.log('Write:', r.err || 'OK');

    // Verify
    console.log('=== Verify compose ===');
    r = await sshExec('cat /opt/pixel-todo/docker-compose.yml');
    console.log(r.out);

    // Create logs dir
    console.log('=== Create logs directory ===');
    r = await sshExec('mkdir -p /opt/pixel-todo/logs');
    console.log(r.err || 'OK');

    // Rebuild and restart backend
    console.log('=== Rebuild and restart backend ===');
    r = await sshExec('cd /opt/pixel-todo && docker compose down 2>&1');
    console.log('Down:', r.out.trim() || 'OK');

    r = await sshExec('cd /opt/pixel-todo && docker compose up -d --build 2>&1');
    console.log('Up:', r.out.trim());

    // Wait for backend to start
    console.log('=== Waiting for backend startup (90s)... ===');
    await new Promise(resolve => setTimeout(resolve, 90000));

    // Check container
    console.log('\n=== Container status ===');
    r = await sshExec('docker ps --filter name=pixel-todo-backend --format "{{.Status}}"');
    console.log('Backend:', r.out.trim());

    // Check log file
    console.log('\n=== Log files ===');
    r = await sshExec('ls -la /opt/pixel-todo/logs/');
    console.log(r.out);

    console.log('\n=== Latest log content ===');
    r = await sshExec('tail -30 /opt/pixel-todo/logs/spring.log 2>/dev/null || echo "No spring.log yet"');
    console.log(r.out);

    // API test
    console.log('\n=== API test ===');
    r = await sshExec('curl -s http://localhost:8080/api/user/login -X POST -H "Content-Type: application/json" -d "{}"');
    console.log(r.out);

    console.log('\n=== DONE ===');
    try { fs.unlinkSync(apPath); } catch(e) {}
}

main().catch(e => { console.error(e); try { fs.unlinkSync(apPath); } catch(e2) {} });
