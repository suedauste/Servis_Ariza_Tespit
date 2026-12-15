const express = require("express");
const router = express.Router();
const db = require("../db");

// Müşterileri listele
router.get("/", (req, res) => {
    const sql = "SELECT * FROM customers";

    db.query(sql, (err, results) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }

        res.json(results);
    });
});

// Yeni müşteri ekle
router.post("/", (req, res) => {
    const { first_name, last_name, phone, address } = req.body;

    if (!first_name || !last_name) {
        return res.status(400).json({
            message: "Ad ve soyad zorunludur."
        });
    }

    const sql = `
        INSERT INTO customers (first_name, last_name, phone, address)
        VALUES (?, ?, ?, ?)
    `;

    db.query(sql, [first_name, last_name, phone, address], (err, result) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }

        res.status(201).json({
            message: "Müşteri başarıyla eklendi.",
            customerId: result.insertId
        });
    });
});

module.exports = router;