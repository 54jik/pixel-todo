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

function scpUpload(localFile, remoteDest) {
    return new Promise((resolve) => {
        const child = spawn('C:/Windows/System32/OpenSSH/scp.exe', [
            '-o', 'StrictHostKeyChecking=no',
            '-o', 'UserKnownHostsFile=/dev/null',
            '-r', localFile, `root@192.168.153.128:${remoteDest}`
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

async function main() {
    const projectRoot = 'C:/Users/Administrator/Desktop/像素待办App可行性研究报告/pixel-todo-backend';

    // Clean and create fresh dir
    console.log('=== Prepare server directory ===');
    let r = await sshExec('rm -rf /opt/pixel-todo-gateway && mkdir -p /opt/pixel-todo-gateway');
    console.log(r.err || 'OK');

    // Upload gateway source files
    console.log('\n=== Upload gateway source ===');
    r = await scpUpload(
        `${projectRoot}/pixel-todo-gateway/pom.xml`,
        '/opt/pixel-todo-gateway/'
    );
    console.log('pom.xml:', r.err || 'OK');

    r = await scpUpload(
        `${projectRoot}/pixel-todo-gateway/src/`,
        '/opt/pixel-todo-gateway/'
    );
    console.log('src:', r.err || 'OK');

    // Write multi-stage Dockerfile on server (builds JAR inside Docker)
    console.log('\n=== Write multi-stage Dockerfile ===');
    const dockerfile = `FROM maven:3.8-openjdk-8-slim AS build
WORKDIR /build
COPY pom.xml .
RUN mvn dependency:go-offline -B -q || true
COPY src ./src
RUN mvn package -DskipTests -B -q

FROM openjdk:8-jre-slim
WORKDIR /app
COPY --from=build /build/target/*.jar app.jar
EXPOSE 8081
ENTRYPOINT ["java", "-jar", "app.jar"]
`;
    const dfB64 = Buffer.from(dockerfile).toString('base64');
    r = await sshExec(`echo '${dfB64}' | base64 -d > /opt/pixel-todo-gateway/Dockerfile`);
    console.log('Dockerfile:', r.err || 'OK');

    // Write docker-compose with correct network
    console.log('\n=== Write docker-compose.yml ===');
    const compose = `version: "3.8"

services:
  pixel-todo-gateway:
    build:
      context: .
      dockerfile: Dockerfile
    container_name: pixel-todo-gateway
    ports:
      - "8081:8081"
    restart: always
    networks:
      - docker_my-network

networks:
  docker_my-network:
    external: true
`;
    const composeB64 = Buffer.from(compose).toString('base64');
    r = await sshExec(`echo '${composeB64}' | base64 -d > /opt/pixel-todo-gateway/docker-compose.yml`);
    console.log('Compose:', r.err || 'OK');

    // Build and start
    console.log('\n=== Building gateway (Docker multi-stage, ~3-5 minutes)... ===');
    r = await sshExec('cd /opt/pixel-todo-gateway && docker compose up -d --build 2>&1');
    const lines = r.out.trim().split('\n');
    console.log(lines.slice(-15).join('\n'));

    // Check build result
    console.log('\n=== Build exit code: ' + r.code + ' ===');
    if (r.err) {
        console.log('Stderr:', r.err.slice(-500));
    }

    // Wait for gateway to be ready
    console.log('\n=== Waiting 60s for gateway startup... ===');
    await new Promise(resolve => setTimeout(resolve, 60000));

    console.log('\n=== Gateway container status ===');
    r = await sshExec('docker ps --filter name=pixel-todo-gateway --format "{{.Status}}"');
    console.log(r.out.trim());

    console.log('\n=== Gateway logs ===');
    r = await sshExec('docker logs pixel-todo-gateway --tail 20 2>&1');
    console.log(r.out);

    console.log('\n=== Test: frontend -> nginx -> gateway -> backend ===');
    r = await sshExec('curl -s http://localhost/api/user/login -X POST -H "Content-Type: application/json" -d "{}"');
    console.log(r.out);

    console.log('\n=== Nacos: gateway registered? ===');
    r = await sshExec('grep -i "nacos registry" /opt/pixel-todo/logs/spring.log 2>/dev/null | tail -3');
    console.log(r.out);

    console.log('\n=== DONE ===');
    try { fs.unlinkSync(apPath); } catch(e) {}
}

main().catch(e => { console.error(e); try { fs.unlinkSync(apPath); } catch(e2) {} });
