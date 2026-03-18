import { sendOtpByAliyun } from './_shared/aliyunSms.ts';

type HookPayload = {
  user?: { id?: string; phone?: string };
  sms?: { otp?: string };
};

Deno.serve(async (req) => {
  try {
    const rawBody = await req.text();
    console.log('[send-sms-hook] received body:', rawBody);

    const body = JSON.parse(rawBody) as HookPayload;
    const phone = body?.user?.phone;
    const otp = body?.sms?.otp;

    if (!phone || !otp) {
      console.error('[send-sms-hook] missing phone or otp');
      return Response.json({ error: { http_code: 400, message: 'Missing phone or otp' } }, { status: 400 });
    }

    const result = await sendOtpByAliyun({ phone, code: otp });
    console.log('[send-sms-hook] Aliyun result:', JSON.stringify(result));

    if (result.code !== 'OK') {
      return Response.json(
        { error: { http_code: 502, message: `Aliyun error: ${result.code} ${result.message}` } },
        { status: 502 },
      );
    }

    return Response.json({}, { status: 200 });
  } catch (err) {
    console.error('[send-sms-hook] error:', String(err));
    return Response.json(
      { error: { http_code: 500, message: String(err) } },
      { status: 500 },
    );
  }
});
