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

async function main() {
    // 1. Check container status and network
    console.log('=== 容器状态 ===');
    let r = await sshExec('docker ps --filter name=pixel-todo-backend --format "{{.Status}}"');
    console.log('Backend:', r.out.trim());

    // 2. Check backend logs for nacos/discovery
    console.log('\n=== 后端日志中Nacos相关内容 ===');
    r = await sshExec('grep -in "nacos\\|discovery\\|register\\|error" /opt/pixel-todo/logs/spring.log 2>/dev/null | tail -40');
    console.log(r.out || 'No matches');

    // 3. Check container can reach Nacos
    console.log('\n=== 容器到Nacos网络连通性 ===');
    r = await sshExec('docker exec pixel-todo-backend wget -qO- --timeout=3 http://nacos:8848/nacos/v1/ns/operator/servers 2>&1 || docker exec pixel-todo-backend curl -s --connect-timeout 3 http://nacos:8848/nacos/v1/ns/operator/servers 2>&1');
    console.log(r.out);

    // 4. Check Nacos auth
    console.log('\n=== Nacos服务列表（带认证） ===');
    r = await sshExec('curl -s -u nacos:nacos http://localhost:8848/nacos/v1/ns/service/list?pageNo=1\\&pageSize=10 2>&1');
    console.log(r.out);

    // 5. Check JAR's actual bootstrap-dev.yml content
    console.log('\n=== JAR中bootstrap-dev.yml内容 ===');
    r = await sshExec('docker exec pixel-todo-backend unzip -p /app/app.jar BOOT-INF/classes/bootstrap-dev.yml 2>/dev/null');
    console.log(r.out);

    // 6. Check ENV vars in container
    console.log('\n=== 容器环境变量 ===');
    r = await sshExec('docker exec pixel-todo-backend sh -c "env | grep -i nacos"');
    console.log(r.out);

    try { fs.unlinkSync(apPath); } catch(e) {}
}
main().catch(e => { console.error(e); try { fs.unlinkSync(apPath); } catch(e2) {} });
