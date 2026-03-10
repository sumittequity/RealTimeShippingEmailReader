import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GmailService } from '../gmail/gmail.service';
import { AgentService } from '../agent/agent.service';

@Injectable()
export class ShippingService {
    private readonly logger = new Logger(ShippingService.name);
    // Note: Polling is disabled in favor of Webhooks.
    // See WebhookController for new processing logic.

    constructor(
        private configService: ConfigService,
        private gmailService: GmailService,
        private agentService: AgentService,
    ) { }

    // Legacy Polling logic - Disabled
    /*
    @Cron(CronExpression.EVERY_5_SECONDS)
    async handleEmailPolling() {
       // Logic moved to WebhookController for multi-user support
    }
    */
}
