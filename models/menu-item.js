const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const menuItemSchema = new Schema({
    name: { type: String, required: true },
    description: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    category: { type: String, required: true },
    image: { type: String },
    isAvailable: { type: Boolean, default: true },
    restaurant: {
        type: mongoose.Types.ObjectId,
        required: true,
        ref: "Restaurant",
    },
},
{ timeStamps: true }
);

module.exports = mongoose.model("MenuItem", menuItemSchema);