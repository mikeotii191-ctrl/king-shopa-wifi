module.exports = async (req, res) => {
  if (req.method === 'GET') return res.status(200).json({ status: 'ok', message: 'Backend connected' });
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const { phone, amount } = req.body || {};
    if (!phone || !amount) return res.status(400).json({ success: false, message: 'Phone and amount required' });

    let cleanPhone = String(phone).replace(/\s+/g, '').replace(/^\+/, '');
    if (cleanPhone.startsWith('0')) cleanPhone = '254' + cleanPhone.slice(1);
    if (cleanPhone.startsWith('254254')) cleanPhone = cleanPhone.slice(3);

    const consumerKey = "aVDgUqH0yBneOgUNJ12MOvPRETcUmgExHRvuzFUfaCWd1aLx";
    const consumerSecret = "l1BxFkKZctrIFIM6kQGJAKs1EkVslXz6NRLlMu3IQcPDWpjpwkSaUtXAWjDFjk3i";
    const passkey = "6bbdb4b08d48faac4aab2487be1aed46aa349c4f4825ee10b2e9bb428dc95210";
    const storeCode = "1108287";
    const tillNumber = "1581283";

    const auth = Buffer.from(consumerKey + ':' + consumerSecret).toString('base64');
    const tokenRes = await fetch('https://api.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials', {
      headers: { Authorization: 'Basic ' + auth }
    });
    const tokenData = await tokenRes.json();
    if (!tokenData.access_token) return res.status(200).json({ success: false, message: 'Failed to get token', data: tokenData });

    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const timestamp = now.getFullYear() + pad(now.getMonth() + 1) + pad(now.getDate()) + pad(now.getHours()) + pad(now.getMinutes()) + pad(now.getSeconds());
    const password = Buffer.from(storeCode + passkey + timestamp).toString('base64');

    const stkRes = await fetch('https://api.safaricom.co.ke/mpesa/stkpush/v1/processrequest', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + tokenData.access_token, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        BusinessShortCode: storeCode,
        Password: password,
        Timestamp: timestamp,
        TransactionType: 'CustomerBuyGoodsOnline',
        Amount: Number(amount),
        PartyA: cleanPhone,
        PartyB: tillNumber,
        PhoneNumber: cleanPhone,
        CallBackURL: 'https://king-shopa-wifi.vercel.app/api/callback',
        AccountReference: 'KING SHOPA WIFI',
        TransactionDesc: 'Wifi Payment'
      })
    });

    const data = await stkRes.json();
    if (data.ResponseCode === "0" || data.ResponseCode === 0) {
      return res.status(200).json({ success: true, message: 'STK sent', checkoutRequestID: data.CheckoutRequestID, data: data });
    } else {
      return res.status(200).json({ success: false, message: data.ResponseDescription || data.errorMessage || 'Payment failed', data: data });
    }
  } catch (e) {
    return res.status(200).json({ success: false, message: 'Server error: ' + e.message });
  }
};
