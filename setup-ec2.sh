#!/bin/bash
# setup-ec2.sh
# Script de configuración inicial para EC2 Ubuntu (t3.micro)
# Instala: Node.js 22, nginx, rsync, openssh-client
# Crea usuario deploy sin sudo y directorio web
# Ejecutar como root: sudo bash setup-ec2.sh

set -e

echo "=== [1/6] Swap de 2 GiB ==="
if [ ! -f /swapfile ]; then
  fallocate -l 2G /swapfile
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

echo "=== [2/6] Actualizar paquetes ==="
apt-get update -y
apt-get install -y curl rsync openssh-client nginx

echo "=== [3/6] Instalar Node.js 22 ==="
curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
apt-get install -y nodejs

echo "=== [4/6] Verificar versiones ==="
node -v
npm -v
nginx -v

echo "=== [5/6] Crear usuario deploy sin sudo ==="
if ! id "deploy" &>/dev/null; then
  useradd -m -s /bin/bash deploy
fi

echo "=== [6/6] Crear directorio web y asignar permisos ==="
mkdir -p /var/www/pnksecurity
chown -R deploy:deploy /var/www/pnksecurity
chmod -R 755 /var/www/pnksecurity

# Configurar nginx para servir el frontend
cat > /etc/nginx/sites-available/pnksecurity <<'EOF'
server {
    listen 80;
    server_name _;
    root /var/www/pnksecurity;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /assets/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
EOF

ln -sf /etc/nginx/sites-available/pnksecurity /etc/nginx/sites-enabled/pnksecurity
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl restart nginx
systemctl enable nginx

echo ""
echo "=== Setup completado ==="
echo "Usuario deploy creado sin sudo"
echo "Directorio web: /var/www/pnksecurity"
echo "Nginx corriendo en puerto 80"
echo ""
echo "Siguiente paso: agregar la llave SSH publica de Jenkins al usuario deploy:"
echo "  sudo -u deploy mkdir -p /home/deploy/.ssh"
echo "  sudo -u deploy nano /home/deploy/.ssh/authorized_keys"
echo "  sudo chmod 700 /home/deploy/.ssh"
echo "  sudo chmod 600 /home/deploy/.ssh/authorized_keys"
