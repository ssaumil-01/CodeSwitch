const mongoose = require('mongoose');

const cardSchema = new mongoose.Schema(
  {
    sectionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Section', required: true },
    box: { type: Number, min: 1, max: 5, default: 1 },
    nextReviewAt: { type: Date, default: Date.now }, // new cards are due straight away
  },
  { _id: false },
);

const deckSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true },
    cards: { type: [cardSchema], default: [] },
  },
  { timestamps: true },
);

module.exports = mongoose.model('Deck', deckSchema);
