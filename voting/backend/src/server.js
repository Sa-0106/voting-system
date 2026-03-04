require('dotenv').config();
const app = require('./app');
const http = require('http');

const PORT = process.env.PORT || 5000;

const server = http.createServer(app);

server.listen(PORT, () => {
    console.log(`\n🚀  Voting System API running on http://localhost:${PORT}`);
    console.log(`📋  Health check: http://localhost:${PORT}/health`);
    console.log(`🌎  Environment: ${process.env.NODE_ENV || 'development'}\n`);
});

server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
        console.error(`❌  Port ${PORT} is already in use`);
        process.exit(1);
    }
    throw err;
});
