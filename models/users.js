const mongoose = require("mongoose");
const uniqueValidator = require("mongoose-unique-validator");

const Schema = mongoose.Schema;

const userSchema = new Schema(
    { 
        // Store the user's name, email address, and profile image URL or path.
        name: { type: String, required: true },
        email: { type: String, required: true, unique: true },
        // Validate the original password during signup, then hash it before saving.
        // The minlength rule here applies to the string stored in this field.
        password: { type: String, required: true, minlength: 6 },
        image: { type: String, required: true },
        // New accounts default to "user". The API must check permissions
        // before allowing actions that require the "owner" role.
        role: {
            type: String,
            enum: ["user", "owner"],
            default: "user",
        },
        // Store the IDs of restaurants the user has marked as favorites.
        favorites: [{ type: mongoose.Types.ObjectId, ref: "Restaurant" }],
        // Store the IDs of restaurants owned by this user.
        restaurants: [{ type: mongoose.Types.ObjectId, ref: "Restaurant"}],
    },
    { timestamps: true }
);

// The plugin helps report duplicate emails as validation errors.
// MongoDB's unique index enforces email uniqueness.
userSchema.plugin(uniqueValidator.default || uniqueValidator);

module.exports = mongoose.model("User", userSchema);