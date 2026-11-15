<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
</head>
<body style="margin:0;padding:0;background:#f4f7f6;font-family:Arial,Helvetica,sans-serif;">
    <div style="max-width:480px;margin:0 auto;padding:32px 16px;">
        <div style="background:#0d5c50;border-radius:16px;padding:32px;text-align:center;">
            <div style="color:#ffffff;font-size:22px;font-weight:700;letter-spacing:0.5px;">HealthSync</div>
            <div style="color:rgba(255,255,255,0.85);font-size:14px;margin-top:8px;">
                Hi {{ $userName }}, use this code to reset your password.
            </div>
        </div>
        <div style="background:#ffffff;border-radius:16px;margin-top:16px;padding:32px;text-align:center;border:1px solid #e2e8e7;">
            <div style="color:#5f6b6a;font-size:13px;font-weight:600;text-transform:uppercase;letter-spacing:1px;">
                Your password reset code
            </div>
            <div style="color:#0d5c50;font-size:40px;font-weight:700;letter-spacing:8px;margin:16px 0;font-family:'Courier New',monospace;">
                {{ $code }}
            </div>
            <div style="color:#8a9796;font-size:13px;">
                This code expires in 10 minutes. If you did not request a password reset, you can ignore this email — your password stays the same.
            </div>
        </div>
        <div style="color:#9aa5a4;font-size:11px;text-align:center;margin-top:24px;">
            HealthSync · Walk, jog, thrive together
        </div>
    </div>
</body>
</html>
