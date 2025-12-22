import { User } from "../models/user.models.js";
import { ApiResponse } from "../utils/api-response.js";
import { ApiError } from "../utils/api-error.js";
import { asyncHandler} from "../utils/async-handler.js";
import {emailVerificationMailgenContent, forgotPasswordMailgenContent, sendEmail} from "../utils/mail.js";

const generateAccessAndRefreshTokens = async (userId) => {
    try{
        const user = await User.findById(userId);
        if (!user) {
            throw new ApiError(404, "User not found");
        }
        const accessToken = user.generateAccessToken();
        const refreshToken = user.generateRefreshToken(); 

        user.refreshToken = refreshToken;
        await user.save({validateBeforeSave : false});

        return {accessToken , refreshToken};
    }catch(err){
        throw new ApiError(500 , "Something went wrong while generating Access Token")
    }
}

const registerUser = asyncHandler(async (req , res ) => {
    const {email , username , password , role } = req.body;

    const existingUser = await User.findOne({
        $or : [{username},{email}]
    })

    if(existingUser){
        throw new ApiError(409,"User with email or Username already exists",[]);
    }

    const user = await User.create({
        email,
        password,
        username,
        isEmailVerified : false 
    })

    const {unHashedToken , hashedToken , tokenExpiry} = user.generateTemporaryToken();

    user.emailVerificationToken = hashedToken;
    user.emailVerificationExpiry = tokenExpiry;

    await user.save({validateBeforeSave : false})

    await sendEmail({
            email : user?.email,
            subject : "Please verify your Email",
            mailgenContent : emailVerificationMailgenContent(
                user.username,
                `${req.protocol}://${req.get("host")}/api/v1/users/verify-email/${unHashedToken}`
            )
    });
    // this is for we dont want to send some data just put a "-" in front of the data.
    const createdUser = await User.findById(user._id).select(
        "-password -refreshToken -emailVerificationToken -emailVerificationExpiry",
    );

    if(!createdUser){
        throw new ApiError(500 , "Something went wrong while registering a user");
    }

    return res
        .status(201)
        .json(
            new ApiResponse(
                200,
                {user : createdUser},
                "User registered successfully and verification email has been sent on your email"
            )
        )
})

const loginUser = asyncHandler( async (req , res) => {
    const {email , password , username} = req.body;

    if(!email){
        throw new ApiError(400 , "email is required")
    }

    const user = await User.findOne({email})

    if(!user){
        throw new ApiError(400 , "User does not exist")
    }

    const passwordValid = await user.isPasswordCorrect(password);
    if(!passwordValid){
        throw new ApiError(400, "Invalid Credentials.");
    }

    const {accessToken , refreshToken} = await generateAccessAndRefreshTokens(user._id);

    const loggedInUser = await User.findById(user._id).select(
        "-password -refreshToken -emailVerificationToken -emailVerificationExpiry",
    );

    const options = {
        httpOnly : true,
        secure : true
    }

    return res
        .status(200)
        .cookie("accessToken" , accessToken , options)
        .cookie("refreshToken" , refreshToken , options)
        .json(
            new ApiResponse(
                200,
                {
                    user: loggedInUser,
                    accessToken,
                    refreshToken
                },
                "User Logged In Successfully"
            )
        )


})

const logoutUser = asyncHandler( async (req , res) => {
    await User.findOneAndUpdate(
        req.user._id,
        {
            $set : {
                refreshToken : "",
            }
        },
        {
            new : true,
        }
    );

    const options = {
        httpOnly : true,
        secure : true
    }

    return res
        .status(200)
        .clearCookie("accessToken" , options)
        .clearCookie("refreshToken" , options)
        .json(
            new ApiResponse(200 , {} , "User logged out")
        )
})

const getCurrentUser = asyncHandler(async (req , res) => {
    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                req.user,
                "current user fetched Successfully"
            )
        )
})

const verifyEmail = asyncHandler(async (req , res)  => {
    const {verificationToken} = req.params;

    if(!verificationToken){
        throw new ApiError(400 , "Email verification token is missing");
    }

    let hashedToken = crypto
        .createHash("sha256")
        .update(verificationToken)
        .digest("hex")

    const user = await User.findOne({
        emailVerificationToken : hashedToken,
        emailVerificationExpiry : {$gt : Date.now()}
    })
    
    if(!user){
        throw new ApiError(400 , "Token is invalid or expired");
    }

    user.emailVerificationExpiry = undefined;
    user.emailVerificationToken = undefined;

    user.isEmailVerified = true;
    await user.save({validateBeforeSave : false})

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                { isEmailVerified : true},
                "email is verified"
            )
        )
})

