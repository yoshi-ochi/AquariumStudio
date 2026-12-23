# 認証メールの文面

Supabase → Authentication → Email Templates に貼る（件名は Subject、本文は Body の Source）。
送信元は Resend の SMTP（`noreply@miiol.com`、表示名「アクスタ」。設定は Authentication → SMTP）。

## Confirm sign up（登録の確認）

件名：

```
【アクスタ】メールアドレスの確認 / Confirm your email / 이메일 확인 / 確認電子郵件
```

本文：

```html
<div style="max-width:480px;margin:0 auto;padding:24px 16px;font-family:sans-serif;color:#1f2d3a;line-height:1.8">
  <h2 style="font-size:18px;margin:0 0 12px">アクスタへようこそ</h2>
  <p>下のボタンを押すと、登録が完了します。</p>
  <p style="margin:24px 0">
    <a href="{{ .ConfirmationURL }}" style="display:inline-block;padding:12px 28px;background:#1769aa;color:#ffffff;border-radius:999px;text-decoration:none;font-weight:bold">メールアドレスを確認する</a>
  </p>
  <p style="font-size:13px;color:#5b6b7a">心当たりがない場合は、このメールを無視してください。</p>
  <p style="font-size:13px;color:#5b6b7a;border-top:1px solid #d5dfe8;padding-top:12px">Welcome to AquariumStudio. Open <a href="{{ .ConfirmationURL }}">this link</a> to confirm your email. If you did not sign up, you can ignore this email.</p>
  <p style="font-size:13px;color:#5b6b7a">Aquarium Studio에 오신 것을 환영합니다. <a href="{{ .ConfirmationURL }}">이 링크</a>를 열면 이메일 확인이 완료됩니다. 가입한 적이 없다면 이 메일은 무시해 주세요.</p>
  <p lang="zh-Hant" style="font-size:13px;color:#5b6b7a">歡迎使用 Aquarium Studio。開啟<a href="{{ .ConfirmationURL }}">此連結</a>即可完成電子郵件確認。若您沒有註冊，請忽略此郵件。</p>
  <p lang="zh-Hans" style="font-size:13px;color:#5b6b7a">欢迎使用 Aquarium Studio。打开<a href="{{ .ConfirmationURL }}">此链接</a>即可完成电子邮件确认。如果您没有注册，请忽略此邮件。</p>
  <p lang="es" style="font-size:13px;color:#5b6b7a">Te damos la bienvenida a Aquarium Studio. Abre <a href="{{ .ConfirmationURL }}">este enlace</a> para confirmar tu correo. Si no te registraste, ignora este mensaje.</p>
  <p lang="th" style="font-size:13px;color:#5b6b7a">ยินดีต้อนรับสู่ Aquarium Studio เปิด<a href="{{ .ConfirmationURL }}">ลิงก์นี้</a>เพื่อยืนยันอีเมลของคุณ หากคุณไม่ได้สมัคร โปรดละเว้นอีเมลนี้</p>
</div>
```

## Reset password（パスワードの再設定）

件名：

```
【アクスタ】パスワードの再設定 / Reset your password / 비밀번호 재설정 / 重設密碼
```

本文：

