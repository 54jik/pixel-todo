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

const dockerfile = `FROM openjdk:8-jre-slim

WORKDIR /app

COPY pixel-todo-backend-1.0.0.jar app.jar

RUN groupadd -r appgroup && useradd -r -g appgroup appuser
RUN mkdir -p /app/logs && chown -R appuser:appgroup /app/logs
RUN chown -R appuser:appgroup /app
USER appuser

EXPOSE 8080

ENTRYPOINT ["java", "-jar", "app.jar"]
`;

async function main() {
    // Step 1: Fix permission on host
    console.log('=== Fix logs directory permission ===');
    let r = await sshExec('chown -R 999:999 /opt/pixel-todo/logs');
    console.log('chown:', r.err || 'OK');

    // Step 2: Write updated Dockerfile via base64
    console.log('=== Update Dockerfile ===');
    const b64 = Buffer.from(dockerfile).toString('base64');
    r = await sshExec(`echo '${b64}' | base64 -d > /opt/pixel-todo/Dockerfile`);
    console.log('Write:', r.err || 'OK');

    r = await sshExec('cat /opt/pixel-todo/Dockerfile');
    console.log(r.out);

    // Step 3: Rebuild and restart
    console.log('=== Rebuild and restart ===');
    r = await sshExec('cd /opt/pixel-todo && docker compose down 2>&1');
    console.log('Down:', r.out.trim().split('\n').slice(-2).join('\n'));

    r = await sshExec('cd /opt/pixel-todo && docker compose up -d --build 2>&1');
    const lines = r.out.trim().split('\n');
    console.log(lines.slice(-3).join('\n'));

    // Step 4: Wait 90s for Spring Boot startup
    console.log('=== Waiting 90s for startup... ===');
    await new Promise(resolve => setTimeout(resolve, 90000));

    // Step 5: Check results
    console.log('\n=== Log files ===');
    r = await sshExec('ls -la /opt/pixel-todo/logs/');
    console.log(r.out);

    console.log('=== Log tail ===');
    r = await sshExec('tail -30 /opt/pixel-todo/logs/spring.log 2>/dev/null || echo "No spring.log yet"');
    console.log(r.out);

    console.log('=== API test ===');
    r = await sshExec('curl -s http://localhost:8080/api/user/login -X POST -H "Content-Type: application/json" -d "{}"');
    console.log(r.out);

    console.log('\n=== Container logs tail ===');
    r = await sshExec('docker logs pixel-todo-backend --tail 5 2>&1');
    console.log(r.out);

    console.log('\n=== DONE ===');
    try { fs.unlinkSync(apPath); } catch(e) {}
}

main().catch(e => { console.error(e); try { fs.unlinkSync(apPath); } catch(e2) {} });
