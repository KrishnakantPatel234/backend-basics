class ApiError extends Error{
    constructor(
        statusCode,
        message = "Something went Wrong",
        data = null,        
        errors =[],
        success = false, 
        stack = ""
    ){
        super(message)
        this.statusCode = statusCode
        this.data = data
        this.message = message
        this.success = this.success
        this.errors = errors

        if(stack){
            this.stack = stack
        }else{
            Error.captureStackTrace(this , this.constructor)
        }
    }
}

export {ApiError};