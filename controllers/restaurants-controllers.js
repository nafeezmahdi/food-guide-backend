const fs = require("fs");
const mongoose = require("mongoose");
const { validationResult } = require("express-validator");

const HttpError = require("../models/http-error");
const getCoordsForAddress = require("../util/location");
const Restaurant = require("../models/restaurant");
const User = require("../models/users");
const MenuItem = require("../models/menu-item");
const Review = require("../models/review");
const restaurant = require("../models/restaurant");

const getRestaurants = async (req, res, next ) => {
    const { cuisine, priceRange, search } = req.query;
    const filter = {};

    if(cuisine) {
        filter.cuisine = new RegExp(cuisine, "i");
    }

    if(priceRange) {
        filter.priceRange = priceRange;
    }

    if(search) {
        filter.$or = [
            { name: new RegExp(search, "i") },
            { address: new RegExp(search, "i") },
        ];
    }

    let restaurants;

    try {
        restaurants = await Restaurant.find(filter).sort({ createdAt: -1 });
    } catch (err) {
        return next (
            new HttpError("Fetching restaurants failed, please try again later.", 500)
        );
    }

    res.json({
        restaurants: restaurants.map((r) => r.toObject({ getters: true })),
    });
};

const getRestaurantById = async (req, res, next) => {
    const restaurantId = req.params.rid;

    let restaurant;

    try {
        restaurant = await Restaurant.findById(restaurantId).populate("menuItems").populate({ path: "reviews", populate: { path: "author", select: "name image" }, 
        });
    } catch (err) {
        return next(
            new HttpError("Something went wrong, could not find a restaurant.", 500)
        );
    }

    if (!restaurant) {
        return next(
            new HttpError("Could not find a restaurant for the provided id.", 404)
        );
    }

    res.json({ restaurant: restaurant.toObject({ getters: true }) })
}

const getRestaurantsByOwnerId = async (req, res, next) => {
    const ownerId = req.params.uid;

    let userWithRestaurants;

    try {
        userWithRestaurants = await User.findById(ownerId).populate("restaurants");
    } catch (err) {
        return next(
            new HttpError("Fetching restaurants failed, please try again later.", 500)
        );
    }

    if (!userWithRestaurants) {
        return next(new HttpError("Could not find restaurants for the provided user id.", 404));
    }

    res.json({
        restaurants: userWithRestaurants.restaurants.map((r) => r.toObject({ getters: true })),
    });
};

const createRestaurant = async (req, res, next) => {
    if (req.userData.role !== "owner") {
        return next(
            new HttpError("Only restaurant owners can create a restaurant.", 403)
        );
    }

    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        return next(
            new HttpError("Invalid inputs passed, please check your data.", 422)
        );
    }

    if (!req.file) {
        return next(
            new HttpError("Please upload a restaurant image.", 422)
        );
    }

    const { name, description, cuisine, address, priceRange } = req.body;

    let coordinates;

    try {
        coordinates = await getCoordsForAddress(address);
    } catch (error) {
        return next(error);
    }

    let user;

    try {
        user = await User.findById(req.userData.userId);
    } catch (err) {
        return next(
            new HttpError("Creating restaurant failed, please try again.", 500)
        );
    }

    if (!user) {
        return next(
            new HttpError("Could not find user for the provided id.", 404)
        );
    }

    const createdRestaurant = new Restaurant({
        name,
        description,
        cuisine,
        address,
        priceRange: priceRange || "$$",
        location: coordinates,
        image: req.file.path.replace(/\\/g, "/"),
        owner: req.userData.userId,
        menuItems: [],
        reviews: [],
    });

    try {
        const sess = await mongoose.startSession();
        sess.startTransaction();
        await createdRestaurant.save({ session: sess });
        user.restaurants.push(createdRestaurant);
        await user.save({
            session: sess
        });
        await sess.commitTransaction();
    } catch (err) {
        return next(
            new HttpError("Creating restaurant failed, please try again.", 500)
        );
    }
    
    res.status(201).json({ restaurant: createdRestaurant.toObject({ getters: true }) });
}; 

const updateRestaurant = async (req, res, next) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        return next(
            new HttpError("Invalid inputs passed, please check your data.", 422)
        )
    }

    const { name, description, cuisine, priceRange } = req.body;
    const restaurantId = req.params.rid;

    let restaurant;

    try {
        restaurant = await Restaurant.findById(restaurantId);
    } catch (err) {
        return next(
            new HttpError("Something went wrong, could not update restaurant.", 500)
        );
    }

    if (!restaurant) {
        return next(
            new HttpError("Could not find restaurant for the provided id.", 404)
        );
    }

    if (restaurant.owner.toString() !== req.userData.userId) {
        return next(
            new HttpError("You are not allowed to edit this restaurant", 401)
        );
    }

    restaurant.name = name;
    restaurant.description = description;

    if (cuisine) {
        restaurant.cuisine = cuisine;
    }

    if (priceRange) {
        restaurant.priceRange = priceRange;
    }

    try {
        await restaurant.save();
    } catch (err) {
        return next(
            new HttpError("Something went wrong, could not update restaurant.", 500)
        );
    }

    res.status(200).json({ restaurant: restaurant.toObject({ getters: true }) });
};

const deleteRestaurant = async (req, res, next) => {
    const restaurantId = req.params.rid;

    let restaurant;

    try {
        restaurant = await Restaurant.findById(restaurantId).populate("owner");
    } catch (err) {
        return next(
            new HttpError("Something went wrong, could not delete restaurant.", 500)
        );
    }

    if (!restaurant) {
        return next(
            new HttpError("Could not find restaurant for this id.", 404)
        );
    }

    if (restaurant.owner.id !== req.userData.userId) {
        return next(
            new HttpError("You are not the owner of this restaurant.", 401)
        );
    }

    const imagePath = restaurant.image;

    try {
        const sess = await mongoose.startSession();
        sess.startTransaction();
        await MenuItem.deleteMany({ restaurant: restaurantId }, { session: sess });
        await Review.deleteMany({ restaurant: restaurantId }, { session: sess });
        await restaurant.deleteOne({ session: sess });
        restaurant.owner.restaurants.pull(restaurant);
        await restaurant.owner.save({ session: sess });
        await sess.commitTransaction();
    } catch (err) {
        return next(
            new HttpError("Something went wrong, could not delete restaurant", 500)
        );
    }

    fs.unlink(imagePath, (err) => {
        if (err) {
            console.log(err);
        }
    });

    res.status(200).json({ message: "Deleted Restaurant." });
};

exports.getRestaurants = getRestaurants;
exports.getRestaurantById = getRestaurantById;
exports.getRestaurantsByOwnerId = getRestaurantsByOwnerId;
exports.createRestaurant = createRestaurant;
exports.updateRestaurant = updateRestaurant;
exports.deleteRestaurant = deleteRestaurant;