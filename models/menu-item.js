const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const menuItemSchema = new Schema({
    // Each document represents one dish on a restaurant's menu.
    // The name, description, and category are required.
    name: { type: String, required: true },
    description: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    category: { type: String, required: true },
    // The image URL or file path is optional.
    image: { type: String },
    // New menu items are available by default.
    isAvailable: { type: Boolean, default: true },
    // Store the ID of the restaurant that serves this dish.
    // The ref tells populate() which model to query.
    restaurant: {
        type: mongoose.Types.ObjectId,
        required: true,
        ref: "Restaurant",
    },
},
// Mongoose maintains createdAt and updatedAt.
{ timestamps: true }
);

module.exports = mongoose.model("MenuItem", menuItemSchema);