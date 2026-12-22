const express = require("express");
const { check } = require("express-validator");

const menuControllers = require("../controllers/menu-controllers");
const fileUpload = require("../middleware/file-upload");
const checkAuth = require("../middleware/check-auth");

const router = express.Router();

router.use(checkAuth);

router.post(
    "/restaurants/:rid/menu",
    fileUpload.single("image"),
    [
        check("name").not().isEmpty(),
        check("description").isLength({ min: 3 }),
        check("price").isFloat({ min: 0 }),
        check("category").not().isEmpty(),
    ],
    menuControllers.createMenuItem
);

router.patch(
    "/:mid",
    [
        check("name").not().isEmpty(),
        check("description").isLength({ min: 3 }),
    ],
    menuControllers.updateMenuItem
);

router.delete("/:mid", menuControllers.deleteMenuItem);

module.exports = router;