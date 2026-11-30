export default async function handler(req, res) {
  if (req.method === 'POST') {
    try {
      const body = req.body;
      console.log('M-Pesa Callback:', JSON.stringify(body));
      const stk = body?.Body?.stkCallback;
      if (stk && stk.ResultCode === 0) {
        const meta = {};
        stk.CallbackMetadata?.Item?.forEach(i => { meta[i.Name] = i.Value; });
        console.log('PAYMENT SUCCESS:', meta.MpesaReceiptNumber, meta.PhoneNumber, meta.Amount);
      }
    } catch(e) { console.log(e); }
  }
  return res.status(200).json({ ResultCode: 0, ResultDesc: 'Accepted' });
}
