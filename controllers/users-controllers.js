const { validationResult } = require("express-validator");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const HttpError = require("../models/http-error");
const User = require("../models/users");
const Restaurant = require("../models/restaurant");

const getUsers = async (req, res, next) => {
    let users;
    try {
        users = await User.find({}, "-password");
    } catch (err) {
        return next(
            new HttpError("Fetching users failed, please try again later.", 500)
        );
    }

    res.json({ users: users.map((user) => user.toObject({ getters: true }))});
};

const signup = async (req, res, next) => {
    const errors = validationResult(req);
    if(!errors.isEmpty()) {
        return next(
            new HttpError("Invalid input passed, please check your data.", 422)
        );
    }
    
    if(!req.file) {
         return next(
            new HttpError("PLease upload a profile image.", 422)
        );
    }

    const { name, email, password, role } = req.body;

    let existingUser;

    try {
        existingUser = await User.findOne({ email });
    } catch (err) {
          return next(
            new HttpError("Signing up failed, please try again later.", 500)
        );
    }

    if(existingUser) {
       return next(
            new HttpError("User exists already, please login instead.", 422)
        ); 
    }

    let hashedPassword;
    try {
        hashedPassword = await bcrypt.hash(password, 12);
    } catch (err) {
        return next(
            new HttpError("Could not create user, please try again.", 500)
        ); 
    }
    
    const createdUser = new User({
    name,
    email,
    image: req.file.path.replace(/\\/g, "/"),
    password: hashedPassword,
    role: role === "owner" ? "owner" : "user",
    favorites: [],
    restaurants: [],
});
   
   try {
    await createdUser.save();
   } catch (err) {
     return next(
            new HttpError("Signing up failed, please try again.", 500)
        );  
   }

   let token;

   try {
    token = jwt.sign(
        {
            userId: createdUser.id,
            email: createdUser.email,
            role: createdUser.role,
        },
        process.env.JWT_KEY,
        { expiresIn: "1h" }
    );
   } catch (err) {
    return next(
            new HttpError("Signing up failed, please try again.", 500)
        ); 
   }

   res.status(201).json({
    userId: createdUser.id,
    email: createdUser.email,
    name: createdUser.name,
    role: createdUser.role,
    token,
   });
};

const login = async (req, res, next) => {
    const { email, password } = req.body;

    let existingUser;

    try {
     existingUser = await User.findOne({ email });
    } catch (err) {
     return next(
        new HttpError("Logging in failed, please try again later.", 500)
     );
    }

    if(!existingUser) {
        return next(
        new HttpError("Invalid credentials, could not log you in", 403)
     ); 
    }

    let isValidPassword = false;

    try {
        isValidPassword = await bcrypt.compare(password, existingUser.password);
    } catch (err) {
        return next(
        new HttpError("Could not log you in, please check your credentials and try again.", 500)
     ); 
    }

    if(!isValidPassword) {
        return next(
        new HttpError("Invalid credentials, could not log you in.", 401)
     ); 
    }

    let token;
    try {
        token = jwt.sign(
            {
                userId: existingUser.id,
                email: existingUser.email,
                role: existingUser.role,
            },
            process.env.JWT_KEY,
            { expiresIn: "1h" }
        );
    } catch (err) {
        return next(new HttpError("Logging in failed, please try again.", 500));
    }

    res.json({
        userId: existingUser.id,
        email: existingUser.email,
        name: existingUser.name,
        role: existingUser.role,
        token,
    });
};

const toggleFavorite = async (req, res, next) => {
    const restaurantId = req.params.rid;

    let user;
    let restaurant;

    try {
       [ user, restaurant ] = await Promise.all([
        User.findById(req.userData.userId),
        Restaurant.findById(restaurantId),
       ]); 
    } catch (err) {
       return next(new HttpError("Could not update favorites.", 500));
    }

    if(!user || !restaurant){
       return next(new HttpError("User or Restaurant not found", 404));
    }

    const alreadyFavorited = user.favorites.some((favId) => favId.toString() === restaurantId);

    if(alreadyFavorited) {
        user.favorites.pull(restaurantId);
    } else {
        user.favorites.push(restaurantId)
    }

    try {
        await user.save();
    } catch (err) {
        return next(new HttpError("Could not save favorites.", 500));
    }

    res.status(200).json({ favorites: user.favorites });
};

exports.getUsers = getUsers; 
exports.signup = signup; 
exports.login = login;
exports.toggleFavorite = toggleFavorite; 

