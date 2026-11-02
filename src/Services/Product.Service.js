const Product = require('../models/Product')
const AppError = require('../utils/AppError')
const mongoose = require('mongoose');
const path = require('path');
const fs= require('fs')
const fsPromises = require("fs/promises");


    const createProduct = async (data, file, userId)=>{

        const {name, price, category, stock, lowStockThreshold, minStock} = data

        if(!file) throw new AppError("check your form ", 400);
            
        

        const findExsitProduct = await Product.findOne({
            name: name,
            owner: userId
        
        })

        if(findExsitProduct) throw new AppError("exsit product ", 400);
            
        const createProduct = await Product.create({
            name: name,
            price: price,
            category: category,
            owner: userId,
            image: file.filename,
            ...(stock !== undefined ? { stock: Number(stock) } : {}),
            ...(lowStockThreshold !== undefined ? { lowStockThreshold: Number(lowStockThreshold) } : {}),
            ...(minStock !== undefined ? { minStock: Number(minStock) } : {})
        })
        
        return {
            message: "the product has been successfully created", 
            Product: createProduct
        }
    }


    const getProduct = async(userId, querySearch, queryCategory, queryPage, queryLimit, querySort)=>{
        //search, filtering, pagnition, sorting
           const parsedPage = Number(queryPage ?? 1);
            const parsedLimit = Number(queryLimit ?? 12);

            if (
                !Number.isInteger(parsedPage) ||
                parsedPage < 1
            ) {
                throw new AppError("Page must be a positive integer", 400);
            }

            if (
                !Number.isInteger(parsedLimit) ||
                parsedLimit < 1 ||  
                parsedLimit > 50
            ) {
                throw new AppError("Limit must be between 1 and 100", 400);
            }

            const page = parsedPage;
            const limit = parsedLimit;
            const skip = (page - 1) * limit;
        const filter = {
            owner: userId
        }
        
        if(querySearch){
            filter.name = {
                $regex: querySearch,
                $options: "i"
            }
        }
        if(queryCategory){
             filter.category = {
                $regex: queryCategory,
                $options: "i"
            }
        }

        const allowedSortFields = ["name", "price", "createdAt"];

            const sortField = allowedSortFields.includes(querySort)
            ? querySort
            : "createdAt";

        const findProducts = await Product.find(filter)
                                .sort({[sortField]: -1})
                                .skip(skip)
                                .limit(limit)


        const total = await Product.countDocuments(filter);
        const totalPages = Math.ceil(total / limit)
        
        return{
            products:  findProducts,
            pagnition: {
                page,
                limit,
                total,
                totalPages
            }
        }
    }


    const updateProduct = async(data,file, paramsid, userId)=>{
        
        const findPrdct = await Product.findOne({
                _id: paramsid,
                owner: userId
            });

        if(!findPrdct) throw new AppError("Any Product find it with this ID", 404);
            
            const imageBeforeUpdate = findPrdct.image
            
            if (file) findPrdct.image = file.filename

        const {name, price, category, stock, lowStockThreshold, minStock} = data
        if (name !== undefined) findPrdct.name = name;
        if (price !== undefined) findPrdct.price = price;
        if (category !== undefined) findPrdct.category = category;
        if (stock !== undefined) findPrdct.stock = Number(stock);
        if (lowStockThreshold !== undefined) findPrdct.lowStockThreshold = Number(lowStockThreshold);
        if (minStock !== undefined) findPrdct.minStock = Number(minStock);
        await findPrdct.save();
            if(file &&
            imageBeforeUpdate &&
            imageBeforeUpdate !== file.filename){
                const imagePath = path.join(
                                         __dirname,
                                         "../..",
                                         "uploads" ,
                                         imageBeforeUpdate
                                     )
                 
                                     fs.unlink(imagePath, (err)=>{
                                         if(err){
                                             console.log("image deleted field", err.message)
                                         }
                                     })
            }
        return {
            message: "the prdouct was successfully updated",
            product: findPrdct
        }


    }


    const deleteProduct = async (productId, userId) => {
    const findPrdct = await Product.findOne({
        _id: productId,
        owner: userId
    });

    if (!findPrdct) {
        throw new AppError("The product is not found", 404);
    }

    // 1. Delete product from MongoDB
    await Product.deleteOne({
        _id: productId,
        owner: userId
    });

                  if(findPrdct.image){
                                     const imagePath = path.join(
                                         __dirname,
                                         "../..",
                                         "uploads" ,
                                         findPrdct.image
                                     )
                 
                                     fs.unlink(imagePath, (err)=>{
                                         if(err){
                                             console.log("image deleted field", err.message)
                                         }
                                     })
                                  }
                 

        return {
            message: "the product is deleted"
        }
    }


    //Analysis Products
    const analysisProducts = async (userId) => {
        const owner = new mongoose.Types.ObjectId(userId)

        const [totals] = await Product.aggregate([
            { $match: { owner } },
            {
                $group: {
                    _id: null,
                    totalProducts: { $sum: 1 },
                    totalStock: { $sum: "$stock" },
                    totalstockValue: { $sum: { $multiply: ["$price", "$stock"] } },
                    averagePrice: { $avg: "$price" },
                    totalPrice: { $sum: "$price" },
                    lowStockCount: {
                        $sum: {
                            $cond: [
                                { $and: [ { $gt: ["$stock", 0] }, { $lte: ["$stock", { $ifNull: ["$lowStockThreshold", 5] }] } ] },
                                1,
                                0
                            ]
                        }
                    },
                    outOfStockCount: { $sum: { $cond: [{ $eq: ["$stock", 0] }, 1, 0] } }
                }
            }
        ])

        if (!totals) {
            return {
                totalProducts: 0,
                totalStock: 0,
                totalstockValue: 0,
                totalStockValue: 0,
                averagePrice: 0,
                totalPrice: 0,
                lowStockCount: 0,
                outOfStockCount: 0,
                byCategory: []
            }
        }

        const byCategory = await Product.aggregate([
            { $match: { owner } },
            {
                $group: {
                    _id: { $ifNull: ["$category", "Uncategorized"] },
                    products: { $sum: 1 },
                    stock: { $sum: "$stock" },
                    value: { $sum: { $multiply: ["$price", "$stock"] } }
                }
            },
            { $sort: { value: -1 } },
            {
                $project: {
                    _id: 0,
                    category: "$_id",
                    products: 1,
                    stock: 1,
                    value: 1
                }
            }
        ])

        return {
            totalProducts: totals.totalProducts,
            totalStock: totals.totalStock,
            totalstockValue: totals.totalstockValue,
            totalStockValue: totals.totalstockValue,
            averagePrice: totals.averagePrice,
            totalPrice: totals.totalPrice,
            lowStockCount: totals.lowStockCount,
            outOfStockCount: totals.outOfStockCount,
            byCategory
        }
    }

 module.exports = { 
    createProduct, 
    getProduct, 
    updateProduct, 
    deleteProduct, 
    analysisProducts 
 }    