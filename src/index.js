import dotenv from "dotenv"
import app from "./app.js"
import connectDB from "./db/index.js"

dotenv.config({
    path : "./.env"
})
const port = process.env.PORT || 5000;

connectDB()
    .then(() => {
        app.listen(port , () => {
            console.log(`Backend litening on port http://localhost:${port}`)
        })
    })
    .catch((error) =>{
        console.error("MongoDB connection error ", error);
        process.exit(1);
    })

