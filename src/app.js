import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";

const app = express();

//////////////////////////
// BASIC CONFIGURATIONS //
//////////////////////////
app.use(express.json()); // app.use(express.json(limit : "16kb"));
app.use(express.urlencoded({extended : true}))
// app.use(express.urlencoded({extended : true , limit : "16kb"}))
app.use(express.static("public"))

////////////////////////
// CORS CONFIGURATION //
////////////////////////
app.use(cors({
    origin : process.env.CORS_ORIGIN?.split(",") || "http://localhost:/5200",
    credentials : true,
    methods :["GET" ,"POST","PUT" ]
}))

app.use(cookieParser());

//////////////////////////////////
// IMPORT THE OTHER ROUTES HERE //
//////////////////////////////////
import healthCheckRouter from "./routes/healthcheck.routes.js";
import authRouter from "./routes/auth.routes.js";

app.use("/api/v1/healthcheck" , healthCheckRouter);
app.use("/api/v1/auth" , authRouter);

app.get("/" , (req , res)=>{
    res.send("Hello, Welcom to Derry!!");
})


export default app;