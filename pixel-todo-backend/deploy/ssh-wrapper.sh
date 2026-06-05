#!/bin/bash
# SSH wrapper with password via SSH_ASKPASS
export SSH_PASSWORD="$1"
HOST="$2"
USER="$3"
shift 3
CMD="$@"

# Create askpass script
ASKPASS_SCRIPT="/tmp/ssh-askpass-$$.sh"
cat > "$ASKPASS_SCRIPT" << 'ASKEOF'
#!/bin/bash
echo "$SSH_PASSWORD"
ASKEOF
chmod +x "$ASKPASS_SCRIPT"

export SSH_ASKPASS="$ASKPASS_SCRIPT"
export SSH_ASKPASS_REQUIRE=force
export DISPLAY=dummy:0

setsid "C:/Windows/System32/OpenSSH/ssh.exe" \
    -o StrictHostKeyChecking=no \
    -o UserKnownHostsFile=/dev/null \
    "${USER}@${HOST}" "$CMD" 2>&1

rm -f "$ASKPASS_SCRIPT"
