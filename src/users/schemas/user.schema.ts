import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true })
export class User extends Document {
    @Prop({ required: true, unique: true })
    email: string;

    @Prop()
    name: string;

    @Prop({ required: true })
    refreshToken: string;

    @Prop()
    accessToken?: string;

    @Prop()
    lastHistoryId?: string; // Used for incremental Gmail sync

    @Prop()
    webhookExpiration?: number; // Timestamp when Gmail 'watch' expires

    @Prop({ default: true })
    isActive: boolean;
}

export const UserSchema = SchemaFactory.createForClass(User);
