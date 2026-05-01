const express = require('express');
const router = express.Router();
const Queue = require('../models/Queue');
// Store availability in memory
let availability = {
  Doctor: true,
  Bank: true,
  Pharmacy: true,
  General: true,
};

/**
 * @route   GET /api/queue
 * @desc    Get all queue entries sorted by service and position
 */
router.get('/', async (req, res, next) => {
    try {
        const entries = await Queue.find().sort({ service: 1, position: 1 });
        res.status(200).json(entries);
    } catch (err) {
        next(err); // Forward to global error handler
    }
});

/**
 * @route   POST /api/queue
 * @desc    Join the queue for a specific service
 */
router.post('/', async (req, res) => {
    try {
        const { name, service } = req.body;
        const count = await Queue.countDocuments({
            service, position: { $gt: 0 }
        });
        // Generate ticket e.g. BNK-045
        const prefix = service.substring(0, 3).toUpperCase();
        const ticketNo = `${prefix}-${String(count + 1).padStart(3, '0')}`;

        const entry = new Queue({
            name,
            service,
            position: count + 1,
            ticketNo
        });
        await entry.save();
        req.io.emit('queue_updated');
        res.status(201).json(entry);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});
// GET availability
router.get('/availability', (req, res) => {
  res.json(availability);
});

// POST toggle availability
router.post('/availability', (req, res) => {
  const { service, value } = req.body;
  availability[service] = value;
  if (req.io) req.io.emit('availability_updated', availability);
  res.json(availability);
});

/**
 * @route   POST /api/queue/next
 * @desc    Call the next person in the queue for a specific service
 */
router.post('/next', async (req, res, next) => {
    try {
        const { service } = req.body;

        if (!service) {
            return res.status(400).json({ message: 'Service is required.' });
        }

        // 1. Delete the person currently being served
        await Queue.deleteOne({ service, position: 0 });

        // 2. Shift everyone else forward by 1 position
        await Queue.updateMany(
            { service, position: { $gt: 0 } },
            { $inc: { position: -1 } }
        );

        if (req.io) req.io.emit('queue_updated');
        res.status(200).json({ message: 'Next person called successfully.' });
    } catch (err) {
        next(err);
    }
});

/**
 * @route   DELETE /api/queue/:id
 * @desc    Cancel/leave the queue
 */
router.delete('/:id', async (req, res, next) => {
    try {
        const entryId = req.params.id;

        // Find the entry to get its service and position before deleting
        const entry = await Queue.findById(entryId);

        if (!entry) {
            return res.status(404).json({ message: 'Queue entry not found.' });
        }

        // Remove the entry
        await Queue.findByIdAndDelete(entryId);

        // If they were in the waiting line (position > 0), shift people behind them forward
        if (entry.position > 0) {
            await Queue.updateMany(
                { service: entry.service, position: { $gt: entry.position } },
                { $inc: { position: -1 } }
            );
        }

        if (req.io) req.io.emit('queue_updated');
        res.status(200).json({ message: 'Successfully removed from queue.' });
    } catch (err) {
        next(err);
    }
});
module.exports = router;