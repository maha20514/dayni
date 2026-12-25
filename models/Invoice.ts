import mongoose, { Schema, model, models, Document } from "mongoose";
import { EditLogSchema } from "@/lib/editLog";

export interface IInvoice extends Document {
  customerId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  amount: number;
  description: string;
  date: Date;
}

const InvoiceSchema = new Schema({
  customerId: { 
    type: Schema.Types.ObjectId, 
    ref: "Customer", 
    required: true 
  },
  userId: { 
    type: Schema.Types.ObjectId, 
    ref: "User", 
    required: true 
  },
  amount: { 
    type: Number, 
    required: true,
    min: 0 
  },
  description: { 
    type: String, 
    required: true,
    trim: true 
  },
  date: { 
    type: Date, 
    default: Date.now 
  },
  items: {
    type: [{ _id: false, name: String, qty: Number, price: Number }],
    default: [],
  },
  edits: { type: [EditLogSchema], default: [] },
}, 
{ timestamps: true });

export const Invoice = models.Invoice || model<IInvoice>("Invoice", InvoiceSchema);