# Deploy using Docker Compose

## 1. Install Docker, Nginx, and Certbot

SSH into your droplet and install the required packages:

- Set up Docker's `apt` repository and install it's packages.

```bash
# Add Docker's official GPG key:
sudo apt update
sudo apt install ca-certificates curl
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc

# Add the repository to Apt sources:
sudo tee /etc/apt/sources.list.d/docker.sources <<EOF
Types: deb
URIs: https://download.docker.com/linux/ubuntu
Suites: $(. /etc/os-release && echo "${UBUNTU_CODENAME:-$VERSION_CODENAME}")
Components: stable
Architectures: $(dpkg --print-architecture)
Signed-By: /etc/apt/keyrings/docker.asc
EOF

sudo apt update
sudo apt install docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
```

- Install the Docker packages.

```bash
sudo apt install -y nginx git
```

Ensure Docker runs on boot:

```bash
sudo systemctl enable --now docker
```

---

## 2. Clone your code

```bash
cd /home/deities
git clone https://github.com/DeitiesTechnologies/deploy-api
```

## 3. Create Docker Files

Inside `/home/deities/deploy-api`, you need three essential files: a `Dockerfile`, a `.env` file, and `compose.yaml`.

### A. `Dockerfile`

Create this to tell Docker how to build your application:

```bash
nano Dockerfile
```

```dockerfile
FROM node:24-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --production
COPY . .
EXPOSE 3000
CMD ["node", "app/server.js"]
```

### B. `.env`

Store your secure passwords here. Docker Compose will read them automatically.

```bash
nano .env
```

```ini
# Postgres Settings
POSTGRES_USER=deploy_user
POSTGRES_PASSWORD=Passw0rd
POSTGRES_DB=deploy

# pgAdmin Settings
PGADMIN_DEFAULT_EMAIL=admin@deploy.com
PGADMIN_DEFAULT_PASSWORD=$POSTGRES_PASSWORD

# Node App Settings
PORT=8888
DATABASE_URL=postgres://$POSTGRES_USER:$POSTGRES_PASSWORD@db:5432/$POSTGRES_DB
REDIS_URL=redis://redis:6379
```

### C. `compose.yaml`

```bash
nano compose.yaml
```

```yaml
services:
  app:
    build: .
    restart: always
    env_file: .env
    ports:
      - "127.0.0.1:3000:${PORT}"
    depends_on:
      - db
      - redis

  db:
    image: postgres:18-alpine
    restart: always
    env_file: .env
    volumes:
      - pgdata:/var/lib/postgresql/data

  redis:
    image: redis:7-alpine
    restart: always
    volumes:
      - redisdata:/data

  pgadmin:
    image: dpage/pgadmin4
    restart: always
    env_file: .env
    ports:
      - "127.0.0.1:5050:80"
    depends_on:
      - db

  redis-commander:
    image: rediscommander/redis-commander:latest
    restart: always
    environment:
      - REDIS_HOSTS=local:redis:6379
      - URL_PREFIX=redis
    ports:
      - "127.0.0.1:8081:8081"
    depends_on:
      - redis

volumes:
  pgdata:
  redisdata:
```

## 4. Start the Docker Stack

```bash
sudo docker compose up -d --build
```

---

## 5. Configure Nginx Reverse Proxies

```bash
sudo nano /etc/nginx/sites-available/docker-deploy
```

```nginx
server {
    listen 80;
    server_name deitiestech.com;
    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }

    location /pgadmin {
        proxy_pass http://127.0.0.1:5050;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Script-Name /;
    }

    location /redis {
        proxy_pass http://127.0.0.1:8081;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

Enable the config and restart Nginx:

```bash
sudo ln -s /etc/nginx/sites-available/docker /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

---

## 6. Secure Everything with Let's Encrypt

Use Certbot to secure all three subdomains at once.

```bash
sudo certbot --nginx -d deitiestech.com
```

Follow the prompts. Certbot will automatically rewrite your Nginx config to enforce HTTPS for all three endpoints.

---

## How to Update Your App in the Future

```bash
cd /home/deities/deploy-api
git pull
sudo docker compose up -d --build app
```
