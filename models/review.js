const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const reviewSchema = new Schema(
    {   
        // Ratings must be between 1 and 5. Decimal ratings such as 4.5 are allowed.
        rating: { type: Number, required: true, min: 1, max: 5},
        // A review must include a written comment.
        comment: { type: String, required: true },
        // Store the ID of the user who wrote the review.
        author: { type: mongoose.Types.ObjectId, required: true, ref: "User" },
         // Store the ID of the restaurant being reviewed.
        restaurant: {
            type: mongoose.Types.ObjectId,
            required: true,
            ref: "Restaurant",
        },
    },
    { timestamps: true }
);

module.exports = mongoose.model("Review", reviewSchema);