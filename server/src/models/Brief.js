import mongoose from 'mongoose';

const briefContent = {
  overview: { type: String, default: '' },
  goals: { type: [String], default: [] },
  targetUsers: { type: [String], default: [] },
  scopeIn: { type: [String], default: [] },
  scopeOut: { type: [String], default: [] },
  deliverables: { type: [String], default: [] },
  constraints: { type: [String], default: [] },
  timeline: { type: String, default: '' },
  budget: { type: String, default: '' },
};

const gapSchema = new mongoose.Schema(
  {
    field: String,
    issue: String,
    severity: { type: String, enum: ['high', 'medium', 'low'], default: 'medium' },
  },
  { _id: false }
);

const questionSchema = new mongoose.Schema({
  question: { type: String, required: true },
  field: { type: String, default: '' },
  answer: { type: String, default: '' },
});

const versionSchema = new mongoose.Schema(
  {
    brief: briefContent,
    note: String,
    completeness: Number,
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const commentSchema = new mongoose.Schema(
  { name: String, field: { type: String, default: '' }, text: String, createdAt: { type: Date, default: Date.now } },
  { _id: false }
);

const briefSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, default: 'Untitled brief', maxlength: 140 },
    rawRequest: { type: String, required: true },
    clientReplies: { type: String, default: '' },
    brief: briefContent,
    gaps: { type: [gapSchema], default: [] },
    questions: { type: [questionSchema], default: [] },
    completeness: { type: Number, default: 0 },
    engine: { type: String, default: 'demo' },
    estimate: {
      rate: Number,
      hoursPerWeek: Number,
      items: { type: [new mongoose.Schema({ name: String, hours: Number }, { _id: false })], default: [] },
    },
    share: { token: { type: String, index: true, sparse: true }, showEstimate: { type: Boolean, default: false } },
    comments: { type: [commentSchema], default: [] },
    approval: { name: String, at: Date, brief: briefContent },
    versions: { type: [versionSchema], default: [] },
  },
  { timestamps: true }
);

export default mongoose.model('Brief', briefSchema);
