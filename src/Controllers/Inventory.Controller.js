const { Inventory: inventory } = require("../Services")

    const StockIn = async(req, res, next)=>{
        
        try{
            const stock = await inventory.StockIn(req.body, req.params.id, req.user.userId)
            res.status(201).json({
                new_Quantity: stock
            })
        }catch(err){
            next(err)
        }
    }

    const StockOut = async(req, res, next)=>{
        
        try{
            const stock = await inventory.StockOut(req.body, req.params.id, req.user.userId)
            res.status(201).json({
                new_Quantity: stock
            })
        }catch(err){
            next(err)
        }
    }

    const stockAlert = async(req, res, next)=>{
        
        try{
            const stock = await inventory.stockAlert(  req.user.userId)
            res.status(201).json({
                low_Quantity: stock
            })
        }catch(err){
            next(err)
        }
    }

    const OutStock = async(req, res, next)=>{
        
        try{
            const stock = await inventory.OutStock( req.user.userId)
            res.status(201).json({
                out_Quantity: stock
            })
        }catch(err){
            next(err)
        }
    }

    // Stock movement history (audit trail of stock-in / stock-out)
    const getMovements = async(req, res, next)=>{
        try{
            const movements = await inventory.getMovements(
                req.user.userId,
                req.query.action,
                req.query.product,
                req.query.page,
                req.query.limit
            )
            res.status(200).json(movements)
        }catch(err){
            next(err)
        }
    }

    module.exports = {
        StockIn,
        StockOut,
        stockAlert,
        OutStock,
        getMovements
    }
