// First, make sure you have Axios installed:
// npm install axios
// or include it via a script tag: <script src="https://cdn.jsdelivr.net/npm/axios/dist/axios.min.js"></script>

import axios from 'axios';

// --- Function to Send a WhatsApp Template Message ---

export async function sendWhatsAppMessage(orderName) {
  // IMPORTANT: You must replace this with your actual Partner App Token
  const partnerAppToken = 'sk_c4526ea98ecb4ebfaa11b8b729b918f5';

  const url = 'https://partner.gupshup.io/partner/app/1c8a41bf-b05e-4d2d-bba5-2e0387f0a969/v3/message';

  const data = {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to: '916386661601',
    type: 'template',
    template: {
      name: 'marketingtest1',
      language: {
        code: 'en_US',
      },
      components: [],
    },
  };

  const headers = {
    'accept': 'application/json',
    'Authorization': partnerAppToken,
    'Content-Type': 'application/json',
  };

  try {
    console.log('Sending message...');
    const response = await axios.post(url, data, { headers: headers });
    console.log('Message sent successfully!');
    console.log('Response:', response.data);
    return response.data;
  } catch (error) {
    console.error('Failed to send message.');
    // It's helpful to log the full error response from the server if it exists
    if (error.response) {
      console.error('Error Status:', error.response.status);
      console.error('Error Data:', error.response.data);
    } else {
      console.error('Error Message:', error.message);
    }
  }
}