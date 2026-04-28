const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');

const ADMIN_PASSWORD = '9353'; // Change this!
const SECRET = 'kartik';  // Change this!

router.post('/login', (req, res) => {
    const { password } = req.body;
    if (password === ADMIN_PASSWORD) {
        const token = jwt.sign({ role: 'admin' }, SECRET, { expiresIn: '8h' });
        res.json({ token });
    } else {
        res.status(401).json({ message: 'Wrong password' });
    }
});

module.exports = router;
