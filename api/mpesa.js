export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ success: false, message: 'Method not allowed' });

  try {
    const { phone, amount } = req.body;
    let cleanPhone = phone.replace(/\s/g, '').replace(/^0/, '254');
    if (cleanPhone.startsWith('+')) cleanPhone = cleanPhone.slice(1);

    const consumerKey = process.env.DARAJA_CONSUMER_KEY;
    const consumerSecret = process.env.DARAJA_CONSUMER_SECRET;
    const passkey = process.env.DARAJA_PASSKEY;
    const shortcode = process.env.DARAJA_SHORTCODE || '174379';

    const auth = Buffer.from(`${consumerKey}:${consumerSecret}`).toString('base64');
    const tokenRes = await fetch('https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials', {
      headers: { Authorization: `Basic ${auth}` }
    });
    const tokenData = await tokenRes.json();
    const token = tokenData.access_token;
    if (!token) return res.status(500).json({ success: false, message: 'Failed to get Daraja token' });

    const now = new Date();
    const timestamp = now.getFullYear() +
      String(now.getMonth() + 1).padStart(2, '0') +
      String(now.getDate()).padStart(2, '0') +
      String(now.getHours()).padStart(2, '0') +
      String(now.getMinutes()).padStart(2, '0') +
      String(now.getSeconds()).padStart(2, '0');

    const password = Buffer.from(`${shortcode}${passkey}${timestamp}`).toString('base64');

    const stkRes = await fetch('https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        BusinessShortCode: shortcode,
        Password: password,
        Timestamp: timestamp,
        TransactionType: 'CustomerPayBillOnline',
        Amount: amount,
        PartyA: cleanPhone,
        PartyB: shortcode,
        PhoneNumber: cleanPhone,
        CallBackURL: 'https://king-shopa-wifi.vercel.app/api/callback',
        AccountReference: 'KING SHOPA WiFi',
        TransactionDesc: 'KING SHOPA WiFi Package'
      })
    });
    const stkData = await stkRes.json();
    if (stkData.ResponseCode === '0') {
      return res.status(200).json({ success: true, message: 'STK Push sent', data: stkData });
    } else {
      return res.status(400).json({ success: false, message: stkData.errorMessage || stkData.ResponseDescription || 'STK Push failed', data: stkData });
    }
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}
