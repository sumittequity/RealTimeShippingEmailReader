# Real-Time Shipping Email Reader (Enterprise Grade)

This is a robust **Nest.js** application designed to automate the extraction of shipping and tracking information from your Gmail inbox in real-time. It leverages the **Google Agent Development Kit (ADK)** and **Gemini AI** to intelligently classify emails and extract structured data.

---

## 🚀 Tech Stack
- **Framework:** [Nest.js](https://nestjs.com/) (Modular Architecture)
- **AI Orchestration:** [Google Agent Development Kit (ADK)](https://github.com/google/adk)
- **LLM Model:** Gemini 3 Flash Preview (Optimized for speed & reasoning)
- **Email Service:** Google Gmail API (OAuth2)
- **Scheduling:** @nestjs/schedule (High-frequency Polling)
- **Data Storage:** Local JSON (Expandable to DB)

---

## 🛠️ Local Setup Instructions

Follow these steps to get the project running on your local machine:

### 1. Prerequisites
- Node.js (v18 or higher)
- npm (v9 or higher)
- A Google Cloud Project with Gmail API enabled.

### 2. Google Cloud Setup (OAuth2)
To allow the app to read your emails, you need credentials:
1. Go to [Google Cloud Console](https://console.cloud.google.com/).
2. **Create OAuth Client ID**: 
   - Application Type: **Web Application**.
   - Authorized Redirect URI: `https://developers.google.com/oauthplayground`.
3. **Generate Refresh Token**:
   - Go to [OAuth2 Playground](https://developers.google.com/oauthplayground).
   - Use your own `Client ID` & `Client Secret` in settings.
   - Authorize scope: `https://www.googleapis.com/auth/gmail.modify`.
   - Exchange authorization code for tokens and copy the **Refresh Token**.

### 3. Gemini API Key
- Get your API key from [Google AI Studio](https://aistudio.google.com/app/apikey).

### 4. Environment Configuration
Create a `.env` file in the root directory:
```env
# Gmail Credentials
GMAIL_CLIENT_ID=your_client_id.apps.googleusercontent.com
GMAIL_CLIENT_SECRET=your_client_secret
GMAIL_REFRESH_TOKEN=your_refresh_token

# AI Configuration
GEMINI_API_KEY=your_gemini_api_key

# App Settings
SHIPPING_DATA_FILE=shipping_emails.json
```

### 5. Installation & Run
```bash
# 1. Install dependencies
npm install

# 2. Start the application
npm run start:dev
```

---

## 🔄 Working Flow

The application follows a highly decoupled, enterprise-standard data flow:

### 1. Polling Layer (`ShippingService`)
- A **Cron Job** triggers every 5 seconds.
- **Concurrency Guard**: A flag ensures that if a previous processing cycle is still running, the new cycle is skipped to prevent duplicate processing or rate-limiting.

### 2. Extraction Layer (`GmailService`)
- Uses the `GMAIL_REFRESH_TOKEN` to fetch the latest **Unread** emails.
- Extracts the Subject and Body (handling Base64 decoding and HTML-to-text conversion).

### 3. Intelligence Layer (`AgentService`)
- **Enterprise Prompting**: Uses externalized templates (`shipping.prompt.ts`) with "Few-Shot" examples to guide the AI.
- **ADK-TS Implementation**: Uses `LlmAgent` and `InMemoryRunner` to process the email content.
- **Structured Output**: The AI returns a clean JSON object containing `carrier`, `trackingNumber`, `status`, and `estimatedDelivery`.

### 4. Storage & State Layer
- If the email is classified as a shipping update, the data is saved into `shipping_emails.json`.
- The email is then **marked as read** in your Gmail inbox to ensure it's not processed again.

---

## 📂 Project Structure
- `src/gmail/`: Gmail API integration and authentication.
- `src/agent/`: AI Agent logic, schemas, and enterprise prompt templates.
- `src/shipping/`: The main orchestrator that handles polling and file I/O.
- `src/common/`: Shared interfaces and types.

---

## 🧪 Testing Locally
To test if it's working:
1. Send an email to yourself with a subject like *"Your order has been shipped"* and include a tracking number in the body.
2. Keep the email **Unread**.
3. Watch the terminal logs; within seconds, the data will appear in `shipping_emails.json`.
