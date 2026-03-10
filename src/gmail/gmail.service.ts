import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { google, gmail_v1 } from 'googleapis';
import { User } from '../users/schemas/user.schema';

@Injectable()
export class GmailService {
    private readonly logger = new Logger(GmailService.name);

    constructor(private configService: ConfigService) { }

    private getClient(user?: User) {
        const clientId = this.configService.get<string>('GMAIL_CLIENT_ID');
        const clientSecret = this.configService.get<string>('GMAIL_CLIENT_SECRET');

        const auth = new google.auth.OAuth2(clientId, clientSecret);

        // Default to .env credentials for legacy/admin flows, 
        // OR use specific user refresh token
        const refreshToken = user?.refreshToken || this.configService.get<string>('GMAIL_REFRESH_TOKEN');

        auth.setCredentials({ refresh_token: refreshToken });
        return google.gmail({ version: 'v1', auth });
    }

    /**
     * Subscribes a user to Google Cloud Pub/Sub push notifications.
     */
    async watchUserInbox(user: User): Promise<void> {
        try {
            const gmail = this.getClient(user);
            const topicName = this.configService.get<string>('GOOGLE_PUB_SUB_TOPIC');

            this.logger.log(`Subscribing user ${user.email} to Gmail watch on topic: ${topicName}`);

            const res = await gmail.users.watch({
                userId: 'me',
                requestBody: {
                    labelIds: ['INBOX'],
                    topicName,
                },
            });

            // Note: HistoryId is provided here. We can save it to track changes.
            // Expiration is also provided.
            this.logger.log(`Watch successful for ${user.email}. HistoryID: ${res.data.historyId}`);
        } catch (error) {
            this.logger.error(`Error starting watch for ${user.email}`, error);
        }
    }

    /**
     * Fetches only messages that changed since the lastHistoryId.
     */
    async getHistoryMessages(user: User, currentHistoryId: string): Promise<gmail_v1.Schema$Message[]> {
        try {
            const gmail = this.getClient(user);
            const res = await gmail.users.history.list({
                userId: 'me',
                startHistoryId: user.lastHistoryId || currentHistoryId,
                historyTypes: ['messageAdded'],
            });

            const messages: gmail_v1.Schema$Message[] = [];
            if (res.data.history) {
                res.data.history.forEach(h => {
                    if (h.messagesAdded) {
                        h.messagesAdded.forEach(ma => {
                            if (ma.message) messages.push(ma.message);
                        });
                    }
                });
            }
            return messages;
        } catch (error) {
            this.logger.error(`Error fetching history for ${user.email}`, error);
            return [];
        }
    }

    async getEmailDetails(id: string, user?: User): Promise<gmail_v1.Schema$Message> {
        try {
            const gmail = this.getClient(user);
            const res = await gmail.users.messages.get({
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

    async markAsRead(id: string, user?: User) {
        try {
            const gmail = this.getClient(user);
            await gmail.users.messages.modify({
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
