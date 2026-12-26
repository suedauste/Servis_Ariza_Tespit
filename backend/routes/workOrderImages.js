const express = require("express");
const router = express.Router();
const db = require("../db");

// GET - Tüm iş emri fotoğraflarını listele
router.get("/", (req, res) => {
    const sql = `
        SELECT
            i.*,
            u.email AS uploaded_by_email
        FROM work_order_images i
        LEFT JOIN users u ON i.uploaded_by = u.id
        ORDER BY i.uploaded_at DESC
    `;

    db.query(sql, (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

// GET - Belirli iş emrinin fotoğraflarını listele
router.get("/work-order/:workOrderId", (req, res) => {
    const sql = `
        SELECT
            i.*,
            u.email AS uploaded_by_email
        FROM work_order_images i
        LEFT JOIN users u ON i.uploaded_by = u.id
        WHERE i.work_order_id = ?
        ORDER BY i.uploaded_at DESC
    `;

    db.query(sql, [req.params.workOrderId], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

// POST - Yeni fotoğraf kaydı oluştur
router.post("/", (req, res) => {
    const { work_order_id, uploaded_by, image_path, image_type } = req.body;

    const validTypes = ["before", "during", "after"];

    if (!work_order_id || !image_path || !image_path.trim() ||
        !validTypes.includes(image_type)) {
        return res.status(400).json({
            message: "İş emri, fotoğraf yolu ve geçerli fotoğraf türü zorunludur."
        });
    }

    const sql = `
        INSERT INTO work_order_images
        (work_order_id, uploaded_by, image_path, image_type)
        VALUES (?, ?, ?, ?)
    `;

    db.query(
        sql,
        [work_order_id, uploaded_by || null, image_path.trim(), image_type],
        (err, result) => {
            if (err) return res.status(500).json({ error: err.message });

            res.status(201).json({
                message: "Fotoğraf kaydı başarıyla oluşturuldu.",
                imageId: result.insertId
            });
        }
    );
});

// DELETE - Fotoğraf kaydını sil
router.delete("/:id", (req, res) => {
    db.query(
        "DELETE FROM work_order_images WHERE id = ?",
        [req.params.id],
        (err, result) => {
            if (err) return res.status(500).json({ error: err.message });

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    message: "Fotoğraf kaydı bulunamadı."
                });
            }

            res.json({ message: "Fotoğraf kaydı başarıyla silindi." });
        }
    );
});

module.exports = router;