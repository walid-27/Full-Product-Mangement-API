const jwt = require('jsonwebtoken')
const AppError = require('../utils/AppError')


     function AuthMiddleware (req, res, next){
        const GEToken = req.headers.authorization

        if(!GEToken){
            throw new AppError("verife your access", 401)
        }

        try{
            const [Schema, token] = GEToken.split(" ")

            if(Schema !== "Bearer" || !token) {throw new AppError("invalid token", 401);}

            const decode = jwt.verify(token, process.env.SECRET_JWT)

            req.user = decode

            next()
        }
        catch(err){
            // jsonwebtoken errors (expired, malformed, bad signature)
            if(err.name === "JsonWebTokenError" || err.name === "TokenExpiredError"){
                return next(new AppError(err.name === "TokenExpiredError" ? "Session expired, please sign in again" : "invalid token", 401))
            }

            next(err)
        }
    }


    module.exports = AuthMiddleware