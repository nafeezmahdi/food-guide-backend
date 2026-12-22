const express = require("express");
const { check } = require("express-validator");

const reviewsControllers = require("../controllers/reviews-controllers");
const checkAuth = require("../middleware/check-auth");

const router = express.Router();

router.use(checkAuth);

router.post(
    "/restaurant/:rid",
    [
        check("rating").isInt({ min: 1, max: 5 }),
        check("comment").isLength({ min: 3 }),
    ],
    reviewsControllers.createReview
);

router.delete("/:revId", reviewsControllers.deleteReview);

module.exports = router;