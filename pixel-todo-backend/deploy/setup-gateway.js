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

// Updated nginx config: /api/ now proxies to gateway instead of backend directly
const nginxConf = `server {
    listen 80;
    server_name _;

    root /usr/share/nginx/html/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api/ {
        proxy_pass http://host.docker.internal:8081/api/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_connect_timeout 30s;
        proxy_read_timeout 60s;
    }
}
`;

const gatewayCompose = `version: "3.8"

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
      - my-network
    extra_hosts:
      - "host.docker.internal:host-gateway"

networks:
  my-network:
    external: true
`;

async function main() {
    // Step 1: Update nginx config
    console.log('=== Update nginx config ===');
    const nginxB64 = Buffer.from(nginxConf).toString('base64');
    let r = await sshExec(`echo '${nginxB64}' | base64 -d > /opt/docker/nginx.conf`);
    console.log('Nginx write:', r.err || 'OK');

    // Step 2: Create gateway directory and files on server
    console.log('=== Create gateway directory ===');
    r = await sshExec('mkdir -p /opt/pixel-todo-gateway');
    console.log(r.err || 'OK');

    // Write gateway Dockerfile
    const gwDockerfile = `FROM openjdk:8-jre-slim
WORKDIR /app
COPY pixel-todo-gateway-1.0.0.jar app.jar
EXPOSE 8081
ENTRYPOINT ["java", "-jar", "app.jar"]
`;
    const dfB64 = Buffer.from(gwDockerfile).toString('base64');
    r = await sshExec(`echo '${dfB64}' | base64 -d > /opt/pixel-todo-gateway/Dockerfile`);
    console.log('Dockerfile:', r.err || 'OK');

    // Write gateway compose
    const composeB64 = Buffer.from(gatewayCompose).toString('base64');
    r = await sshExec(`echo '${composeB64}' | base64 -d > /opt/pixel-todo-gateway/docker-compose.yml`);
    console.log('Compose:', r.err || 'OK');

    // Step 3: Reload nginx
    console.log('=== Reload nginx ===');
    r = await sshExec('docker exec pixel-todo-nginx nginx -s reload 2>&1');
    console.log(r.out.trim());

    // Verify nginx config
    console.log('\n=== Nginx proxy_pass ===');
    r = await sshExec("grep 'proxy_pass' /opt/docker/nginx.conf");
    console.log(r.out);

    // Step 4: Test current nginx (will fail until gateway is deployed)
    console.log('\n=== Test API through nginx ===');
    r = await sshExec('curl -s -o /dev/null -w "%{http_code}" http://localhost/api/user/login -X POST -H "Content-Type: application/json" -d "{}"');
    console.log('Status:', r.out, '(expected 502 - gateway not running yet)');

    console.log('\n=== Server setup DONE ===');
    console.log('Gateway files ready at /opt/pixel-todo-gateway/');
    console.log('');
    console.log('Next steps:');
    console.log('1. In IDE: cd pixel-todo-gateway && mvn clean package -DskipTests');
    console.log('2. Upload pixel-todo-gateway-1.0.0.jar to server /opt/pixel-todo-gateway/');
    console.log('3. On server: cd /opt/pixel-todo-gateway && docker compose up -d --build');

    try { fs.unlinkSync(apPath); } catch(e) {}
}

main().catch(e => { console.error(e); try { fs.unlinkSync(apPath); } catch(e2) {} });
