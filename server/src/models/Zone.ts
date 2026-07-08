import mongoose, { Document, Schema } from 'mongoose';

export interface IZone extends Document {
  userId: mongoose.Types.ObjectId;
  name: string;
  bounds: {
    south: number;
    west: number;
    north: number;
    east: number;
  };
  category: string;
  searchText: string;
  results: any[];
  resultCount: number;
  leadIds: mongoose.Types.ObjectId[];
  status: 'active' | 'archived';
  createdAt: Date;
  updatedAt: Date;
}

const zoneSchema = new Schema<IZone>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      default: '',
      trim: true,
    },
    bounds: {
      south: { type: Number, required: true },
      west: { type: Number, required: true },
      north: { type: Number, required: true },
      east: { type: Number, required: true },
    },
    category: {
      type: String,
      default: 'all',
    },
    searchText: {
      type: String,
      default: '',
    },
    results: {
      type: [Schema.Types.Mixed] as any,
      default: [],
    },
    resultCount: {
      type: Number,
      default: 0,
    },
    leadIds: [
      {
        type: Schema.Types.ObjectId,
        ref: 'Lead',
      },
    ],
    status: {
      type: String,
      enum: ['active', 'archived'],
      default: 'active',
    },
  },
  {
    timestamps: true,
  }
);

zoneSchema.index({ userId: 1, createdAt: -1 });
zoneSchema.index({ userId: 1, status: 1 });

export const Zone = mongoose.model<IZone>('Zone', zoneSchema);
