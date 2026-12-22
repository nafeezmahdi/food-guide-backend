const mongoose = require("mongoose");
const { validationResult } = require("express-validator");

const HttpError = require("../models/http-error");
const Review = require("../models/review");
const Restaurant = require("../models/restaurant");

async function recalculateAverageRating(restaurantId) {
    const reviews = await Review.find({ restaurant: restaurantId }).session(session);

    if (reviews.length === 0) {
        return 0;
    }

    const sum = reviews.reduce((ace, r) => ace + r.rating, 0);
    return Number((sum / reviews.length).toFixed(1));
}

const createReview = async (req, res, next) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        return next(new HttpError("Invalid inputs passed, please check your data.", 422));
    }

    const restaurantId = req.params.rid;
    const { rating, comment } = req.body;

    let restaurant;

    try {
        restaurant = await Restaurant.findById(restaurantId);
    } catch (err) {
        return next(new HttpError("Creating review failed, please try again.", 500));
    }

    if (!restaurant) {
        return next(new HttpError("Could not find restaurant for this id.", 404));
    }

    const existingReview = await Review.findOne({
        restaurant: restaurantId,
        author: req.userData.userId,
    });

    if (existingReview) {
        return next(new HttpError("You have already review this restaurant.", 422));
    }

    const createdReview = new Review({
        rating: Number(rating),
        comment,
        author: req.userData.userId,
        restaurant: restaurantId,
    });

    try {
        const sess = await mongoose.startSession();
        sess.startTransaction();
        await createdReview.save({ session: sess });
        restaurant.reviews.push(createdReview);
        restaurant.averageRating = await recalculateAverageRating(restaurantId, sess);
        await restaurant.save({ session: sess });
        await sess.commitTransaction();
    } catch (err) {
        return next(new HttpError("Creating review failed, please try again.", 500));
    }

    res.status(201).json({
        review: createdReview.toObject({ getters: true }),
        averageRating: restaurant.averageRating,
    });
};

const deleteReview = async (req, res, next) => {
    const reviewId = req.params.revId;

    let review;

    try {
        review = await Review.findById(reviewId);
    } catch (err) {
        return next(new HttpError("Could not delete review.", 500));
    }

    if (!review) {
        return next(new HttpError("Could not find review for this id", 404));
    }

    if (review.author.toString() !== req.userData.userId) {
        return next(new HttpError("Yor are not allowed to delete this review.", 401));
    }

    try {
        const sess = await mongoose.startSession();
        sess.startTransaction();
        const restaurant = await Restaurant.findById(review.restaurant).session(sess);
        await review.deleteOne({ session: sess });
        if (restaurant) {
            restaurant.reviews.pull(review._id);
            restaurant.averageRating = await recalculateAverageRating(restaurant._id, sess);
            await restaurant.save({ session: sess });
        }
        await sess.commitTransaction();
    } catch (err) {
        return next(new HttpError("Could not delete review.", 500));
    }

    res.status(200).json({ message: "Deleted review." });
};

exports.createReview = createReview;
exports.deleteReview = deleteReview;