const jwt = require("jsonwebtoken");
const HttpError = require("../models/http-error");


module.exports = (req, res, next ) => {
    if(req.method === "OPTIONS") {
        return next();
    }

    try {
        const authHeader = req.headers.authorization;
        if(!authHeader) {
            throw new Error("Authentication Failed!");
        }

        const token = authHeader.split(" ")[1]; 
        if(!token){
            throw new Error("Authentication Failed!");
        }

        const decodedToken = jwt.verify(token, process.env.JWT_KEY);
        req.userData = { userId: decodedToken.userId, role: decodedToken.role};
        next();

    } catch(err) {
        return next(new HttpError("Authentication Failed!", 403));
    }
}