import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import { authRouter } from './routes/auth'
import { motorcycleRouter } from './routes/motorcycles'
import { serviceRouter } from './routes/services'
import { fuelRouter } from './routes/fuel'
import { expenseRouter } from './routes/expenses'
import { dashboardRouter } from './routes/dashboard'
import { componentRouter } from './routes/components'
import { reminderRouter } from './routes/reminders'
import { timelineRouter } from './routes/timeline'
import { errorHandler } from './middleware/errorHandler'

const app = express()
const PORT = process.env.PORT || 3000

app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  credentials: true,
}))
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// Routes
app.use('/api/auth', authRouter)
app.use('/api/motorcycles', motorcycleRouter)
app.use('/api/motorcycles', serviceRouter)
app.use('/api/motorcycles', fuelRouter)
app.use('/api/motorcycles', expenseRouter)
app.use('/api/motorcycles', componentRouter)
app.use('/api/motorcycles', reminderRouter)
app.use('/api/motorcycles', timelineRouter)
app.use('/api/dashboard', dashboardRouter)

// Health check
app.get('/health', (_, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

app.use(errorHandler)

app.listen(PORT, () => {
  console.log(`🚀 MotoLife API running on http://localhost:${PORT}`)
})

export default app
