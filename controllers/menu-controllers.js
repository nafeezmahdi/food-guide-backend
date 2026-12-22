const fs = require("fs");
const mongoose = require("mongoose");
const { validationResult } = require("express-validator");

const HttpError = require("../models/http-error");
const MenuItem = require("../models/menu-item");
const Restaurant = require("../models/restaurant");

const getMenuItemsByRestaurantId = async (req, res, next) => {
    const restaurantId = req.params.rid;

    let items;

    try {
        items = await MenuItem.find({ restaurant: restaurantId });
    } catch (err) {
        return next(new HttpError("Fetching menu items failed, please try again.", 500));
    }

    res.json({
        items: items.map((item) => item.toObject({ getters: true })),
    });
}

const createMenuItem = async (req, res, next) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        return next(new HttpError("Invalid inputs passed, please check your data.", 422));
    }

    const restaurantId = req.params.rid;
    const { name, description, price, category, isAvailable } = req.body;

    let restaurant;

    try {
        restaurant = await Restaurant.findById(restaurantId);
    } catch (err) {
        return next(new HttpError("Adding menu item failed, please try again.", 500));
    }

    if (!restaurant) {
        return next(new HttpError("Could not find restaurant for this id.", 404));
    }

    if (restaurant.owner.toString() !== req.userData.userId) {
        return next(
            new HttpError("You are not allowed to add items to this menu.", 401)
        );
    }

    const createdItem = new MenuItem({
        name,
        description,
        price: Number(price),
        category,
        image: req.file ? req.file.path.replace(/\\/g, "/") : undefined,
        isAvailable: isAvailable !== undefined ? isAvailable === "true" || isAvailable === true : true,
        restaurant: restaurantId,
    });

    try {
        const sess = await mongoose.startSession();
        sess.startSession();
        await createdItem.save({ session: sess });
        restaurant.menuItems.push(createdItem);
        await restaurant.save({ session: sess });
        await sess.commitTransaction();
    } catch (err) {
        return next(new HttpError("Adding menu item failed, please try again.", 500));
    }

    res.status(201).json({ menuItem: createdItem.toObject({ getters: true }) });
};

const updateMenuItem = async (req, res, next) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        return next(new HttpError("Invalid inputs passed, please check your data.", 422));
    }

    const menuItemId = req.params.mid;
    const { name, description, price, category, isAvailable } = req.body;

    let menuItem;

    try {
        menuItem = await MenuItem.findById(menuItemId).populate("restaurant");
    } catch (err) {
        return next(new HttpError("Could not update menu item.", 500));
    }

    if (!menuItem) {
        return next(new HttpError("Could not find menu item for this id.", 404));
    }

    if (menuItem.restaurant.owner.toString() !== req.userData.userId) {
        return next(new HttpError("Could not find menu item for this id.", 404));
    }

    menuItem.name = name;
    menuItem.description = description;
    
    if (price !== undefined) {
        menuItem.price = Number(price);
    }

    if (category) {
        menuItem.category = category;
    }

    if (isAvailable !== undefined) {
        menuItem.isAvailable = Boolean(isAvailable);
    }

    try {
        await menuItem.save();
    } catch (err) {
        return next(new HttpError("Could not update menu item.", 500));
    }

    res.status(200).json({ menuItem: menuItem.toObject({ getters: true }) });

};

const deleteMenuItem = async (req, res, next) => {
    const menuItemId = req.params.mid;

    let menuItem;

    try {
        menuItem = await MenuItem.findById(menuItemId).populate("restaurant");
    } catch (err) {
        return next(new HttpError("Could not delete menu item.", 500));
    }

    if (!menuItem) {
        return next(new HttpError("Could not find menu item for this id.", 404));
    }

    if (menuItem.restaurant.owner.toString() !== req.userData.userId) {
        return next(new HttpError("You are not allowed to delete this menu item.", 401));
    }

    const imagePath = menuItem.image;

    try {
        const sees = await mongoose.startSession();
        sess.startTransaction();
        await menuItem.deleteOne({ session: sess });
        menuItem.restaurant.menuitems.pull(menuItem);
        await menuItem.restaurant.save({ session: sess });
        await sess.commitTransaction();
    } catch (err) {
        return next(new HttpError("Could not delete menu item.", 500));
    }

    if (imagePath) {
        fs.unlink(imagePath, (err) => {
            if (err) {
                console.log(err);
            }
        });
    }

    res.status(200).json({ message: "Deleted menu item." })
};

exports.getMenuItemsByRestaurantId = getMenuItemsByRestaurantId;
exports.createMenuItem = createMenuItem;
exports.updateMenuItem = updateMenuItem;
exports.deleteMenuItem = deleteMenuItem;
