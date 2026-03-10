import { Module } from '@nestjs/common';
import { ShippingService } from './shipping.service';
import { GmailModule } from '../gmail/gmail.module';
import { AgentModule } from '../agent/agent.module';

@Module({
  imports: [GmailModule, AgentModule],
  providers: [ShippingService],
})
export class ShippingModule { }
