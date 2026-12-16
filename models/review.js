const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const reviewSchema = new Schema(
    {
        rating: { type: Number, required: true, min: 1, max: 5},
        comment: { type: String, required: true },
        author: { type: mongoose.Types.ObjectId, required: true, ref: "User" },
        restaurant: {
            type: mongoose.Types.ObjectId,
            required: true,
            ref: "Restaurant",
        },
    },
    { timestamps: true }
);

module.exports = mongoose.model("Review", reviewSchema);