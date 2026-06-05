#!/bin/bash
# ============================================
# Pixel Todo 前后端一键部署脚本
# 用法:
#   服务器上执行:        bash /opt/pixel-todo/deploy.sh
#   本地构建+上传:       bash deploy.sh --build
#   只部署后端:          bash deploy.sh --backend
#   只部署前端:          bash deploy.sh --frontend
# ============================================
set -e

# ==================== 配置 ====================
SERVER_DIR="/opt/pixel-todo"
WEB_DIR="/opt/pixel-todo-web"
DOCKER_DIR="/opt/docker"
BACKEND_PORT=8080
SERVER_IP="192.168.153.128"
SERVER_USER="root"

# 脚本自身所在目录（部署文件也在这里）
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

# CACHE_BUST: 用时间戳强制 Docker 重建 COPY 之后的层
CACHE_BUST=$(date +%s)

# ==================== 参数解析 ====================
DO_BUILD=false
DO_BACKEND=true
DO_FRONTEND=true

for arg in "$@"; do
    case $arg in
        --build)   DO_BUILD=true ;;
        --backend) DO_FRONTEND=false ;;
        --frontend) DO_BACKEND=false ;;
    esac
done

echo "============================================"
echo "  Pixel Todo 部署脚本"
echo "  CACHE_BUST: ${CACHE_BUST}"
echo "  后端: $([ "$DO_BACKEND" = true ] && echo '是' || echo '否')"
echo "  前端: $([ "$DO_FRONTEND" = true ] && echo '是' || echo '否')"
echo "============================================"

# ==================== 本地构建+上传 ====================
if [ "$DO_BUILD" = true ]; then
    PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
    PARENT_DIR="$(dirname "$PROJECT_DIR")"
    WEB_PROJECT="${PARENT_DIR}/pixel-todo-web"

    echo ""
    echo "[构建] 开始本地构建..."

    # 构建后端 JAR
    echo "[构建] 编译后端 (mvn clean package -DskipTests)..."
    cd "${PROJECT_DIR}"
    mvn clean package -DskipTests -q
    echo "  -> JAR 构建完成"

    # 构建前端
    if [ "$DO_FRONTEND" = true ] && [ -d "${WEB_PROJECT}" ]; then
        echo "[构建] 编译前端 (npm run build)..."
        cd "${WEB_PROJECT}"
        npm install --silent
        npm run build
        echo "  -> 前端构建完成: ${WEB_PROJECT}/dist/"
    fi

    # 打包上传文件
    echo "[上传] 上传文件到 ${SERVER_USER}@${SERVER_IP}..."
    DEPLOY_TMP="/tmp/pixel-todo-deploy-${CACHE_BUST}"
    mkdir -p "${DEPLOY_TMP}"

    if [ "$DO_BACKEND" = true ]; then
        cp "${PROJECT_DIR}/target/pixel-todo-backend-1.0.0.jar" "${DEPLOY_TMP}/"
        cp "${SCRIPT_DIR}/Dockerfile.server"  "${DEPLOY_TMP}/Dockerfile"
        cp "${SCRIPT_DIR}/docker-compose.yml"  "${DEPLOY_TMP}/"
        cp "${SCRIPT_DIR}/logback-spring.xml"  "${DEPLOY_TMP}/"
        cp "${SCRIPT_DIR}/deploy.sh"           "${DEPLOY_TMP}/"
    fi

    if [ "$DO_FRONTEND" = true ] && [ -d "${WEB_PROJECT}/dist" ]; then
        cp -r "${WEB_PROJECT}/dist" "${DEPLOY_TMP}/"
    fi

    echo "  -> ${DEPLOY_TMP}/ -> ${SERVER_USER}@${SERVER_IP}:/tmp/pixel-todo-deploy/"
    scp -r "${DEPLOY_TMP}" "${SERVER_USER}@${SERVER_IP}:/tmp/pixel-todo-deploy/"
    rm -rf "${DEPLOY_TMP}"

    echo "[上传] 完成，在服务器上执行部署..."
    ssh "${SERVER_USER}@${SERVER_IP}" "cd /tmp/pixel-todo-deploy && bash deploy.sh"
    exit 0
fi

# ==================== 服务器端部署 ====================

# 1. 检查 Docker
if ! command -v docker &> /dev/null; then
    echo "[错误] Docker 未安装，请先安装 Docker"
    exit 1
fi

