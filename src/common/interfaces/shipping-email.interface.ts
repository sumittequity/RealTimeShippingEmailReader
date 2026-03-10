export interface ShippingEmailData {
    id: string; // Gmail message ID
    date: string;
    from: string;
    subject: string;
    carrier?: string;
    trackingNumber?: string;
    status?: string;
    estimatedDelivery?: string;
    extractedContent: string;
}

export interface EmailClassification {
    isShippingEmail: boolean;
    confidence: number;
}
