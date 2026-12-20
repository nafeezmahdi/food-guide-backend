const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const restaurantSchema = new Schema({
    // These fields describe the restaurant on its card and details page.
    // The cuisine field stores the type of food served, such as Bangladeshi.
    name: { type: String, reqired: true},
    description: { type: String, reqired: true},
    cuisine: { type: String, reqired: true},
    address: { type: String, reqired: true},
    // Store the coordinates used to display the restaurant on a map.
    // The application must obtain these coordinates from the address separately.
    location: {
        lat: { type: Number, required: true},
        lng: { type: Number, required: true},
    },
    image: { type: String, reqired: true},
    // The enum lists the allowed budget levels. The default is "$$".
    priceRange: {
        type: String,
        enum: ["$", "$$", "$$$", "$$$$"],
        default: "$$",
    },
    averageRating: { type: Number, default: 0, min: 0, max: 5},
    // Store the User ID of the restaurant owner.
    owner: { type: mongoose.Types.ObjectId, required: true, ref: "User"},
    
    // Store the IDs of this restaurant's menu items and reviews.
    // The controller must keep these arrays in sync as records are added or removed.
    menuItems: [{ type: mongoose.Types.ObjectId, ref: "MenuItem" }],
    reviews: [{ type: mongoose.Types.ObjectId, ref: "Review" }],
},
{ timestamps: true }
);

module.exports = mongoose.model("Restaurant", restaurantSchema);