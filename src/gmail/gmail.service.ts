import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { google, gmail_v1 } from 'googleapis';

@Injectable()
export class GmailService {
    private readonly logger = new Logger(GmailService.name);
    private gmail: gmail_v1.Gmail;

    constructor(private configService: ConfigService) {
        const clientId = this.configService.get<string>('GMAIL_CLIENT_ID');
        const clientSecret = this.configService.get<string>('GMAIL_CLIENT_SECRET');
        const refreshToken = this.configService.get<string>('GMAIL_REFRESH_TOKEN');

        const auth = new google.auth.OAuth2(clientId, clientSecret);
        auth.setCredentials({ refresh_token: refreshToken });

        this.gmail = google.gmail({ version: 'v1', auth });
    }

    async getUnreadEmails(): Promise<gmail_v1.Schema$Message[]> {
        try {
            const res = await this.gmail.users.messages.list({
                userId: 'me',
                q: 'is:unread',
            });

            return res.data.messages || [];
        } catch (error) {
            this.logger.error('Error fetching unread emails', error);
            return [];
        }
    }

    async getEmailDetails(id: string): Promise<gmail_v1.Schema$Message> {
        try {
            const res = await this.gmail.users.messages.get({
                userId: 'me',
                id,
                format: 'full',
            });
            return res.data;
        } catch (error) {
            this.logger.error(`Error fetching email details for ID: ${id}`, error);
            throw error;
        }
    }

    async markAsRead(id: string) {
        try {
            await this.gmail.users.messages.modify({
                userId: 'me',
                id,
                requestBody: {
                    removeLabelIds: ['UNREAD'],
                },
            });
        } catch (error) {
            this.logger.error(`Error marking email ${id} as read`, error);
        }
    }

    getEmailBody(payload: gmail_v1.Schema$MessagePart): string {
        let body = '';
        if (payload.parts) {
            for (const part of payload.parts) {
                body += this.getEmailBody(part);
            }
        } else if (payload.body && payload.body.data) {
            body += Buffer.from(payload.body.data, 'base64').toString('utf-8');
        }
        return body;
    }
}
