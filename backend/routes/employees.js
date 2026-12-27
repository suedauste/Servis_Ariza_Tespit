
const express = require("express");
const router = express.Router();
const db = require("../db");
const bcrypt = require("bcryptjs");
const { verifyToken, authorizeRoles } = require("../middleware/auth");

// Çalışanları listele
router.get(
    "/",
    verifyToken,
    authorizeRoles("admin", "employee"),
    (req, res) => {
        const sql = `
            SELECT
                employees.id,
                employees.user_id,
                employees.first_name,
                employees.last_name,
                employees.job_title,
                employees.phone,
                users.email
            FROM employees
            JOIN users ON employees.user_id = users.id
        `;

        db.query(sql, (err, results) => {
            if (err) {
                return res.status(500).json({ error: err.message });
            }

            res.json(results);
        });
    }
);

// Yeni çalışan ekle (Sadece admin)
router.post(
    "/",
    verifyToken,
    authorizeRoles("admin"),
    (req, res) => {
        const {
            email,
            password,
            first_name,
            last_name,
            job_title,
            phone
        } = req.body;

        if (!email || !password || !first_name || !last_name || !job_title) {
            return res.status(400).json({
                message: "Zorunlu alanları doldurmalısınız."
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                message: "Şifre en az 8 karakter olmalıdır."
            });
        }

        const validJobs = [
            "technician",
            "service_advisor",
            "mechanic",
            "body_paint"
        ];

        if (!validJobs.includes(job_title)) {
            return res.status(400).json({
                message: "Geçersiz çalışan görevi."
            });
        }

        bcrypt.hash(password, 10, (hashErr, hashedPassword) => {
            if (hashErr) {
                return res.status(500).json({
                    error: "Şifre güvenli şekilde işlenemedi."
                });
            }

            db.beginTransaction((err) => {
                if (err) {
                    return res.status(500).json({ error: err.message });
                }

                const userSql = `
                    INSERT INTO users (email, password_hash, role)
                    VALUES (?, ?, 'employee')
                `;

                db.query(userSql, [email, hashedPassword], (err, userResult) => {
                    if (err) {
                        return db.rollback(() => {
                            res.status(500).json({ error: err.message });
                        });
                    }

                    const employeeSql = `
                        INSERT INTO employees
                        (user_id, first_name, last_name, job_title, phone)
                        VALUES (?, ?, ?, ?, ?)
                    `;

                    db.query(
                        employeeSql,
                        [
                            userResult.insertId,
                            first_name,
                            last_name,
                            job_title,
                            phone || null
                        ],
                        (err, employeeResult) => {
                            if (err) {
                                return db.rollback(() => {
                                    res.status(500).json({ error: err.message });
                                });
                            }

                            db.commit((err) => {
                                if (err) {
                                    return db.rollback(() => {
                                        res.status(500).json({ error: err.message });
                                    });
                                }

                                res.status(201).json({
                                    message: "Çalışan başarıyla eklendi.",
                                    employeeId: employeeResult.insertId
                                });
                            });
                        }
                    );
                });
            });
        });
    }
);

// Çalışan bilgilerini güncelle (Sadece admin)
router.put(
    "/:id",
    verifyToken,
    authorizeRoles("admin"),
    (req, res) => {
        const { id } = req.params;
        const {
            first_name,
            last_name,
            job_title,
            phone,
            email
        } = req.body;

        const validJobs = [
            "technician",
            "service_advisor",
            "mechanic",
            "body_paint"
        ];

        if (!first_name || !last_name || !job_title) {
            return res.status(400).json({
                message: "Ad, soyad ve görev zorunludur."
            });
        }

        if (!validJobs.includes(job_title)) {
            return res.status(400).json({
                message: "Geçersiz çalışan görevi."
            });
        }

        const employeeSql = `
            UPDATE employees
            SET first_name = ?, last_name = ?, job_title = ?, phone = ?
            WHERE id = ?
        `;

        db.query(
            employeeSql,
            [first_name, last_name, job_title, phone || null, id],
            (err, result) => {
                if (err) {
                    return res.status(500).json({ error: err.message });
                }

                if (result.affectedRows === 0) {
                    return res.status(404).json({
                        message: "Çalışan bulunamadı."
                    });
                }

                if (!email) {
                    return res.json({
                        message: "Çalışan bilgileri güncellendi."
                    });
                }

                const userSql = `
                    UPDATE users
                    SET email = ?
                    WHERE id = (
                        SELECT user_id
                        FROM employees
                        WHERE employees.id = ?
                    )
                `;

                db.query(userSql, [email, id], (err) => {
                    if (err) {
                        return res.status(500).json({ error: err.message });
                    }

                    res.json({
                        message: "Çalışan bilgileri güncellendi."
                    });
                });
            }
        );
    }
);

// Çalışan sil (Sadece admin)
router.delete(
    "/:id",
    verifyToken,
    authorizeRoles("admin"),
    (req, res) => {
        const { id } = req.params;

        const sql = `
            DELETE FROM employees
            WHERE id = ?
        `;

        db.query(sql, [id], (err, result) => {
            if (err) {
                return res.status(500).json({ error: err.message });
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    message: "Çalışan bulunamadı."
                });
            }

            res.json({
                message: "Çalışan başarıyla silindi."
            });
        });
    }
);

module.exports = router;
