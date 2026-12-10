#!/usr/bin/env sh
# 关闭本项目占用的端口（默认 3000），行为与 stop-server.bat 一致
# 用法: ./stop-server.sh [端口]

PORT="${1:-3000}"

# 找出监听该端口的 PID 并去重
PIDS=$(netstat -ano -p tcp 2>/dev/null | awk -v port="$PORT" '
    $1 == "TCP" && $4 == "LISTENING" {
        n = split($2, addr, ":")
        if (addr[n] == port) print $5
    }' | sort -u)

if [ -z "$PIDS" ]; then
    echo "[INFO] No server is listening on port $PORT."
else
    for pid in $PIDS; do
        # 只处理 Node.js 进程，避免误杀
        if ! tasklist //FI "PID eq $pid" //NH 2>/dev/null | grep -qi "node"; then
            echo "[SKIP] PID $pid on port $PORT is not a Node.js process."
            continue
        fi

        echo "[STOP] Node.js PID $pid on port $PORT ..."
        if taskkill //PID "$pid" //F >/dev/null 2>&1; then
            echo "[OK] PID $pid stopped."
        else
            echo "[FAIL] Could not stop PID $pid. Try running as administrator."
        fi
    done
    echo "Done."
fi

# 留出时间查看输出，等同于原脚本的 ping 延时
sleep 4
