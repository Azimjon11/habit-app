import express from 'express'
import 'dotenv/config'
import authRoutes from './Routes/authRoutes.js'
import todoRoutes from './Routes/todoRoutes.js'
import authMiddleWare from './middleware/authMiddleWare.js'
const app = express()
const PORT = process.env.PORT || 5003
app.use(express.json())
app.get('/health', (_req, res) => {
    res.json({ status: 'ok' })
})
app.use("/auth", authRoutes);
app.use('/todos', authMiddleWare, todoRoutes)
app.listen(PORT, ()=>{
    console.log(`Server is running on port ${PORT}`)
})