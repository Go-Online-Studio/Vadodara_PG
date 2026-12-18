require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const pool = require("./db");

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = "0.0.0.0";

// Trust the first reverse proxy hop (required on Render for accurate client IP & rate limiting)
app.set("trust proxy", 1);

// Security HTTP headers
app.use(helmet());

// CORS allowlist for GitHub Pages production and local development origins
const ALLOWED_ORIGINS = [
    "https://go-online-studio.github.io",
    "http://127.0.0.1:5500",
    "http://localhost:5500",
    "http://127.0.0.1:3000",
    "http://localhost:3000",
    "http://127.0.0.1:8080",
    "http://localhost:8080"
];
if (process.env.FRONTEND_ORIGIN) {
    ALLOWED_ORIGINS.push(process.env.FRONTEND_ORIGIN.trim());
}

app.use(cors({
    origin(origin, callback) {
        if (!origin || ALLOWED_ORIGINS.includes(origin)) {
            return callback(null, true);
        }
        return callback(new Error("CORS origin not allowed"));
    },
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type"]
}));

// Request body size limit
app.use(express.json({ limit: "16kb" }));

// Rate limiter for public enquiry submissions
const enquiryLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many enquiries submitted. Please try again later."
    }
});

// Helper: sanitize optional text field and enforce max length
function cleanOptionalText(value, maxLen) {
    if (value == null) return null;
    if (typeof value !== "string") return undefined;
    const cleaned = value.replace(/[\u0000-\u001F\u007F]/g, " ").trim();
    if (!cleaned) return null;
    return cleaned.length > maxLen ? false : cleaned;
}

// Helper: validate optional ISO date string (YYYY-MM-DD)
function cleanOptionalDate(value) {
    if (value == null) return null;
    if (typeof value !== "string") return undefined;
    const trimmed = value.trim();
    if (!trimmed) return null;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return false;
    const parsed = new Date(`${trimmed}T00:00:00.000Z`);
    if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== trimmed) {
        return false;
    }
    return trimmed;
}

// Health check API
app.get("/", (req, res) => {
    res.json({
        success: true,
        message: "Vadodara PG Backend is Running!"
    });
});

// Database connectivity check (returns status only; never exposes table records)
app.get("/api/test-db", async (req, res) => {
    try {
        await pool.query("SELECT 1");

        res.json({
            success: true,
            message: "PostgreSQL Database Connected Successfully!"
        });
    } catch (error) {
        console.error("Database connectivity error:", error.code || error.message);

        res.status(500).json({
            success: false,
            message: "Database connection failed"
        });
    }
});

// Enquiry submission API (POST only; no public GET for enquiry records)
app.post("/api/enquiries", enquiryLimiter, async (req, res) => {
    try {
        if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
            return res.status(400).json({
                success: false,
                message: "Invalid request payload"
            });
        }

        const {
            full_name,
            mobile,
            email,
            accommodation,
            occupation,
            room_type,
            move_in_date,
            visit_date,
            requirements
        } = req.body;

        // Validate required fields
        if (typeof full_name !== "string" || typeof mobile !== "string") {
            return res.status(400).json({
                success: false,
                message: "Valid name and mobile number are required"
            });
        }

        const cleanName = full_name.replace(/[\u0000-\u001F\u007F]/g, " ").trim();
        const cleanMobile = mobile.trim();

        if (cleanName.length < 2 || cleanName.length > 120 || !/^[0-9]{10}$/.test(cleanMobile)) {
            return res.status(400).json({
                success: false,
                message: "Valid name and 10-digit mobile number are required"
            });
        }

        // Validate optional fields
        const cleanEmail = cleanOptionalText(email, 160);
        const cleanAccommodation = cleanOptionalText(accommodation, 60);
        const cleanOccupation = cleanOptionalText(occupation, 80);
        const cleanRoomType = cleanOptionalText(room_type, 80);
        const cleanMoveInDate = cleanOptionalDate(move_in_date);
        const cleanVisitDate = cleanOptionalDate(visit_date);
        const cleanRequirements = cleanOptionalText(requirements, 1000);

        const validatedOptional = [
            cleanEmail,
            cleanAccommodation,
            cleanOccupation,
            cleanRoomType,
            cleanMoveInDate,
            cleanVisitDate,
            cleanRequirements
        ];

        if (validatedOptional.some((v) => v === undefined || v === false)) {
            return res.status(400).json({
                success: false,
                message: "Invalid enquiry data"
            });
        }

        if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
            return res.status(400).json({
                success: false,
                message: "Invalid email address"
            });
        }

        const query = `
            INSERT INTO public.enquiries (
                full_name,
                mobile,
                email,
                accommodation,
                occupation,
                room_type,
                move_in_date,
                visit_date,
                requirements
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        `;

        const values = [
            cleanName,
            cleanMobile,
            cleanEmail,
            cleanAccommodation,
            cleanOccupation,
            cleanRoomType,
            cleanMoveInDate,
            cleanVisitDate,
            cleanRequirements
        ];

        await pool.query(query, values);

        res.status(201).json({
            success: true,
            message: "Enquiry saved successfully"
        });
    } catch (error) {
        console.error("Enquiry error:", error.code || error.message);

        res.status(500).json({
            success: false,
            message: "Unable to save enquiry"
        });
    }
});

// Handle malformed JSON, oversized payloads, and CORS rejections cleanly
app.use((err, req, res, next) => {
    if (err && err.type === "entity.too.large") {
        return res.status(413).json({
            success: false,
            message: "Request payload too large"
        });
    }
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
        return res.status(400).json({
            success: false,
            message: "Malformed JSON request"
        });
    }
    if (err && err.message === "CORS origin not allowed") {
        return res.status(403).json({
            success: false,
            message: "Origin not allowed"
        });
    }
    return next(err);
});

// Start server on 0.0.0.0 for Render compatibility
app.listen(PORT, HOST, () => {
    console.log(`Server running on http://${HOST}:${PORT}`);
});
