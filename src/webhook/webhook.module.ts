import { Module } from '@nestjs/common';
import { WebhookController } from './controllers/webhook.controller';
import { GmailModule } from '../gmail/gmail.module';
import { UsersModule } from '../users/users.module';
import { AgentModule } from '../agent/agent.module';

@Module({
    imports: [GmailModule, UsersModule, AgentModule],
    controllers: [WebhookController],
})
export class WebhookModule { }
