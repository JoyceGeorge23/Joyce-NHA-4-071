const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    type: {
      type: String,
      enum: ["urgent", "academic", "info", "system"],
      default: "info",
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    read: {
      type: Boolean,
      default: false,
    },
    senderName: {
      type: String,
      trim: true,
    },
    recipientLabel: {
      type: String,
      trim: true,
    },
    attachment: {
      name: { type: String, trim: true },
      size: { type: Number },
      mimeType: { type: String, trim: true },
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Notification", notificationSchema);
