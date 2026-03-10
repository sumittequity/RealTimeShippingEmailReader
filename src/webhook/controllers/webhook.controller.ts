import { Controller, Post, Body, Logger } from '@nestjs/common';
import { GmailService } from '../../gmail/gmail.service';
import { UsersService } from '../../users/services/users.service';
import { AgentService } from '../../agent/agent.service';
import * as fs from 'fs-extra';
import * as path from 'path';

@Controller('gmail/webhook')
export class WebhookController {
    private readonly logger = new Logger(WebhookController.name);

    constructor(
        private gmailService: GmailService,
        private usersService: UsersService,
        private agentService: AgentService,
    ) { }

    @Post()
    async handleGmailNotification(@Body() body: any) {
        try {
            if (!body.message?.data) return { status: 'ok' };

            const decodedData = JSON.parse(Buffer.from(body.message.data, 'base64').toString());
            const { emailAddress, historyId } = decodedData;

            this.logger.log(`Received Gmail notification for user: ${emailAddress}. HistoryID: ${historyId}`);

            const user = await this.usersService.findByEmail(emailAddress);
            if (!user) {
                this.logger.warn(`User ${emailAddress} not found in database. Ignoring.`);
                return { status: 'ignored' };
            }

            const messages = await this.gmailService.getHistoryMessages(user, historyId);

            for (const msg of messages) {
                if (!msg.id) continue;
                await this.processMessage(msg.id, user);
            }

            await this.usersService.update(user.email, { lastHistoryId: historyId });

            return { status: 'processed' };
        } catch (error) {
            this.logger.error('Error handling Gmail webhook', error);
            return { status: 'error' };
        }
    }

    private async processMessage(id: string, user: any) {
        try {
            const details = await this.gmailService.getEmailDetails(id, user);
            if (!details.payload) return;

            const headers = details.payload.headers || [];
            const subject = headers.find(h => h.name === 'Subject')?.value || 'No Subject';
            const from = headers.find(h => h.name === 'From')?.value || 'Unknown';
            const date = headers.find(h => h.name === 'Date')?.value || new Date().toISOString();
            const body = this.gmailService.getEmailBody(details.payload);

            const analysis = await this.agentService.analyzeEmail(subject, body);

            if (analysis.isShippingEmail) {
                this.logger.log(`[${user.email}] Confirmed shipping email: ${subject}. Saving.`);

                const shippingEntry = {
                    userId: user.email,
                    id: details.id,
                    date,
                    from,
                    subject,
                    carrier: analysis.carrier || 'Unknown',
                    trackingNumber: analysis.trackingNumber || 'Unknown',
                    status: analysis.status || 'Unknown',
                    summary: analysis.summary || 'No summary',
                };

                const filePath = path.join(process.cwd(), 'shipping_emails.json');
                let currentData: any[] = [];
                if (await fs.pathExists(filePath)) {
                    currentData = await fs.readJson(filePath);
                }
                currentData.push(shippingEntry);
                await fs.writeJson(filePath, currentData, { spaces: 2 });
            }
        } catch (error) {
            this.logger.error(`Error processing message ${id} for user ${user.email}`, error);
        }
    }
}
