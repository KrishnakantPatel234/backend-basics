import { Router } from "express";

import { validate } from "../middlewares/validator.middlewares.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { 
    registerUser, 
    loginUser , 
    logoutUser, 
    verifyEmail, 
    refreshAccessToken, 
    forgotPasswordRequest, 
    resetForgotPassword, 
    getCurrentUser,
    changeCurrentPassword,
    resendEmailVerification
} from "../controllers/auth.controllers.js";
import {
    userRegisterValidator, 
    userLoginValidator, 
    userForgotPasswordValidator, 
    userResetPasswordValidator,
    userChangeCurrentPasswordValidator,
} from "../validators/index.js";
const router = Router();

// Unsecured Routes
router
    .route("/register")
    .post( userRegisterValidator(), validate, registerUser);
router
    .route("/login")
    .post(userLoginValidator(), validate , loginUser)
router
    .route("/verify-email/:verificationToken")
    .get(verifyEmail);
router
    .route("/refresh-token")
    .post(refreshAccessToken);
router
    .route("/forgot-password")
    .post(userForgotPasswordValidator() , validate , forgotPasswordRequest);
router
    .route("/reset-password/:resetToken")
    .post(userResetPasswordValidator() , validate , resetForgotPassword);

//Secured routes
router
    .route("/logout")
    .post(verifyJWT , logoutUser);
router
    .route("/current-user")
    .post(verifyJWT , getCurrentUser);
router
    .route("/change-password")
    .post(verifyJWT , userChangeCurrentPasswordValidator() , validate , changeCurrentPassword);
router
    .route("/resend-email-verification")
    .post(verifyJWT , resendEmailVerification);

export default router;

