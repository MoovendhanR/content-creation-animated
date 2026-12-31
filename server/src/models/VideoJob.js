import mongoose from 'mongoose';

const videoJobSchema = new mongoose.Schema({
  theme: {
    type: String,
    enum: ['high-contrast-sensory', 'toddler-flashcards'],
    required: true
  },
  durationSeconds: {type: Number, required: true, min: 3, max: 300},
  backgroundLullabyPath: {type: String, default: ''},
  title: {type: String, required: true, trim: true, maxlength: 100},
  description: {type: String, default: '', maxlength: 5000},
  tags: [{
    type: String,
    trim: true,
    maxlength: 100,
    validate: {
      validator: (tag) => tag.length > 0,
      message: 'Tags cannot be empty'
    }
  }],
  items: [{
    label: {type: String, required: true, trim: true, maxlength: 50},
    icon: {type: String, enum: ['circle', 'sun', 'star', 'heart'], default: 'circle'},
    color: {type: String, default: '#60a5fa', match: /^#[0-9a-f]{6}$/i}
  }],
  status: {
    type: String,
    enum: ['queued', 'rendering', 'uploading', 'completed', 'failed'],
    default: 'queued',
    index: true
  },
  renderedFilePath: {type: String, default: ''},
  youtubeVideoId: {type: String, default: ''},
  errorLog: {type: String, default: ''}
}, {timestamps: true});

videoJobSchema.index({status: 1, createdAt: 1});

export default mongoose.model('VideoJob', videoJobSchema);
