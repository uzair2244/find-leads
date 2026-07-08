import mongoose, { Document, Schema } from 'mongoose';

export interface ISearchCache extends Document {
  userId: mongoose.Types.ObjectId;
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
  createdAt: Date;
  updatedAt: Date;
}

const searchCacheSchema = new Schema<ISearchCache>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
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
  },
  {
    timestamps: true,
  }
);

// Index for quick lookup by bounds and category
searchCacheSchema.index({ userId: 1, category: 1, searchText: 1 });
searchCacheSchema.index({ userId: 1, 'bounds.south': 1, 'bounds.west': 1, 'bounds.north': 1, 'bounds.east': 1 });

export const SearchCache = mongoose.model<ISearchCache>('SearchCache', searchCacheSchema);
