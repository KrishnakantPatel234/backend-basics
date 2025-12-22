import { body } from "express-validator";

const userRegisterValidator = () => {
    return [
        body("email")
            .trim()
            .notEmpty()
            .withMessage("Email is Required!")
            .isEmail()
            .withMessage("Email is Invalid!"),

        body("username")
            .trim()
            .notEmpty()
            .withMessage("Username is Required!")
            .isLowercase()
            .withMessage("Username must be in lower case")
            .isLength({min : 3})
            .withMessage("Username must be of at least 3 characters"),

        body("password")
            .trim()
            .notEmpty()
            .withMessage("Password is Required!")
            .isLength({min : 8})
            .withMessage("Password must be of 8 characters."),

        body("fullName")
            .optional()
            .trim()    
    ]
};

const userLoginValidator = () => {
    return [
        body("email")
            .optional()
            .isEmail()
            .withMessage("Email is Invalid"),

        body("password")
            .notEmpty()
            .withMessage("password is required")
    ]
};

const userChangeCurrentPasswordValidator = () => {
    return [
        body("oldPassword")
            .notEmpty()
            .withMessage("Old password is required"),

        body("newPassword")
            .notEmpty()
            .withMessage("New password is required")
    ];
};

const userForgotPasswordValidator = () => {
    return[
        body("email")
            .notEmpty()
            .withMessage("Email is required")
            .isEmail()
            .withMessage("Email is invalid"),
    ];
};

const userResetPasswordValidator = () => {
    return [
        body("newPassword")
            .notEmpty()
            .withMessage("Password is required")
    ];
};

export {
    userRegisterValidator, 
    userLoginValidator,
    userChangeCurrentPasswordValidator,
    userForgotPasswordValidator,
    userResetPasswordValidator
};
