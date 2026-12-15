
const express = require("express");
const router = express.Router();
const db = require("../db");
const bcrypt = require("bcryptjs");

// Çalışanları listele
router.get("/", (req, res) => {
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
});

// Yeni çalışan ekle
router.post("/", (req, res) => {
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
});

router.get("/test", (req, res) => {
    res.send("Employees route çalışıyor!");
});
module.exports = router;
