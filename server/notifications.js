// ==========================================================================
// BM COLLECTION — Free Instant Email Order Alerts (Nodemailer / Gmail SMTP)
// ==========================================================================

const nodemailer = require("nodemailer");
const { ADMIN_EMAIL, normalizePhone } = require("./config");

function escapeHtml(text) {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatPKR(amount) {
  return `PKR ${Number(amount || 0).toLocaleString("en-PK")}`;
}

function getEmailConfig() {
  const user = (process.env.ALERT_EMAIL_USER || process.env.SMTP_USER || "").trim();
  const pass = (process.env.ALERT_EMAIL_APP_PASSWORD || process.env.SMTP_PASS || "").replace(/\s+/g, "").trim();
  const to = (process.env.ALERT_EMAIL_TO || ADMIN_EMAIL || user).trim();
  const host = (process.env.SMTP_HOST || "smtp.gmail.com").trim();
  const port = Number(process.env.SMTP_PORT || 465);
  const secure = process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : port === 465;
  return { user, pass, to, host, port, secure };
}

function isEmailAlertConfigured() {
  const cfg = getEmailConfig();
  return Boolean(cfg.user && cfg.pass && cfg.to);
}

function toWhatsAppUrl(phone) {
  let digits = normalizePhone(phone);
  if (!digits) return null;
  if (digits.startsWith("0") && digits.length === 11) {
    digits = "92" + digits.slice(1);
  }
  return `https://wa.me/${digits}`;
}

function buildOrderEmailContent(order) {
  const items = Array.isArray(order.items) ? order.items : [];
  const adminUrl = (process.env.STORE_URL || "https://bm-collection-two.vercel.app").replace(/\/+$/, "") + "/admin/orders";
  const customerWa = toWhatsAppUrl(order.phone);

  const itemLinesText = items
    .map((i) => `- ${i.brand} | ${i.title} (${i.size || "Standard"}) x${i.qty} = ${formatPKR(i.price * i.qty)}`)
    .join("\n");

  const text = [
    `New BM Collection Order: ${order.orderId}`,
    `Date: ${order.date}`,
    "",
    `Customer: ${order.customer}`,
    `Phone / WhatsApp: ${order.phone}`,
    `City: ${order.city}`,
    `Address: ${order.address}`,
    `Payment: ${order.payment}`,
    order.paymentTxnId ? `Transaction ID (TID): ${order.paymentTxnId}` : null,
    order.paymentProofImage ? `Payment Screenshot: Uploaded (view in Admin Orders)` : null,
    order.notes ? `Notes: ${order.notes}` : null,
    "",
    "Items:",
    itemLinesText,
    "",
    `Subtotal: ${formatPKR(order.subtotal)}`,
    order.discount ? `Discount (${order.promoCode || "Promo"}): -${formatPKR(order.discount)}` : null,
    `Shipping: ${order.shipping === 0 ? "FREE" : formatPKR(order.shipping)}`,
    `Total Payable: ${formatPKR(order.total)}`,
    "",
    customerWa ? `Reply on WhatsApp: ${customerWa}` : null,
    `Manage Order in Admin: ${adminUrl}`
  ]
    .filter(Boolean)
    .join("\n");

  const itemsRowsHtml = items
    .map(
      (i) => `
      <tr>
        <td style="padding:8px 10px;border-bottom:1px solid #eee;">
          <strong>${escapeHtml(i.brand)}</strong> — ${escapeHtml(i.title)}<br/>
          <span style="color:#666;font-size:12px;">Size: ${escapeHtml(i.size || "Standard")}</span>
        </td>
        <td style="padding:8px 10px;border-bottom:1px solid #eee;text-align:center;">${Number(i.qty || 1)}</td>
        <td style="padding:8px 10px;border-bottom:1px solid #eee;text-align:right;white-space:nowrap;">${escapeHtml(formatPKR(i.price * i.qty))}</td>
      </tr>`
    )
    .join("");

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e7dfd3;border-radius:10px;overflow:hidden;">
      <div style="background:#161311;color:#d4af37;padding:18px 22px;">
        <div style="font-size:12px;letter-spacing:1.4px;text-transform:uppercase;color:#cbb89d;">BM Collection — Instant Order Alert</div>
        <h2 style="margin:6px 0 0;color:#ffffff;font-size:20px;">New Order ${escapeHtml(order.orderId)} • ${escapeHtml(formatPKR(order.total))}</h2>
      </div>
      <div style="padding:20px 22px;color:#222;font-size:14px;line-height:1.55;">
        <p style="margin:0 0 12px;"><strong>Customer:</strong> ${escapeHtml(order.customer)}<br/>
        <strong>Phone / WhatsApp:</strong> ${escapeHtml(order.phone)}<br/>
        <strong>City:</strong> ${escapeHtml(order.city)}<br/>
        <strong>Address:</strong> ${escapeHtml(order.address)}<br/>
        <strong>Payment:</strong> ${escapeHtml(order.payment)}
        ${order.paymentTxnId ? `<br/><strong>Transaction ID (TID):</strong> ${escapeHtml(order.paymentTxnId)}` : ""}
        ${order.paymentProofImage ? `<br/><strong>Payment Screenshot:</strong> Uploaded (open Admin Orders to inspect)` : ""}
        ${order.notes ? `<br/><strong>Notes:</strong> ${escapeHtml(order.notes)}` : ""}</p>

        <table style="width:100%;border-collapse:collapse;margin:14px 0;font-size:13px;">
          <thead>
            <tr style="background:#faf6f0;text-align:left;">
              <th style="padding:8px 10px;border-bottom:1px solid #e2d8c8;">Item</th>
              <th style="padding:8px 10px;border-bottom:1px solid #e2d8c8;text-align:center;">Qty</th>
              <th style="padding:8px 10px;border-bottom:1px solid #e2d8c8;text-align:right;">Amount</th>
            </tr>
          </thead>
          <tbody>${itemsRowsHtml}</tbody>
        </table>

        <div style="background:#faf6f0;padding:12px 14px;border-radius:8px;margin-bottom:16px;">
          <div>Subtotal: <strong>${escapeHtml(formatPKR(order.subtotal))}</strong></div>
          ${order.discount ? `<div>Discount (${escapeHtml(order.promoCode || "Promo")}): <strong>-${escapeHtml(formatPKR(order.discount))}</strong></div>` : ""}
          <div>Delivery: <strong>${order.shipping === 0 ? "FREE" : escapeHtml(formatPKR(order.shipping))}</strong></div>
          <div style="font-size:16px;margin-top:6px;color:#6c1d2b;">Total Payable: <strong>${escapeHtml(formatPKR(order.total))}</strong></div>
        </div>

        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          ${customerWa ? `<a href="${escapeHtml(customerWa)}" style="display:inline-block;background:#1f7a4c;color:#fff;text-decoration:none;padding:10px 16px;border-radius:6px;font-weight:bold;margin-right:8px;">Message Customer on WhatsApp</a>` : ""}
          <a href="${escapeHtml(adminUrl)}" style="display:inline-block;background:#6c1d2b;color:#fff;text-decoration:none;padding:10px 16px;border-radius:6px;font-weight:bold;">Open Admin Orders</a>
        </div>
      </div>
    </div>
  `;

  return {
    subject: `New Order ${order.orderId} — ${formatPKR(order.total)} (${order.city})`,
    text,
    html
  };
}

async function sendOrderAlertEmail(order) {
  if (!isEmailAlertConfigured()) {
    return { sent: false, reason: "not_configured" };
  }

  const cfg = getEmailConfig();
  const transporter = nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    auth: {
      user: cfg.user,
      pass: cfg.pass
    },
    connectionTimeout: 4500,
    greetingTimeout: 4500,
    socketTimeout: 6000
  });

  const mail = buildOrderEmailContent(order);

  const sendPromise = transporter.sendMail({
    from: `"BM Collection Orders" <${cfg.user}>`,
    to: cfg.to,
    subject: mail.subject,
    text: mail.text,
    html: mail.html
  });

  const timeoutPromise = new Promise((_, reject) =>
    setTimeout(() => reject(new Error("Email alert timeout")), 6500)
  );

  await Promise.race([sendPromise, timeoutPromise]);
  return { sent: true };
}

module.exports = {
  isEmailAlertConfigured,
  sendOrderAlertEmail
};