const resendEmailVerification = asyncHandler(async(req , res) => {
    const user = await User.findOne(req.user?._id);

    if(!user){
        throw new ApiError(409 , "User does not exist")
    }
    if(user.isEmailVerified){
        throw new ApiError(409 , "Email is already verified")
    }

    const {unHashedToken , hashedToken , tokenExpiry} = user.generateTemporaryToken();

    user.emailVerificationToken = hashedToken;
    user.emailVerificationExpiry = tokenExpiry;

    await user.save({validateBeforeSave : false})

    await sendEmail({
            email : user?.email,
            subject : "Please verify your Email",
            mailgenContent : emailVerificationMailgenContent(
                user.username,
                `${req.protocol}://${req.get("host")}/api/v1/users/verify-email/${unHashedToken}`
            )
    });

    return res
        .status(200)
        .json(200 , {} , "Mail has been sent to your email id")
})

const refreshAccessToken = asyncHandler(async(req , res) => {
    const incomingRefreshToken = req.cookies.refreshToken || req.body.refreshToken

    if(!incomingRefreshToken){
        throw new ApiError(401 , "Unauthorized Access")
    }

    try{
        const decodedRefreshToken = jwt.verify(incomingRefreshToken , process.env.REFRESH_TOKEN_SECRET);

        const user = await User.findById(decodedRefreshToken?._id);
        if(!user){
            throw new ApiError(401 , "Invalid refresh Token")
        }

        if(incomingRefreshToken !== user?.refreshToken){
            throw new ApiError(401 , "Refresn token is expired")
        }

        const options = {
            httpOnly : true,
            secure : true
        }

        const {accessToken , refreshToken : newRefreshToken} = await generateAccessAndRefreshTokens(user._id);

        user.refreshToken = newRefreshToken;
        await user.save();

        return res
            .status(200)
            .cookie("accessToken" , accessToken , options)
            .cookie("refreshToken" , refreshToken , options)
            .json(
                200,
                {accessToken , refreshToken : newRefreshToken},
                "Access Token Refreshed"
            )
    }catch(err){
        throw new ApiError(401 , "Invalid refresh token")
    }
})

const forgotPasswordRequest = asyncHandler(async(req , res) => {
    const {email} = req.body;
    const user = await User.findOne({email});
    if(!user){
        throw new ApiError(404 , "User does not Exist" , []);
    }

    const {unHashedToken, hashedToken, tokenExpiry} = user.generateTemporaryToken();

    user.forgotPasswordToken = hashedToken;
    user.forgotPasswordExpiry = tokenExpiry;

    await user.save({validateBeforeSave: false});

    await sendEmail({
        email : user?.email,
        subject : "Password reset request",
        mailgenContent : forgotPasswordMailgenContent(
            user.username,
            `${process.env.FORGOT_PASSWORD_REDIRECT_URL}/${unHashedToken}`
        )
    })

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                {},
                "password reset mail has been sent to your mail id"
            )
        )
})

const resetForgotPassword = asyncHandler(async(req , res) => {
    const {resetToken} = req.params;
    const {newPassword} = req.body;

    let hashedToken = crypto
        .createHash("sha256")
        .update(resetToken)
        .digest("hex")

    const user = await User.findOne({
        forgotPasswordToken : hashedToken,
        forgotPasswordExpiry : {$gt : Date.now()}
    })

    if(!user){
        throw new ApiError(489 , "Token is invalid or expired")
    }

    user.forgotPasswordToken = undefined;
    user.forgotPasswordExpiry = undefined;

    user.password = new Password;
    await user.save({validateBeforeSave : false});

    return res
        .status(200)
        .json(
            new ApiResponse(200 , {} , "Password reset successfully")
        )

})

const changeCurrentPassword  = asyncHandler(async(req , res) => {
    const {oldPassword , newPassword} = req.body;

    const user = await User.findById(req.user?._id);

    const isPasswordValid = await user.isPasswordCorrect(oldPassword);

    if(!isPasswordValid){
        throw new ApiError(400 , "Invalid old Password")
    }

    user.password = newPassword;
    await user.save({validateBeforeSave : false});

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                {},
                "Password changed successfully"
            )
        )
})

export {
    registerUser, 
    loginUser,
    logoutUser,
    getCurrentUser, 
    verifyEmail,
    resendEmailVerification,
    refreshAccessToken,
    forgotPasswordRequest,
    resetForgotPassword,
    changeCurrentPassword
};
