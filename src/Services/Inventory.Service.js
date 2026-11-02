const Product = require('../models/Product')
const StockMovement = require("../models/inventroy");
const AppError = require('../utils/AppError');
const { runAtomically } = require('../utils/transaction');


    const StockIn = async(data, productId, userId)=>{

        const { quantity } = data ?? {};

        if(quantity <= 0 || !Number.isInteger(quantity)) throw new AppError("Quantity must be a positive integer", 400)

        return runAtomically(async (session)=>{

            const query = Product.findOne({
                owner: userId,
                _id: productId
            })
            if (session) query.session(session)

            const findProduct = await query

            if (!findProduct) throw new AppError("this product no found it", 404)

            const stockBefore = findProduct.stock;
            const stockAfter = findProduct.stock + quantity;

            findProduct.stock = stockAfter

            const [createMovment] = await StockMovement.create(
                [{
                    owner: userId,
                    product: productId,
                    action: "in",
                    quantity: quantity,
                    stockBefore: stockBefore,
                    stockAfter: stockAfter
                }],
                session ? { session } : {}
            )

            await findProduct.save(session ? { session } : {});

            return createMovment
        })
    }

    const StockOut = async(data, productId, userId, session=null )=>{

        const {quantity} = data

        if( typeof quantity !== "number"  || quantity <= 0 || !Number.isInteger(quantity)) throw new AppError("Quantity must be a positive integer", 400)

        // Called from an outer transaction (e.g. order creation): reuse its session.
        if (session) return StockOutWithSession({ quantity }, productId, userId, session)

        return runAtomically((ownSession)=> StockOutWithSession({ quantity }, productId, userId, ownSession))
    }

    const StockOutWithSession = async(data, productId, userId, session) => {

        const { quantity } = data

        const findOptions = { returnDocument: "before" }
        if (session) findOptions.session = session

        const updatedProduct = await Product.findOneAndUpdate(
        {
            owner: userId,
            _id: productId,
            stock: { $gte: quantity }
        },
        {
            $inc: { stock: -quantity }
        },
        findOptions
        );

        if (!updatedProduct) {
            const existsQuery = Product.exists({
                owner: userId,
                _id: productId
            })
            if (session) existsQuery.session(session)

            const productExists = await existsQuery

            if (!productExists) {
                throw new AppError("Product not found", 404);
            }

            throw new AppError("Insufficient stock", 409);
        }

        const stockBefore = updatedProduct.stock;
        const stockAfter = stockBefore - quantity;

        const [createMovment] = await StockMovement.create(
            [{
                owner: userId,
                product: productId,
                action: "out",
                quantity: quantity,
                stockBefore: stockBefore,
                stockAfter: stockAfter
            }],
            session ? { session } : {}
        )

        return createMovment;
    }

        const stockAlert = async(userId)=>{

            const findLowStockProduct = await Product.find({
                owner: userId,
                stock: { $gt: 0 },
                $expr:{
                $lte: ["$stock", "$lowStockThreshold"]
                }
            })

            return findLowStockProduct ;
        }

         const OutStock= async( userId)=>{

            const findOutStockProduct = await Product.find({
                owner: userId,
                stock: 0
            })

            return findOutStockProduct ;
        }

        // Movement history (stock-in / stock-out audit trail)
        const getMovements = async(userId, queryAction, queryProduct, queryPage, queryLimit)=>{

            const parsedPage = Number(queryPage ?? 1);
            const parsedLimit = Number(queryLimit ?? 12);

            if(!Number.isInteger(parsedPage) || parsedPage < 1) throw new AppError("Page must be a positive integer", 400);
            if(!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > 100) throw new AppError("Limit must be between 1 and 100", 400);

            const page = parsedPage;
            const limit = parsedLimit;
            const skip = (page - 1) * limit;

            const filter = { owner: userId }
            if(queryAction) filter.action = queryAction
            if(queryProduct) filter.product = queryProduct

            const movements = await StockMovement.find(filter)
                .populate("product", "name image price category")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)

            const total = await StockMovement.countDocuments(filter);
            const totalPages = Math.ceil(total / limit);

            return {
                movements,
                pagnition: { page, limit, total, totalPages }
            }
        }

    module.exports = {
        StockIn,
        StockOut,
        stockAlert,
        OutStock,
        getMovements
    }
