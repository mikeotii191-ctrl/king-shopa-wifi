module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  try {
    const { checkoutRequestID } = req.body || {};
    if (!checkoutRequestID) return res.status(400).json({ paid: false });

    const consumerKey = "aVDgUqH0yBneOgUNJ12MOvPRETcUmgExHRvuzFUfaCWd1aLx";
    const consumerSecret = "l1BxFkKZctrIFIM6kQGJAKs1EkVslXz6NRLlMu3IQcPDWpjpwkSaUtXAWjDFjk3i";
    const passkey = "6bbdb4b08d48faac4aab2487be1aed46aa349c4f4825ee10b2e9bb428dc95210";
    const shortcode = "1581283";

    const auth = Buffer.from(consumerKey + ':' + consumerSecret).toString('base64');
    const tokenRes = await fetch('https://api.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials', {
      headers: { Authorization: 'Basic ' + auth }
    });
    const tokenData = await tokenRes.json();
    if (!tokenData.access_token) return res.status(200).json({ paid: false });

    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const timestamp = now.getFullYear() + pad(now.getMonth() + 1) + pad(now.getDate()) + pad(now.getHours()) + pad(now.getMinutes()) + pad(now.getSeconds());
    const password = Buffer.from(shortcode + passkey + timestamp).toString('base64');

    const qRes = await fetch('https://api.safaricom.co.ke/mpesa/stkpushquery/v1/query', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + tokenData.access_token, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        BusinessShortCode: shortcode,
        Password: password,
        Timestamp: timestamp,
        CheckoutRequestID: checkoutRequestID
      })
    });
    const qData = await qRes.json();
    // ResultCode 0 = PAID, 1032 = Cancelled, 1037 = Timeout, 1 = Wrong PIN etc.
    if (qData.ResultCode === "0" || qData.ResultCode === 0) {
      return res.status(200).json({ paid: true, data: qData });
    } else {
      return res.status(200).json({ paid: false, resultCode: qData.ResultCode, message: qData.ResultDesc, data: qData });
    }
  } catch (e) {
    return res.status(200).json({ paid: false, message: e.message });
  }
};
