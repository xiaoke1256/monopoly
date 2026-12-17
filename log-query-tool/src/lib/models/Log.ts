import mongoose, { Schema, Model, Document } from 'mongoose';

export type LogLevel = 'all' | 'debug' | 'info' | 'warn' | 'error' | 'fatal';

export interface ILog extends Document {
  sessionId?: string;
  userId?: string;
  level: LogLevel;
  logContent: string;
  logTime: Date;
}

const LogSchema = new Schema<ILog>(
  {
    sessionId: { type: String, required: false },
    userId: { type: String, required: false },
    level: {
      type: String,
      required: true,
      enum: ['all', 'debug', 'info', 'warn', 'error', 'fatal'],
    },
    logContent: { type: String, required: true },
    logTime: { type: Date, required: true, default: Date.now },
  },
  { timestamps: false }
);

// 复用已注册的 model，避免 Next.js 热重载下 OverwriteModelError
export const Log: Model<ILog> =
  (mongoose.models as any).Log ||
  mongoose.model<ILog>('Log', LogSchema);
