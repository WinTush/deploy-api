# Deploy using Systemd

## 1. Initial Setup

SSH into your server and install the necessary software:

```bash
sudo apt update
sudo apt install -y nodejs npm nginx git
```

## 2. Prepare the Application Directory

```bash
sudo adduser deities
```

```bash
git clone https://github.com/DeitiesTechnologies/deploy-api
```

## 3. Configure Systemd Service

Create the service file:

```bash
sudo nano /etc/systemd/system/deploy-api.service
```

Paste the following:

```ini
[Unit]
Description=Deploy API
After=network.target

[Service]
User=deities
Group=deities
WorkingDirectory=/home/deities/deploy-api
ExecStart=/usr/bin/node app/server.js
Restart=always
EnvironmentFile=/home/deities/deploy-api/.env
Environment=NODE_ENV=production
Environment=PORT=8888

[Install]
WantedBy=multi-user.target
```

Enable and start the service:

```bash
sudo systemctl daemon-reload
sudo systemctl enable deploy-api
sudo systemctl start deploy-api
```

## 4. Configure Nginx

```bash
sudo nano /etc/nginx/sites-available/deploy-api
```

Paste this configuration:

```nginx
server {
    listen 80;
    server_name deitiestech.com;

    location / {
        proxy_pass http://localhost:8888;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

Enable the site and restart Nginx:

```bash
sudo ln -s /etc/nginx/sites-available/deploy-api /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

## 5. Secure with Let’s Encrypt

Install Certbot

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx
```

## Security Checklist Review

```bash
sudo ufw allow 'Nginx Full'
sudo ufw enable
```
