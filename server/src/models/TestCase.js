import mongoose from 'mongoose'
const { Schema } = mongoose
const rubric = new Schema(
  { correctness: Number, relevance: Number, completeness: Number },
  { _id: false },
)
const answer = new Schema(
  {
    model: { type: String, required: true },
    response: { type: String, required: true },
    scores: { type: rubric, default: null },
    failure: String,
    notes: String,
  },
  { _id: false },
)
const testCaseSchema = new Schema(
  {
    question: { type: String, required: true, unique: true },
    expected: { type: String, required: true },
    answers: [answer],
  },
  { timestamps: true },
)
export default mongoose.model('TestCase', testCaseSchema)
