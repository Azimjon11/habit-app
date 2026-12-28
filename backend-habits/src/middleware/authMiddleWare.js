import  jwt from "jsonwebtoken";
export default function authMiddleWare(req, res, next){
    const authorization = req.headers.authorization
    if(!authorization){
        return res.status(401).json({message:"No token provided"})
    }
    const token = authorization
    if(!token){
        return res.status(401).json({message:"No token provided"})
    }
    jwt.verify(token, process.env.JWT_SECRET, (err, decoded)=>{
        if (
      err ||
      !decoded ||
      typeof decoded === "string" ||
      typeof decoded.id === "undefined"
    ) {
      return res.status(401).json({ message: "Invalid token" });
    }

    req.userId = decoded.id;
    next();
    })
}