from django.conf import settings
from django.core.mail import EmailMultiAlternatives


def send_signup_otp_email(*, to_email: str, full_name: str, otp_code: str, expires_minutes: int = 10) -> None:
    """Send a branded HTML + plain-text OTP verification email."""
    first_name = (full_name.strip().split() or ["Learner"])[0]
    subject = f"{otp_code} is your Vilaiyosai verification code"

    text_body = (
        f"Hi {first_name},\n\n"
        f"Your Vilaiyosai signup verification code is: {otp_code}\n\n"
        f"This code expires in {expires_minutes} minutes.\n"
        "If you did not request this, you can safely ignore this email.\n\n"
        "— Vilaiyosai"
    )

    digit_cells = "".join(
        f'<td style="padding:0 4px;">'
        f'<div style="width:42px;height:50px;line-height:50px;text-align:center;'
        f'background:#FFFFFF;border:2px solid #2EC4CC;border-radius:10px;'
        f'font-family:Courier New,monospace;font-size:24px;font-weight:700;'
        f'color:#001C3C;box-shadow:0 2px 8px rgba(0,86,179,0.12);">{digit}</div>'
        f"</td>"
        for digit in otp_code
    )

    html_body = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Verify your Vilaiyosai account</title>
</head>
<body style="margin:0;padding:0;background-color:#F2F7FA;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background:#FFFFFF;border-radius:18px;overflow:hidden;border:1px solid #DCE8EF;box-shadow:0 12px 32px rgba(0,28,60,0.08);">
          <!-- Top Gradient Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#001C3C 0%,#0056B3 65%,#2EC4CC 100%);padding:28px 32px;text-align:center;">
              <div style="display:inline-block;padding:6px 14px;border-radius:999px;background:rgba(46,196,204,0.22);border:1px solid rgba(46,196,204,0.5);color:#D6F5F6;font-size:11px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;margin-bottom:10px;">
                Email Verification
              </div>
              <h1 style="margin:0;color:#FFFFFF;font-size:26px;font-weight:700;letter-spacing:-0.3px;">
                Vilaiyosai
              </h1>
              <p style="margin:6px 0 0;color:#D6F5F6;font-size:13px;">
                Online Courses &amp; Self-Paced Learning
              </p>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:32px;">
              <p style="margin:0 0 12px;color:#001C3C;font-size:17px;font-weight:600;">
                Hi {first_name},
              </p>
              <p style="margin:0 0 24px;color:#4A5B6E;font-size:14px;line-height:1.6;">
                Welcome to <strong style="color:#0056B3;">Vilaiyosai</strong>! Use the 6-digit verification code below to complete your student account signup.
              </p>

              <!-- Colorful OTP Box -->
              <div style="background:linear-gradient(180deg,#F8FBFD 0%,#D6F5F6 100%);border:1.5px solid #2EC4CC;border-radius:14px;padding:22px 16px;text-align:center;margin-bottom:24px;">
                <p style="margin:0 0 12px;color:#0056B3;font-size:11px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;">
                  Your One-Time Password
                </p>
                <table role="presentation" cellspacing="0" cellpadding="0" align="center">
                  <tr>
                    {digit_cells}
                  </tr>
                </table>
                <p style="margin:14px 0 0;color:#001C3C;font-size:12px;font-weight:600;">
                  Valid for <span style="color:#0056B3;">{expires_minutes} minutes</span>
                </p>
              </div>

              <p style="margin:0;color:#6B7C8F;font-size:12px;line-height:1.5;">
                For your security, never share this code with anyone. If you didn&apos;t request this signup, you can safely ignore this email.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background:#F8FBFD;border-top:1px solid #E5EDF3;padding:18px 32px;text-align:center;">
              <p style="margin:0;color:#8295A5;font-size:12px;">
                &copy; Vilaiyosai Learning Platform
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>"""

    msg = EmailMultiAlternatives(
        subject=subject,
        body=text_body,
        from_email=settings.DEFAULT_FROM_EMAIL,
        to=[to_email],
    )
    msg.attach_alternative(html_body, "text/html")
    msg.send(fail_silently=False)


def send_login_otp_email(*, to_email: str, full_name: str, otp_code: str, expires_minutes: int = 10) -> None:
    """Send a login verification OTP email."""
    first_name = (full_name.strip().split() or ["Learner"])[0]
    subject = f"{otp_code} is your Vilaiyosai login code"
    text_body = (
        f"Hi {first_name},\n\n"
        f"Your Vilaiyosai login code is: {otp_code}\n\n"
        f"This code expires in {expires_minutes} minutes.\n"
        "If you did not attempt to log in, you can safely ignore this email.\n\n"
        "— Vilaiyosai"
    )
    html_body = (
        f"<p>Hi {first_name},</p>"
        f"<p>Your Vilaiyosai login code is: "
        f"<strong style='font-size:20px;letter-spacing:3px;'>{otp_code}</strong></p>"
        f"<p>This code expires in {expires_minutes} minutes.</p>"
        "<p>If you did not attempt to log in, you can safely ignore this email.</p>"
        "<p>— Vilaiyosai</p>"
    )
    msg = EmailMultiAlternatives(
        subject=subject,
        body=text_body,
        from_email=settings.DEFAULT_FROM_EMAIL,
        to=[to_email],
    )
    msg.attach_alternative(html_body, "text/html")
    msg.send(fail_silently=False)


def send_password_reset_otp_email(*, to_email: str, full_name: str, otp_code: str, expires_minutes: int = 10) -> None:
    """Send a password reset OTP email."""
    first_name = (full_name.strip().split() or ["Learner"])[0]
    subject = f"{otp_code} is your Vilaiyosai password reset code"
    text_body = (
        f"Hi {first_name},\n\n"
        f"Your Vilaiyosai password reset code is: {otp_code}\n\n"
        f"This code expires in {expires_minutes} minutes.\n"
        "If you did not request a password change, you can safely ignore this email.\n\n"
        "— Vilaiyosai"
    )
    html_body = (
        f"<p>Hi {first_name},</p>"
        f"<p>Your Vilaiyosai password reset code is: <strong style='font-size:20px;letter-spacing:3px;'>{otp_code}</strong></p>"
        f"<p>This code expires in {expires_minutes} minutes.</p>"
        "<p>If you did not request a password change, you can safely ignore this email.</p>"
        "<p>— Vilaiyosai</p>"
    )
    msg = EmailMultiAlternatives(
        subject=subject,
        body=text_body,
        from_email=settings.DEFAULT_FROM_EMAIL,
        to=[to_email],
    )
    msg.attach_alternative(html_body, "text/html")
    msg.send(fail_silently=False)


def send_doubt_reply_email(
    *,
    to_email: str,
    student_name: str,
    lesson_title: str,
    reply_text: str,
    link_url: str = "",
) -> None:
    """Notify a student by email when Vilaiyosai replies to their lesson doubt."""
    first_name = (student_name.strip().split() or ["Learner"])[0]
    subject = f"Vilaiyosai has replied to your doubt — {lesson_title}"

    link_line = f"\nReference link: {link_url}\n" if link_url else ""
    text_body = (
        f"Hi {first_name},\n\n"
        f"Vilaiyosai has replied to your doubt on \"{lesson_title}\":\n\n"
        f"{reply_text or '(Audio message attached)'}\n"
        f"{link_line}\n"
        "Log in to your course player to view the full conversation.\n\n"
        "— Vilaiyosai"
    )

    link_html = (
        f'<p style="margin:12px 0 0;"><a href="{link_url}" style="color:#0056B3;font-weight:600;">{link_url}</a></p>'
        if link_url
        else ""
    )
    html_body = f"""<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:24px;background:#F2F7FA;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <div style="max-width:520px;margin:0 auto;background:#FFFFFF;border-radius:16px;overflow:hidden;border:1px solid #DCE8EF;">
    <div style="background:linear-gradient(135deg,#001C3C 0%,#0056B3 65%,#2EC4CC 100%);padding:22px 28px;color:#FFFFFF;">
      <p style="margin:0;font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:#D6F5F6;font-weight:700;">Doubt Reply</p>
      <h2 style="margin:6px 0 0;font-size:20px;">Vilaiyosai has replied to your doubt</h2>
    </div>
    <div style="padding:24px 28px;color:#001C3C;">
      <p style="margin:0 0 10px;font-size:15px;font-weight:600;">Hi {first_name},</p>
      <p style="margin:0 0 16px;font-size:14px;color:#4A5B6E;">Lesson: <strong>{lesson_title}</strong></p>
      <div style="background:#F8FBFD;border-left:4px solid #2EC4CC;padding:14px 16px;border-radius:8px;font-size:14px;color:#001C3C;">
        {reply_text or "An instructor audio reply has been posted."}
        {link_html}
      </div>
    </div>
  </div>
</body>
</html>"""

    msg = EmailMultiAlternatives(
        subject=subject,
        body=text_body,
        from_email=settings.DEFAULT_FROM_EMAIL,
        to=[to_email],
    )
    msg.attach_alternative(html_body, "text/html")
    msg.send(fail_silently=True)
