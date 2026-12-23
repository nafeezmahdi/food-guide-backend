const fs = require("fs");
const path = require("path");

require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");

const usersRoutes = require("./routes/users-routes");
const restaurantsRoutes = require("./routes/restaurants-routes");
const menuRoutes = require("./routes/menu-routes");
const reviewsRoutes = require("./routes/reviews-routes");
const HttpError = require("./models/http-error");

const app = express();

app.use(express.json());

app.use(
    cors({
        origin: "*",
        methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
        allowedHeaders: [
            "Origin",
            "X-Requested-With",
            "Content-Type",
            "Accept",
            "Authorization",
        ],
    })
);

app.use("/uploads/images", express.static(path.join("uploads", "images")));

app.use((req, res, next) => {
  console.log("Incoming:", req.method, req.url);
  next();
});

app.use("/api/users", usersRoutes);
app.use("/api/restaurants", restaurantsRoutes);
app.use("/api/menu", menuRoutes);
app.use("/api/reviews", reviewsRoutes);

app.use((req, res, next) => {
    return next(new HttpError("Could not find this route.", 404));
});

app.use((error, req, res, next) => {
    if(req.file) {
        fs.unlink(req.file.path, (err) => {
            if (err) {
                console.log(err);
            }
        });
    }

    if(res.headersSent) {
        return next(error);
    }

    res.status(error.code || 500);
    res.json({ message: error.message || "An unknown error occurred!" });
});

mongoose
.connect(process.env.MONGO_URI)
.then(() => {
    app.listen(process.env.PORT || 5000, () => {
    console.log(`Server running on port ${process.env.PORT || 5000}`);
    });
})
.catch((err) => {
    console.log("MongoDB connection error:", err);
});