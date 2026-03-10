import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
    LlmAgent,
    Gemini,
    InMemoryRunner,
    toStructuredEvents,
    EventType,
} from '@google/adk';
import { z } from 'zod';
import { SHIPPING_AGENT_PROMPT } from './templates/shipping.prompt';

@Injectable()
export class AgentService {
    private readonly logger = new Logger(AgentService.name);
    private agent: LlmAgent;
    private runner: InMemoryRunner;

    constructor(private configService: ConfigService) {
        const apiKey = this.configService.get<string>('GEMINI_API_KEY');
        if (!apiKey) {
            throw new Error('GEMINI_API_KEY is not defined');
        }

        const model = new Gemini({
            apiKey: apiKey,
            model: 'gemini-3-flash-preview',
        });

        const shippingSchema = z.object({
            isShippingEmail: z.boolean().describe('True if this email is a shipping update'),
            carrier: z.string().optional().describe('Carrier name like FedEx, DHL, etc.'),
            trackingNumber: z.string().optional().describe('The shipment tracking number'),
            status: z.string().optional().describe('Current status: Shipped, Out for delivery, Delivered'),
            estimatedDelivery: z.string().optional().describe('Date of delivery if mentioned'),
            summary: z.string().optional().describe('Brief summary of the update'),
        });

        // Enterprise Pattern: Separation of system instructions and task logic
        this.agent = new LlmAgent({
            name: 'ShippingAnalyzer',
            model: model,
            instruction: SHIPPING_AGENT_PROMPT.SYSTEM,
            outputSchema: shippingSchema,
        });

        this.runner = new InMemoryRunner({
            agent: this.agent,
        });
    }

    async analyzeEmail(subject: string, body: string): Promise<any> {
        try {
            this.logger.log(`Analyzing email with Enterprise Prompt Template: ${subject}`);

            const promptText = SHIPPING_AGENT_PROMPT.TASK_INSTRUCTION(subject, body);

            const eventStream = this.runner.runEphemeral({
                userId: 'system',
                newMessage: {
                    role: 'user',
                    parts: [{ text: promptText }],
                },
            });

            let finalContent = '';

            for await (const event of eventStream) {
                const structuredEvents = toStructuredEvents(event);
                for (const sEvent of structuredEvents) {
                    if (sEvent.type === EventType.CONTENT) {
                        finalContent += sEvent.content;
                    }
                }
            }

            if (finalContent) {
                try {
                    const cleanedContent = finalContent.replace(/```json/g, '').replace(/```/g, '').trim();
                    return JSON.parse(cleanedContent);
                } catch (e) {
                    this.logger.warn(`Fallback: Model did not return perfect JSON. String content: \${finalContent.substring(0, 100)}...`);
                    // Basic heuristic fallback to maintain resilience
                    return { isShippingEmail: finalContent.toLowerCase().includes('shipped') };
                }
            }

            return { isShippingEmail: false };
        } catch (error) {
            this.logger.error('Error in Enterprise Agent analysis', error);
            return { isShippingEmail: false };
        }
    }
}
