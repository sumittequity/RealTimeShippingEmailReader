import { PassportStrategy } from '@nestjs/passport';
import { Strategy, VerifyCallback } from 'passport-google-oauth20';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
    constructor(configService: ConfigService) {
        super({
            clientID: configService.get<string>('GMAIL_CLIENT_ID'),
            clientSecret: configService.get<string>('GMAIL_CLIENT_SECRET'),
            callbackURL: configService.get<string>('GOOGLE_CALLBACK_URL', 'http://localhost:3000/auth/google/callback'),
            scope: ['email', 'profile', 'https://www.googleapis.com/auth/gmail.modify'],
            accessType: 'offline', // Critical for refresh_token
            prompt: 'consent', // Ensure we always get a refresh_token on first login
        });
    }

    async validate(accessToken: string, refreshToken: string, profile: any, done: VerifyCallback): Promise<any> {
        const { name, emails, photos } = profile;
        const user = {
            email: emails[0].value,
            name: `${name.givenName} ${name.familyName}`,
            picture: photos[0].value,
            accessToken,
            refreshToken, // We only get this the first time or if prompt=consent
        };
        done(null, user);
    }
}
