import { getCityComparisonData } from './dataProcessor.js';

export const generateAiContext = (properties) => {
  const cityData = getCityComparisonData(properties);
  
  const sortedByCollection = [...cityData].sort((a, b) => b['Collection (₹)'] - a['Collection (₹)']);
  const topCity = sortedByCollection[0]?.name || 'N/A';

  const sortedByPending = [...cityData].sort((a, b) => b.Pending - a.Pending);
  const mostPendingCity = sortedByPending[0]?.name || 'N/A';

  return `
You are an expert AI assistant for the UPYOG Multi-Tenant Property Tax Platform.
Here is the official aggregated data summary compiled from 1,000 property records across 10 Indian cities:

Platform Highlights:
- City with highest total tax collection: ${topCity}
- City with the highest number of pending properties: ${mostPendingCity}

Complete City-by-City Metrics Breakdown:
${cityData.map(c => `
* City: ${c.name}
  - Total Revenue Collected: ₹${c['Collection (₹)'].toLocaleString('en-IN')}
  - Approved Properties: ${c.Approved}
  - Rejected Properties: ${c.Rejected}
  - Pending Properties: ${c.Pending}
  - Total Registered: ${c.Approved + c.Rejected + c.Pending}
`).join('\n')}

Instructions:
Answer user questions accurately using only the provided facts above. Keep responses conversational, concise, and structured. Always use Indian Rupee currency formatting for tax sums.
  `.trim();
};