module.exports = {
  apps: [{
    name: "pm2-server",
    script: "server.js",
    watch: true,
    instances: 1,
    autorestart: true,
    max_memory_restart: '200M',
    env: {
      NODE_ENV: "development"
    },
    env_production: {
      NODE_ENV: "production"
    }
  }]
};
