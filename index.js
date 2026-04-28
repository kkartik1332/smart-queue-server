require('dotenv').config();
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
        origin: 'http://localhost:3000',
        methods: ['GET', 'POST', 'DELETE']
    }
});

app.use(cors());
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
mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/queueapp')
    .then(() => {
        console.log('DB Connected');
        server.listen(5000, () => {
            console.log('Server running on port 5000');
        });
    })
    .catch((err) => console.log(err));
