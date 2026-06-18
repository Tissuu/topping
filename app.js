import 'dotenv/config'
import express from 'express'
import { db } from './src/db/index.js'
import { drinks } from './src/db/schema.js'

const app = express()

app.get("/drinks", async (req, res) => {
    const rows = await db.select().from(drinks)
    res.json(rows)
})
app.listen(3000, () => {
    console.log('Server is running on port 3000')
})
