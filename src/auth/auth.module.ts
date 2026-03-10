import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { GoogleStrategy } from './strategies/google.strategy';
import { AuthController } from './controllers/auth.controller';
import { UsersModule } from '../users/users.module';
import { GmailModule } from '../gmail/gmail.module';

@Module({
    imports: [
        PassportModule.register({ defaultStrategy: 'google' }),
        UsersModule,
        GmailModule,
    ],
    providers: [GoogleStrategy],
    controllers: [AuthController],
})
export class AuthModule { }
