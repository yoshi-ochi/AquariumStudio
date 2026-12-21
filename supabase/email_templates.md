# 認証メールの文面

Supabase → Authentication → Email Templates に貼る（件名は Subject、本文は Body の Source）。
送信元は Resend の SMTP（`noreply@miiol.com`、表示名「アクスタ」。設定は Authentication → SMTP）。

## Confirm sign up（登録の確認）

件名：

```
【アクスタ】メールアドレスの確認 / Confirm your email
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
</div>
```

## Reset password（パスワードの再設定）

件名：

```
【アクスタ】パスワードの再設定 / Reset your password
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
</div>
```

## Change email address（メールアドレスの登録・変更）

ゲストがメールアドレスを登録するときもこのメール。ゲストは今のアドレスが無いので `{{ .Email }}` は使わない。

件名：

```
【アクスタ】新しいメールアドレスの確認 / Confirm your new email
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
</div>
```
