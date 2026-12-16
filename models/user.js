const mongoose = require("mongoose");
const uniqueValidator = require("mongoose-unique-validator");

const Schema = mongoose.Schema;

const userSchema = new Schema(
    {
        name: { type: String, required: true },
        email: { type: String, required: true, unique: true },
        password: { type: String, required: true, minlength: 6 },
        image: { type: String, required: true },
        role: {
            type: String,
            emu: ["user", "owner"],
            default: "user",
        },
        favorites: [{ type: mongoose.Types.ObjectId, ref: "Restaurant" }],
        restaurants: [{ type: mongoose.Types.ObjectId, ref: "Restaurant"}],
    },
    { timestamps: true }
);

userSchema.plugin(uniqueValidator.default || uniqueValidator);

module.exports = mongoose.model("User", userSchema);