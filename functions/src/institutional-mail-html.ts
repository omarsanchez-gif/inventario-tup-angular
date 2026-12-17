export const escape = (value: string) =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
    .replace(/\r\n?|\n/gu, '<br>');

export const table = 'role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"';
export const label = 'margin:0;color:#536579;font-size:13px;line-height:19px;font-weight:bold;';
export const paragraph = 'margin:0;color:#334d66;font-size:16px;line-height:24px;';

// Shared HTML with inline styles and no remote resources. Only the template supplies markup.
export function mailLayout(content: {
  title: string;
  introduction: string;
  badge: string;
  body: string;
  highlight?: boolean;
}) {
  const badgeStyle = content.highlight
    ? 'background-color:#e9f2fc;color:#14598e'
    : 'background-color:#e6f5ed;color:#1f6b45';
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(content.title)}</title>
<style>@media only screen and (max-width:480px){.outer{padding:8px!important}.inner{padding:22px 18px!important}.title{font-size:23px!important;line-height:29px!important}}</style></head>
<body style="margin:0;padding:0;background-color:#f4f7fa;font-family:Arial,Helvetica,sans-serif">
<table ${table} bgcolor="#f4f7fa"><tr><td class="outer" align="center" style="padding:28px 12px">
  <table ${table} bgcolor="#ffffff" style="max-width:580px;table-layout:fixed;border:1px solid #dce5ee;border-radius:16px;text-align:left;font-family:Arial,Helvetica,sans-serif;overflow-wrap:anywhere;word-break:break-word">
    <tr><td bgcolor="#123a63" style="padding:20px 24px;border-radius:15px 15px 0 0;border-bottom:4px solid #f4b942">
      <table ${table}><tr>
        <td width="78" style="vertical-align:middle;color:#ffffff;font: bold 30px Georgia,serif;letter-spacing:-1px">TUP</td>
        <td style="border-left:1px solid #6c89a6;padding-left:17px;color:#ffffff;font-size:15px;line-height:21px;font-weight:bold">Tecnológico Universitario<br>Playacar</td>
      </tr></table>
    </td></tr>
    <tr><td class="inner" style="padding:30px 32px">
      <span style="display:inline-block;padding:5px 11px;font-size:13px;line-height:18px;border-radius:16px;font-weight:bold;${badgeStyle}">${escape(content.badge)}</span>
      <h1 class="title" style="margin:14px 0 10px;font-size:26px;line-height:33px;color:#0c2947">${escape(content.title)}</h1>
      <p style="${paragraph}">${escape(content.introduction)}</p>
      ${content.body}
    </td></tr>
    <tr><td style="padding:20px 24px;border-top:1px solid #e4eaf0;text-align:center;color:#536579;font-size:13px;line-height:20px">
      <strong style="color:#123a63;font-size:14px">Coordinación de Sistemas</strong><br>Sistema Institucional de Inventario TUP
    </td></tr>
  </table>
</td></tr></table>
</body></html>`;
}
