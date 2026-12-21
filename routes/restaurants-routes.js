const express = require("express");
const { check } = require("express-validator");

const restaurantsControllers = require("../controllers/restaurants-controllers");
const fileUpload = require("../middleware/file-upload");
const checkAuth = require("../middleware/check-auth");

const router = express.Router();

router.get("/", restaurantsControllers.getRestaurants);
router.get("/:rid", restaurantsControllers.getRestaurantById);
router.get("/user/:uid", restaurantsControllers.getRestaurantsByOwnerId);

router.use(checkAuth);

router.post(
    "/",
    fileUpload.single("image"),
    [
        check("name").not().isEmpty(),
        check("description").isLength({ min: 5 }),
        check("cuisine").not().isEmpty(),
        check("address").not().isEmpty(),
    ],
    restaurantsControllers.createRestaurant
);

router.patch(
    "/:rid",
    [
        check("name").not().isEmpty(),
        check("description").isLength({ min: 5 }),
    ],
    restaurantsControllers.updateRestaurant
);

router.delete("/:rid", restaurantsControllers.deleteRestaurant);

module.exports = router;