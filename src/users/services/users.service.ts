import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User } from '../schemas/user.schema';

@Injectable()
export class UsersService {
    constructor(@InjectModel(User.name) private userModel: Model<User>) { }

    async findOrCreate(email: string, details: Partial<User>) {
        return this.userModel.findOneAndUpdate(
            { email },
            { ...details, isActive: true },
            { upsert: true, new: true }
        ).exec();
    }

    async findByEmail(email: string) {
        return this.userModel.findOne({ email }).exec();
    }

    async findAllActive() {
        return this.userModel.find({ isActive: true }).exec();
    }

    async update(email: string, update: Partial<User>) {
        return this.userModel.findOneAndUpdate({ email }, update, { new: true }).exec();
    }
}
