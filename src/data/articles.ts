/**
 * Realistic test data for reranking demonstrations
 *
 * These examples are designed to show cases where:
 * 1. Vector search alone may struggle (synonym/intent mismatches)
 * 2. Reranking improves result quality
 */

// =============================================================================
// Customer Support Knowledge Base
// =============================================================================

export const supportArticles = [
  {
    id: 'KB001',
    title: 'How to Reset Your Password',
    content:
      'To reset your password, click "Forgot Password" on the login page. Enter your email address and we will send you a reset link. The link expires in 24 hours.',
  },
  {
    id: 'KB002',
    title: 'Billing and Payment Methods',
    content:
      'We accept Visa, MasterCard, American Express, and PayPal. To update your payment method, go to Settings > Billing > Payment Methods. Invoices are sent on the 1st of each month.',
  },
  {
    id: 'KB003',
    title: 'Account Plan Changes',
    content:
      'To cancel your subscription, navigate to Settings > Subscription > Cancel Plan. Your access will continue until the end of your billing period. Refunds are available within 14 days of purchase.',
  },
  {
    id: 'KB004',
    title: 'Two-Factor Authentication Setup',
    content:
      'Enable 2FA for extra security. Go to Settings > Security > Two-Factor Auth. Scan the QR code with Google Authenticator or Authy. Save your backup codes in a safe place.',
  },
  {
    id: 'KB005',
    title: 'Exporting Your Data',
    content:
      'You can export all your data at any time. Go to Settings > Privacy > Export Data. We will prepare a ZIP file with your information and email you when it is ready for download.',
  },
  {
    id: 'KB006',
    title: 'API Rate Limits',
    content:
      'Free tier: 100 requests/hour. Pro tier: 10,000 requests/hour. Enterprise: unlimited. Rate limit headers are included in every response. Contact sales for custom limits.',
  },
];

// =============================================================================
// Email Inbox (for email search demo)
// =============================================================================

export const emailInbox = [
  {
    id: 1,
    from: 'aws-billing@amazon.com',
    subject: 'Your AWS Invoice for December 2024',
    preview:
      'Your total charges for December 2024 are $847.32. View your detailed invoice in the AWS Billing Console.',
    date: '2024-12-15',
  },
  {
    id: 2,
    from: 'team@linear.app',
    subject: 'Weekly Project Update',
    preview:
      '12 issues completed, 5 in progress. Sprint velocity is up 15% from last week. View full report.',
    date: '2024-12-14',
  },
  {
    id: 3,
    from: 'noreply@github.com',
    subject: 'Security alert: new sign-in from Chrome on Mac',
    preview:
      'We noticed a new sign-in to your account from Chrome on macOS. If this was you, no action is needed.',
    date: '2024-12-14',
  },
  {
    id: 4,
    from: 'sales@datadog.com',
    subject: 'Your Datadog Quote - Enterprise Plan',
    preview:
      'Thank you for your interest in Datadog Enterprise. Your custom quote: $2,400/month for 50 hosts.',
    date: '2024-12-13',
  },
  {
    id: 5,
    from: 'no-reply@vercel.com',
    subject: 'Deployment failed: main branch',
    preview:
      'Build failed for commit abc123. Error: Module not found. View build logs for details.',
    date: '2024-12-13',
  },
  {
    id: 6,
    from: 'hr@company.com',
    subject: 'Holiday Schedule Reminder',
    preview:
      'The office will be closed Dec 25-26 and Jan 1. Please submit your PTO requests by Dec 20.',
    date: '2024-12-12',
  },
];

// =============================================================================
// Product Documentation (RAG use case)
// =============================================================================

export const productDocs = [
  'The createClient() function initializes a new API client. Pass your API key as the first argument. Optional second argument is a config object with baseUrl and timeout settings.',
  'Authentication uses Bearer tokens. Include the header "Authorization: Bearer YOUR_API_KEY" in all requests. Tokens expire after 30 days and must be refreshed.',
  'Rate limiting returns HTTP 429 when exceeded. The response includes Retry-After header indicating seconds to wait. Implement exponential backoff for production use.',
  'Webhooks are sent via POST to your configured endpoint. Verify the X-Signature header using HMAC-SHA256 with your webhook secret. Events are retried 3 times on failure.',
  'Error responses follow RFC 7807 Problem Details format. The "type" field contains a URL to documentation. The "detail" field has a human-readable explanation.',
  'Pagination uses cursor-based navigation. Response includes "next_cursor" field. Pass this as the "cursor" query parameter to fetch the next page. Maximum 100 items per page.',
];

// =============================================================================
// Test Queries (designed to highlight reranking benefits)
// =============================================================================

export const testQueries = [
  {
    query: 'How do I get a refund?',
    expectedBestArticle: 'KB003', // Cancel Subscription mentions refunds
    note: 'Query uses "refund" but article says "Refunds are available"',
  },
  {
    query: 'money back',
    expectedBestArticle: 'KB003',
    note: 'Colloquial term - no doc mentions "money back" directly',
  },
  {
    query: 'account protection options',
    expectedBestArticle: 'KB004', // Two-Factor Auth is about security
    note: 'Intent-based query - "protection" implies security features',
  },
  {
    query: 'stop my account',
    expectedBestArticle: 'KB003', // Cancel Subscription
    note: 'Informal phrasing vs formal "cancel subscription"',
  },
  {
    query: 'download all my info',
    expectedBestArticle: 'KB005', // Exporting Your Data
    note: 'User language vs technical "export data"',
  },
  {
    query: 'forgot my login',
    expectedBestArticle: 'KB001', // Password Reset
    note: 'Problem statement vs solution (password reset)',
  },
  {
    query: 'how much can I call the API',
    expectedBestArticle: 'KB006', // API Rate Limits
    note: 'Question about limits phrased as usage question',
  },
];
