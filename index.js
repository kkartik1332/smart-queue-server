require('dotenv').config();
const dns = require('dns');
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const cors = require('cors');
const queueRoutes = require('./routes/queue');
const authRoutes = require('./routes/auth');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
    cors: {
        origin: process.env.CLIENT_URL || '*',
        methods: ['GET', 'POST', 'DELETE']
    }
});

app.use(cors({
    origin: process.env.CLIENT_URL || '*'
}));
app.use(express.json());

// Make io accessible in routes
app.use((req, res, next) => {
    req.io = io;
    next();
});

app.use('/api/auth', authRoutes);
app.use('/api/queue', queueRoutes);

io.on('connection', (socket) => {
    console.log('User connected:', socket.id);
    socket.on('disconnect', () => {
        console.log('User disconnected:', socket.id);
    });
});

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI;

if (!MONGO_URI) {
    console.error('Missing MONGO_URI in environment. Check .env and process.env.');
    process.exit(1);
}

if (MONGO_URI.startsWith('mongodb+srv://')) {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
    console.log('Forced DNS servers for SRV lookup:', dns.getServers());
}

console.log('Connecting to MongoDB...', MONGO_URI.startsWith('mongodb+srv://') ? 'using SRV' : MONGO_URI);

mongoose.connect(MONGO_URI, {
    serverSelectionTimeoutMS: 10000,
})
    .then(() => {
        console.log('DB Connected');
        server.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });
    })
    .catch((err) => {
        console.error('DB Error:', err);
    });

