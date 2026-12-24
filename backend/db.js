const mysql = require("mysql2");
require("dotenv").config();

const db = mysql.createConnection({
    host: "localhost",
    user: "root",
    password: process.env.DB_PASSWORD,
    database: "servis_ariza_tespit",
    allowPublicKeyRetrieval: true
});

db.connect((err) => {
    if (err) {
        console.error("MySQL bağlantı hatası:", err.message);
        return;
    }

    console.log("MySQL bağlantısı başarılı!");
});

module.exports = db;