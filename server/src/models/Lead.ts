import mongoose, { Document, Schema } from 'mongoose';

export interface IEmailHistoryEntry {
  sentAt: Date;
  body: string;
  subject: string;
  status: 'sent' | 'failed';
  error?: string;
}

export interface ILead extends Document {
  userId: mongoose.Types.ObjectId;
  name: string;
  category: string;
  address: string;
  phone: string;
  website: string;
  email: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  osmId: string;
  osmTags: Map<string, string>;
  notes: string;
  status: 'new' | 'contacted' | 'converted' | 'rejected';
  tags: string[];
  emailHistory: IEmailHistoryEntry[];
  createdAt: Date;
  updatedAt: Date;
}

const leadSchema = new Schema<ILead>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Business name is required'],
      trim: true,
    },
    category: {
      type: String,
      default: '',
    },
    address: {
      type: String,
      default: '',
    },
    phone: {
      type: String,
      default: '',
    },
    website: {
      type: String,
      default: '',
    },
    email: {
      type: String,
      default: '',
    },
    coordinates: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
    osmId: {
      type: String,
      default: '',
    },
    osmTags: {
      type: Map,
      of: String,
      default: new Map(),
    },
    notes: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['new', 'contacted', 'converted', 'rejected'],
      default: 'new',
    },
    tags: {
      type: [String],
      default: [],
    },
    emailHistory: {
      type: [{
        sentAt: { type: Date, default: Date.now },
        body: { type: String, required: true },
        subject: { type: String, required: true },
        status: { type: String, enum: ['sent', 'failed'], default: 'sent' },
        error: { type: String },
      }],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

export const Lead = mongoose.model<ILead>('Lead', leadSchema);
