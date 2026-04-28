const mongoose = require('mongoose');

const queueSchema = new mongoose.Schema({
    name: { type: String, required: true },
    service: { type: String, required: true },
    position: { type: Number, required: true },
    ticketNo: { type: String },
}, { timestamps: true });

module.exports = mongoose.model('Queue', queueSchema);
