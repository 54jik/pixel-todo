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
      - SPRING_CLOUD_NACOS_DISCOVERY_ENABLED=true
      - SPRING_CLOUD_NACOS_CONFIG_ENABLED=true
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
    // Write updated compose
    const b64 = Buffer.from(composeYml).toString('base64');
    console.log('=== Update docker-compose.yml ===');
    let r = await sshExec(`echo '${b64}' | base64 -d > /opt/pixel-todo/docker-compose.yml`);
    console.log('Write:', r.err || 'OK');

    r = await sshExec('cat /opt/pixel-todo/docker-compose.yml');
    console.log(r.out);

    // Restart
    console.log('=== Restart backend ===');
    r = await sshExec('cd /opt/pixel-todo && docker compose down 2>&1');
    console.log('Down:', r.out.trim().split('\n').slice(-2).join('\n'));

    r = await sshExec('cd /opt/pixel-todo && docker compose up -d 2>&1');
    console.log(r.out.trim().split('\n').slice(-3).join('\n'));

    // Wait for startup
    console.log('\n=== Waiting 90s for startup... ===');
    await new Promise(resolve => setTimeout(resolve, 90000));

    // Check logs for Nacos registration
    console.log('\n=== Check Nacos in logs ===');
    r = await sshExec('grep -i nacos /opt/pixel-todo/logs/spring.log 2>/dev/null | tail -20');
    console.log(r.out || 'No Nacos log entries');

    // Check for Nacos registration keywords
    console.log('\n=== Check discovery in logs ===');
    r = await sshExec('grep -iE "nacos|discovery|register" /opt/pixel-todo/logs/spring.log 2>/dev/null | tail -15');
    console.log(r.out || 'No matching log entries');

    // Check API
    console.log('\n=== API test ===');
    r = await sshExec('curl -s http://localhost:8080/api/user/login -X POST -H "Content-Type: application/json" -d "{}"');
    console.log(r.out);

    // Check Nacos API for registered services
    console.log('\n=== Nacos service list ===');
    r = await sshExec('curl -s http://localhost:8848/nacos/v1/ns/service/list?pageNo=1\\&pageSize=10 2>&1');
    console.log(r.out);

    console.log('\n=== DONE ===');
    try { fs.unlinkSync(apPath); } catch(e) {}
}

main().catch(e => { console.error(e); try { fs.unlinkSync(apPath); } catch(e2) {} });
