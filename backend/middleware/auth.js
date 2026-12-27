const jwt = require("jsonwebtoken");

// Token doğrulama middleware'i
const verifyToken = (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            message: "Erişim reddedildi. Token bulunamadı."
        });
    }

    const token = authHeader.split(" ")[1];

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        req.user = decoded;

        next();
    } catch (error) {
        return res.status(401).json({
            message: "Geçersiz veya süresi dolmuş token."
        });
    }
};

// Rol kontrol middleware'i
const authorizeRoles = (...roles) => {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return res.status(403).json({
                message: "Bu işlem için yetkiniz yok."
            });
        }

        next();
    };
};

module.exports = { verifyToken, authorizeRoles };