```html
<div style="max-width:480px;margin:0 auto;padding:24px 16px;font-family:sans-serif;color:#1f2d3a;line-height:1.8">
  <h2 style="font-size:18px;margin:0 0 12px">パスワードの再設定</h2>
  <p>下のボタンを押して開いた画面で、新しいパスワードを設定してください。</p>
  <p style="margin:24px 0">
    <a href="{{ .ConfirmationURL }}" style="display:inline-block;padding:12px 28px;background:#1769aa;color:#ffffff;border-radius:999px;text-decoration:none;font-weight:bold">パスワードを再設定する</a>
  </p>
  <p style="font-size:13px;color:#5b6b7a">心当たりがない場合は、このメールを無視してください。パスワードは変わりません。</p>
  <p style="font-size:13px;color:#5b6b7a;border-top:1px solid #d5dfe8;padding-top:12px">Open <a href="{{ .ConfirmationURL }}">this link</a> to reset your AquariumStudio password. If you did not request it, you can ignore this email.</p>
  <p style="font-size:13px;color:#5b6b7a"><a href="{{ .ConfirmationURL }}">이 링크</a>를 열어 Aquarium Studio의 비밀번호를 다시 설정해 주세요. 요청한 적이 없다면 이 메일은 무시해 주세요.</p>
  <p lang="zh-Hant" style="font-size:13px;color:#5b6b7a">請開啟<a href="{{ .ConfirmationURL }}">此連結</a>重設 Aquarium Studio 的密碼。若您沒有提出要求，請忽略此郵件。</p>
  <p lang="zh-Hans" style="font-size:13px;color:#5b6b7a">请打开<a href="{{ .ConfirmationURL }}">此链接</a>重设 Aquarium Studio 的密码。如果您没有提出请求，请忽略此邮件。</p>
  <p lang="es" style="font-size:13px;color:#5b6b7a">Abre <a href="{{ .ConfirmationURL }}">este enlace</a> para restablecer tu contraseña de Aquarium Studio. Si no lo pediste, ignora este mensaje.</p>
  <p lang="th" style="font-size:13px;color:#5b6b7a">เปิด<a href="{{ .ConfirmationURL }}">ลิงก์นี้</a>เพื่อตั้งรหัสผ่าน Aquarium Studio ใหม่ หากคุณไม่ได้ร้องขอ โปรดละเว้นอีเมลนี้</p>
</div>
```

## Change email address（メールアドレスの登録・変更）

ゲストがメールアドレスを登録するときもこのメール。ゲストは今のアドレスが無いので `{{ .Email }}` は使わない。

件名：

```
【アクスタ】新しいメールアドレスの確認 / Confirm your new email / 새 이메일 확인 / 確認新的電子郵件
```

本文：

```html
<div style="max-width:480px;margin:0 auto;padding:24px 16px;font-family:sans-serif;color:#1f2d3a;line-height:1.8">
  <h2 style="font-size:18px;margin:0 0 12px">新しいメールアドレスの確認</h2>
  <p>下のボタンを押すと、{{ .NewEmail }} の登録が完了します。</p>
  <p style="margin:24px 0">
    <a href="{{ .ConfirmationURL }}" style="display:inline-block;padding:12px 28px;background:#1769aa;color:#ffffff;border-radius:999px;text-decoration:none;font-weight:bold">メールアドレスを確認する</a>
  </p>
  <p style="font-size:13px;color:#5b6b7a">心当たりがない場合は、このメールを無視してください。</p>
  <p style="font-size:13px;color:#5b6b7a;border-top:1px solid #d5dfe8;padding-top:12px">Open <a href="{{ .ConfirmationURL }}">this link</a> to confirm {{ .NewEmail }} for your AquariumStudio account. If you did not request it, you can ignore this email.</p>
  <p style="font-size:13px;color:#5b6b7a"><a href="{{ .ConfirmationURL }}">이 링크</a>를 열면 Aquarium Studio 계정의 이메일이 {{ .NewEmail }}(으)로 확인됩니다. 요청한 적이 없다면 이 메일은 무시해 주세요.</p>
  <p lang="zh-Hant" style="font-size:13px;color:#5b6b7a">開啟<a href="{{ .ConfirmationURL }}">此連結</a>，即可將 {{ .NewEmail }} 確認為您的 Aquarium Studio 帳號電子郵件。若您沒有提出要求，請忽略此郵件。</p>
  <p lang="zh-Hans" style="font-size:13px;color:#5b6b7a">打开<a href="{{ .ConfirmationURL }}">此链接</a>，即可将 {{ .NewEmail }} 确认为您的 Aquarium Studio 帐号电子邮件。如果您没有提出请求，请忽略此邮件。</p>
  <p lang="es" style="font-size:13px;color:#5b6b7a">Abre <a href="{{ .ConfirmationURL }}">este enlace</a> para confirmar {{ .NewEmail }} como el correo de tu cuenta de Aquarium Studio. Si no lo pediste, ignora este mensaje.</p>
  <p lang="th" style="font-size:13px;color:#5b6b7a">เปิด<a href="{{ .ConfirmationURL }}">ลิงก์นี้</a>เพื่อยืนยัน {{ .NewEmail }} เป็นอีเมลของบัญชี Aquarium Studio ของคุณ หากคุณไม่ได้ร้องขอ โปรดละเว้นอีเมลนี้</p>
</div>
```
