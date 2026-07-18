export async function sendLocalPaymentEmail(
  orderId: string, 
  clientName: string, 
  amount: number, 
  method: 'debito' | 'credito', 
  installments: number
) {
  try {
    const toEmail = "makeriadeal06@gmail.com"; // Admin email
    const subject = `[NØIRSON] Novo Pagamento Local Registrado - OS #${orderId}`;
    
    const finalVal = method === 'credito' && installments > 3 
      ? amount * (1 + (installments * 0.015)) 
      : amount;

    const htmlContent = `
      <div style="font-family: sans-serif; background-color: #0c0c0c; color: #ffffff; padding: 30px; border-radius: 12px; max-width: 600px; border: 1px solid #222;">
        <h2 style="color: #ffffff; border-bottom: 1px solid #333; padding-bottom: 10px; text-transform: uppercase; font-size: 18px; letter-spacing: 1px;">NØIRSON — NOTIFICAÇÃO DE COBRANÇA</h2>
        <p style="font-size: 14px; color: #ccc;">Um novo pagamento do tipo <strong>Local (Maquininha Física)</strong> foi registrado pelo cliente no portal.</p>
        
        <div style="background-color: #111111; border: 1px solid #333; padding: 15px; border-radius: 8px; margin: 20px 0;">
          <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
            <tr>
              <td style="color: #777; padding: 5px 0;">Ordem de Serviço:</td>
              <td style="color: #fff; text-align: right; font-weight: bold;">#${orderId}</td>
            </tr>
            <tr>
              <td style="color: #777; padding: 5px 0;">Cliente:</td>
              <td style="color: #fff; text-align: right; font-weight: bold;">${clientName}</td>
            </tr>
            <tr>
              <td style="color: #777; padding: 5px 0;">Forma de Pagamento:</td>
              <td style="color: #ffffff; text-align: right; font-weight: bold; text-transform: uppercase;">${method === 'debito' ? 'Débito' : 'Crédito'}</td>
            </tr>
            ${method === 'credito' ? `
            <tr>
              <td style="color: #777; padding: 5px 0;">Parcelas:</td>
              <td style="color: #fff; text-align: right; font-weight: bold;">${installments}x</td>
            </tr>
            ` : ''}
            <tr style="border-top: 1px solid #333;">
              <td style="color: #777; padding: 10px 0 0 0; font-weight: bold;">Valor Final:</td>
              <td style="color: #fff; text-align: right; font-weight: bold; font-size: 16px; padding: 10px 0 0 0;">R$ ${finalVal.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
            </tr>
          </table>
        </div>
        
        <p style="font-size: 12px; color: #666; margin-top: 25px;">
          Esta é uma notificação automática do sistema financeiro NØIRSON. Por favor, acesse o painel administrativo para efetuar a conciliação desta cobrança quando o serviço for concluído em campo.
        </p>
      </div>
    `;

    const response = await fetch('/api/send-email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        to: toEmail,
        subject,
        html: htmlContent,
      }),
    });

    if (!response.ok) {
      throw new Error('Failed to send email via Resend proxy API');
    }

    return await response.json();
  } catch (error) {
    console.error('Error triggering local payment email utility:', error);
  }
}
