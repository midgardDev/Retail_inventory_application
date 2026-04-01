module.exports = {
  apps: [
    {
      name: "paltech-backend",
      script: "npm",
      args: "run dev",
      cwd: "C:/Users/PC/PALTECH-Backend",
      env: {
        NODE_ENV: "development",
      },
      autorestart: true,
      watch: false,
      instances: 1,
    },
    {
      name: "paltech-frontend",
      script: "npm",
      args: "start",
      cwd: "C:/Users/PC/paltech-frontend",
      env: {
        BROWSER: "none",
        PORT: 3000,
      },
      autorestart: true,
      watch: false,
      instances: 1,
    },
  ],
};
