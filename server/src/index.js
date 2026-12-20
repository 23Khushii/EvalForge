import 'dotenv/config'
import mongoose from 'mongoose'
import app from './app.js'
import TestCase from './models/TestCase.js'

const port = Number(process.env.PORT || 5000)
const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27018/evalforge'
try {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 6000 })
  await TestCase.init()
  app.listen(port, '127.0.0.1', () => console.log('EvalForge is ready at http://127.0.0.1:' + port))
} catch (error) {
  console.error('Startup failed (' + error.name + '). Check MongoDB and server/.env, then restart.')
  process.exit(1)
}
