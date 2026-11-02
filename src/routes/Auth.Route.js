const express = require('express');
const { register, login, profile } = require('../Controllers/Auth.Controller');
const AuthMiddleware = require('../middleware/AuthMiddleware');
 
const router = express.Router();


router.post("/register", register)

router.post("/login", login)

router.get("/me", AuthMiddleware, profile)



module.exports= router;
