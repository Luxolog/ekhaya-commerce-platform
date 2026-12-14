import nodemailer from "nodemailer";
function transport() {
  const port=Number(process.env.SMTP_PORT||465), password=process.env.SMTP_PASSWORD||"";
  if(!password) throw new Error("ELEVATE_EMAIL_NOT_CONFIGURED");
  return nodemailer.createTransport({host:process.env.SMTP_HOST||"mail.ekhayatech.co.za",port,secure:port===465,auth:{user:process.env.SMTP_USER||"hello@ekhayatech.co.za",pass:password}});
}
const from=process.env.ELEVATE_EMAIL_FROM||"Ekhaya Elevate <hello@ekhayatech.co.za>";
const base=(process.env.ELEVATE_APP_URL||"https://ekhayatech.co.za/elevate").replace(/\/$/,"");
export async function sendElevateEmail(to:string,kind:"verify"|"reset",token:string) {
 const verify=kind==="verify";
 const href=`${base}/account/?mode=${verify?"verify":"reset"}&token=${encodeURIComponent(token)}`;
 const title=verify?"Verify your Ekhaya Elevate account":"Reset your Ekhaya Elevate password";
 const copy=verify?"Confirm your email address to activate your independent Ekhaya Elevate account.":"We received a request to reset your Ekhaya Elevate password. Use the secure link below.";
 const label=verify?"Verify email address":"Reset password";
 const html=`<!doctype html><html><body style="margin:0;background:#f3f0ff;padding:32px 12px;font-family:Arial,sans-serif;color:#21133d"><table role="presentation" style="max-width:600px;margin:auto;background:#fff;border-radius:16px;padding:36px;width:100%"><tr><td><p style="font-size:13px;letter-spacing:3px;font-weight:bold;color:#7652c8">EKHAYA TECHNOLOGIES</p><p style="font-size:12px;letter-spacing:2px;color:#7652c8">ELEVATE</p><h1>${title}</h1><p style="line-height:1.7;color:#55496c">${copy}</p><p style="margin:28px 0"><a href="${href}" style="background:#7652c8;color:#fff;padding:14px 22px;border-radius:8px;text-decoration:none;font-weight:bold">${label}</a></p><p style="font-size:12px;color:#776d87">This message is only for Ekhaya Elevate. It does not create or access a Price Checker or Hub account.</p><p style="font-size:12px;color:#776d87">Ekhaya Technologies · Ekhaya Elevate</p></td></tr></table></body></html>`;
 await transport().sendMail({from,to,subject:title,html,text:`${title}\n\n${copy}\n\n${href}\n\nEkhaya Elevate`});
}