# ==================== 后端部署 ====================
if [ "$DO_BACKEND" = true ]; then
    echo ""
    echo "========== 后端部署 =========="

    # 确定部署文件来源：
    # - 如果从 /tmp/pixel-todo-deploy/ 执行（--build 上传的），用当前目录的文件
    # - 如果从 /opt/pixel-todo/ 执行（服务器日常更新），文件已经在 SCRIPT_DIR 里
    DEPLOY_SRC="${SCRIPT_DIR}"
    if [ -f "$(pwd)/pixel-todo-backend-1.0.0.jar" ]; then
        # 当前目录有 JAR，优先用当前目录（从 --build 上传的场景）
        DEPLOY_SRC="$(pwd)"
    fi
    echo "[后端] 部署文件来源: ${DEPLOY_SRC}"

    # 如果部署来源不是 SERVER_DIR，需要先把文件复制过去
    if [ "${DEPLOY_SRC}" != "${SERVER_DIR}" ]; then
        echo "[后端 1/5] 复制文件到 ${SERVER_DIR}..."
        mkdir -p "${SERVER_DIR}"

        # 只覆盖存在的文件
        for f in pixel-todo-backend-1.0.0.jar Dockerfile docker-compose.yml logback-spring.xml; do
            if [ -f "${DEPLOY_SRC}/${f}" ]; then
                cp "${DEPLOY_SRC}/${f}" "${SERVER_DIR}/"
                echo "  -> ${f}"
            fi
        done

        # 保留 deploy.sh 自身（用新版本覆盖）
        if [ -f "${DEPLOY_SRC}/deploy.sh" ]; then
            cp "${DEPLOY_SRC}/deploy.sh" "${SERVER_DIR}/"
            echo "  -> deploy.sh"
        fi
    else
        echo "[后端] 文件已在 ${SERVER_DIR}，跳过复制"
    fi

    # 日志目录权限（容器内 appuser 需要写权限）
    echo "[后端 2/5] 确保日志目录权限..."
    mkdir -p "${SERVER_DIR}/logs"
    chmod 777 "${SERVER_DIR}/logs"

    # 确保 Docker 网络存在
    echo "[后端 3/5] 检查 Docker 网络..."
    docker network create shared-net 2>/dev/null || true

    # 停止旧容器
    echo "[后端 4/5] 停止旧容器，构建并启动新容器..."
    docker stop pixel-todo-backend 2>/dev/null || true
    docker rm pixel-todo-backend 2>/dev/null || true

    # 构建并启动（CACHE_BUST 确保 COPY 层不被缓存）
    echo "  -> CACHE_BUST=${CACHE_BUST}"
    cd "${SERVER_DIR}"
    CACHE_BUST="${CACHE_BUST}" docker compose build --build-arg "CACHE_BUST=${CACHE_BUST}"
    CACHE_BUST="${CACHE_BUST}" docker compose up -d

    echo "[后端 5/5] 后端容器已启动"
fi

# ==================== 前端部署 ====================
if [ "$DO_FRONTEND" = true ]; then
    echo ""
    echo "========== 前端部署 =========="

    # 前端文件来源（同后端逻辑）
    DIST_SRC="$(pwd)/dist"
    if [ ! -d "${DIST_SRC}" ] && [ -d "${SCRIPT_DIR}/dist" ]; then
        DIST_SRC="${SCRIPT_DIR}/dist"
    fi

    if [ -d "${DIST_SRC}" ]; then
        echo "[前端 1/3] 准备前端目录: ${WEB_DIR}"
        mkdir -p "${WEB_DIR}"

        echo "[前端 2/3] 部署静态文件..."
        rm -rf "${WEB_DIR:?}"/*
        cp -r "${DIST_SRC}/"* "${WEB_DIR}/"
        echo "  -> 静态文件已复制到 ${WEB_DIR}"

        echo "[前端 3/3] 重载 Nginx..."
        NGINX_CONTAINER=$(docker ps --filter "name=pixel-todo-nginx" --format "{{.Names}}" 2>/dev/null | head -1)
        if [ -z "${NGINX_CONTAINER}" ]; then
            NGINX_CONTAINER=$(docker ps --filter "name=nginx" --format "{{.Names}}" 2>/dev/null | head -1)
        fi
        if [ -n "${NGINX_CONTAINER}" ]; then
            docker exec "${NGINX_CONTAINER}" nginx -t && docker exec "${NGINX_CONTAINER}" nginx -s reload
            echo "  -> Nginx 重载完成 (容器: ${NGINX_CONTAINER})"
        else
            echo "  [警告] 未找到运行中的 nginx 容器，请手动重载"
        fi
    else
        echo "  [跳过] 未找到 dist/ 目录"
        echo "  提示: 本地执行 'bash deploy.sh --build' 会自动构建并上传前端"
    fi
fi

# ==================== Nginx API 代理 ====================
if [ "$DO_BACKEND" = true ] && [ -d "${DOCKER_DIR}" ]; then
    echo ""
    echo "========== Nginx API 代理配置 =========="
    NGINX_CONF="${DOCKER_DIR}/nginx/conf.d/pixel-todo.conf"

    mkdir -p "$(dirname "${NGINX_CONF}")"
    cat > "${NGINX_CONF}" << 'NGINXEOF'
# Pixel Todo Backend API 转发
location /api/ {
    proxy_pass http://pixel-todo-backend:8080;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_connect_timeout 60s;
    proxy_read_timeout 60s;
}
NGINXEOF

    echo "  -> Nginx 配置已写入: ${NGINX_CONF}"

    NGINX_CONTAINER=$(docker ps --filter "name=nginx" --format "{{.Names}}" 2>/dev/null | head -1)
    if [ -n "${NGINX_CONTAINER}" ]; then
        docker exec "${NGINX_CONTAINER}" nginx -t && docker exec "${NGINX_CONTAINER}" nginx -s reload
        echo "  -> Nginx 重载完成"
    fi
fi

# ==================== 验证 ====================
echo ""
echo "============================================"
echo "  部署完成!  (CACHE_BUST=${CACHE_BUST})"
echo "============================================"

if [ "$DO_BACKEND" = true ]; then
    echo "后端地址: http://${SERVER_IP}:8080"
    echo ""
    echo "--- 容器状态 ---"
    docker ps --filter "name=pixel-todo-backend" --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
    echo ""
    echo "--- 后端最近日志 ---"
    docker logs pixel-todo-backend --tail 15 2>&1 | tail -10
fi

if [ "$DO_FRONTEND" = true ]; then
    echo ""
    echo "前端地址: http://${SERVER_IP}"
fi

echo ""
echo "--- 快速测试 ---"
sleep 5
if curl -s -o /dev/null -w "%{http_code}" "http://localhost:${BACKEND_PORT}/api/user/login" \
    -X POST -H "Content-Type: application/json" -d '{}' 2>/dev/null | grep -q "200\|400"; then
    echo "后端 API 响应正常"
else
    echo "[注意] 后端可能还在启动中（约需60-90秒），请稍后测试"
fi
