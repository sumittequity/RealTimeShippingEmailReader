import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { ConfigService } from '@nestjs/config';
import { GmailService } from '../gmail/gmail.service';
import { AgentService } from '../agent/agent.service';
import { ShippingEmailData } from '../common/interfaces/shipping-email.interface';
import * as fs from 'fs-extra';
import * as path from 'path';

@Injectable()
export class ShippingService {
    private readonly logger = new Logger(ShippingService.name);
    private readonly dataFilePath: string;
    private isProcessing = false;

    constructor(
        private configService: ConfigService,
        private gmailService: GmailService,
        private agentService: AgentService,
    ) {
        const fileName = this.configService.get<string>('SHIPPING_DATA_FILE', 'shipping_emails.json');
        this.dataFilePath = path.join(process.cwd(), fileName);
    }

    @Cron(CronExpression.EVERY_5_SECONDS)
    async handleEmailPolling() {
        if (this.isProcessing) {
            this.logger.warn('Polling is already in progress. Skipping this cycle.');
            return;
        }

        this.isProcessing = true;
        this.logger.log('Started polling for new emails...');

        try {
            const messages = await this.gmailService.getUnreadEmails();

            if (messages.length === 0) {
                this.logger.log('No new unread emails found.');
                return;
            }

            this.logger.log(`Found ${messages.length} unread emails. Processing...`);

            for (const msg of messages) {
                if (msg.id) {
                    await this.processEmail(msg.id);
                }
            }
        } catch (error) {
            this.logger.error('Error during email polling', error);
        } finally {
            this.isProcessing = false;
        }
    }

    private async processEmail(id: string) {
        try {
            const details = await this.gmailService.getEmailDetails(id);

            if (!details.payload || !details.payload.headers) {
                this.logger.warn(`Email ${id} has no payload or headers. Skipping.`);
                return;
            }

            const headers = details.payload.headers;

            const subject = headers.find(h => h.name === 'Subject')?.value || 'No Subject';
            const from = headers.find(h => h.name === 'From')?.value || 'Unknown';
            const date = headers.find(h => h.name === 'Date')?.value || new Date().toISOString();
            const body = this.gmailService.getEmailBody(details.payload);

            const analysis = await this.agentService.analyzeEmail(subject, body);

            if (analysis.isShippingEmail) {
                this.logger.log(`Confirmed shipping email: ${subject}. Saving to file.`);

                const shippingData: ShippingEmailData = {
                    id: details.id || id,
                    date,
                    from,
                    subject,
                    carrier: analysis.carrier,
                    trackingNumber: analysis.trackingNumber,
                    status: analysis.status,
                    estimatedDelivery: analysis.estimatedDelivery,
                    extractedContent: analysis.summary || 'No summary provided',
                };

                await this.saveToFile(shippingData);
            } else {
                this.logger.log(`Email is not related to shipping: ${subject}`);
            }

            // Mark as read after processing
            await this.gmailService.markAsRead(id);

        } catch (error) {
            this.logger.error(`Failed to process email ${id}`, error);
        }
    }

    private async saveToFile(data: ShippingEmailData) {
        try {
            let currentData: ShippingEmailData[] = [];

            if (await fs.pathExists(this.dataFilePath)) {
                currentData = await fs.readJson(this.dataFilePath);
            }

            currentData.push(data);

            await fs.writeJson(this.dataFilePath, currentData, { spaces: 2 });
            this.logger.log(`Successfully saved shipping data for ID: ${data.id}`);
        } catch (error) {
            this.logger.error('Error saving data to file', error);
        }
    }
}
