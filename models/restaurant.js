const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const restaurantSchema = new Schema({
    name: { type: String, reqired: true},
    description: { type: String, reqired: true},
    cuisine: { type: String, reqired: true},
    address: { type: String, reqired: true},
    location: {
        lat: { type: Number, required: true},
        lng: { type: Number, required: true},
    },
    image: { type: String, reqired: true},
    priceRange: {
        type: String,
        enum: ["$", "$$", "$$$", "$$$$"],
        default: "$$",
    },
    averageRating: { type: Number, default: 0, min: 0, max: 5},
    owner: { type: mongoose.Types.ObjectId, required: true, ref: "User"},
    menuItems: [{ type: mongoose.Types.ObjectId, ref: "MenuItem" }],
    reviews: [{ type: mongoose.Types.ObjectId, ref: "Review" }],
},
{ timestamps: true }
);

module.exports = mongoose.model("Restaurant", restaurantSchema);