/**
 * NØIRSON System - Notification & Email Transactional Service
 * Integrates with Resend API using custom, highly styled templates.
 */

import { ClientRepository, UserRepository, OrderRepository } from '../repositories';
import { Notification } from '../types';
import { NotificationService } from './domainServices';
import { NotificationType } from '../enums';

const BRAND_COLOR = '#2563eb';
const DARK_BG = '#0b0b0d';
const CARD_BG = '#16161a';
const TEXT_COLOR = '#e4e4e7';
const MUTED_TEXT = '#a1a1aa';
const WHITE = '#ffffff';

const ADMIN_EMAIL = import.meta.env.VITE_ADMIN_EMAIL || 'makeriadeal06@gmail.com';

/**
 * Generates the master email HTML layout wrapping template contents.
 */
function getEmailLayout(title: string, contentHtml: string): string {
  return `<!DOCTYPE html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${title}</title>
  </head>
  <body style="margin: 0; padding: 0; background-color: ${DARK_BG}; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
    <div style="max-width: 600px; margin: 0 auto; padding: 40px 20px;">
      <div style="background-color: ${CARD_BG}; border: 1px solid rgba(255, 255, 255, 0.05); border-radius: 16px; padding: 40px; box-shadow: 0 10px 30px rgba(0,0,0,0.4);">
        <!-- Header -->
        <div style="text-align: center; margin-bottom: 30px;">
          <div style="font-size: 24px; font-weight: 800; letter-spacing: 0.1em; color: ${WHITE}; text-transform: uppercase;">
            NØIRSON<span style="color: ${BRAND_COLOR};"> SYSTEM</span>
          </div>
        </div>

        <!-- Content -->
        ${contentHtml}

        <!-- Footer -->
        <div style="margin-top: 30px; font-size: 11px; color: ${MUTED_TEXT}; line-height: 1.5; border-top: 1px solid rgba(255, 255, 255, 0.05); padding-top: 20px; text-align: center;">
          Este é um e-mail automático enviado pelo sistema NØIRSON.<br />
          Por favor, não responda a este e-mail direto. Para suporte, acesse nossa
          <a href="https://noirson.com" style="color: ${BRAND_COLOR}; text-decoration: none; font-weight: 500;">
            plataforma online
          </a>.
        </div>
      </div>
    </div>
  </body>
</html>`;
}

/**
 * 1. Welcome Email Template Builder
 */
function getWelcomeEmailHtml(userName: string): string {
  const content = `
    <h1 style="color: ${WHITE}; font-size: 22px; font-weight: 700; line-height: 1.3; margin: 0 0 20px 0; text-align: center; text-transform: uppercase; letter-spacing: -0.01em;">
      BEM-VINDO AO NØIRSON!
    </h1>
    <p style="color: ${TEXT_COLOR}; font-size: 15px; line-height: 1.6; margin: 0 0 16px 0; font-weight: 300;">
      Olá, <strong>${userName}</strong>.
    </p>
    <p style="color: ${TEXT_COLOR}; font-size: 15px; line-height: 1.6; margin: 0 0 24px 0; font-weight: 300;">
      Sua conta foi criada com sucesso! Seja muito bem-vindo ao <strong>NØIRSON</strong>.
    </p>
    <p style="color: ${TEXT_COLOR}; font-size: 15px; line-height: 1.6; margin: 0 0 24px 0; font-weight: 300;">
      A partir de agora, você pode solicitar e acompanhar o andamento de suas ordens de serviço, aprovar orçamentos, trocar mensagens em tempo real com nossos técnicos e gerenciar seus arquivos de forma 100% digital e organizada.
    </p>
    
    <div style="text-align: center; margin: 30px 0;">
      <a href="https://noirson.com/portal" target="_blank" rel="noreferrer" style="display: inline-block; background-color: ${WHITE}; color: #000000; text-decoration: none; padding: 14px 28px; border-radius: 8px; font-size: 13px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em;">
        Acessar Plataforma
      </a>
    </div>
  `;
  return getEmailLayout("Bem-vindo ao NØIRSON", content);
}

/**
 * 2. Order Status Update Template Builder
 */
function getOrderStatusUpdateHtml(orderId: string, projectName: string, statusLabel: string, details?: string, clientName?: string): string {
  const content = `
    <h1 style="color: ${WHITE}; font-size: 22px; font-weight: 700; line-height: 1.3; margin: 0 0 20px 0; text-align: center; text-transform: uppercase; letter-spacing: -0.01em;">
      Atualização da Ordem de Serviço
    </h1>
    <p style="color: ${TEXT_COLOR}; font-size: 15px; line-height: 1.6; margin: 0 0 16px 0; font-weight: 300;">
      Olá, <strong>${clientName || 'Cliente'}</strong>.
    </p>
    <p style="color: ${TEXT_COLOR}; font-size: 15px; line-height: 1.6; margin: 0 0 24px 0; font-weight: 300;">
      Gostaríamos de informar que o status da sua Ordem de Serviço <strong>#${orderId}</strong> (${projectName}) foi atualizado.
    </p>
    
    <div style="background-color: rgba(255,255,255,0.02); border: 1px solid rgba(255,255,255,0.05); border-radius: 8px; padding: 20px; margin-bottom: 24px; text-align: left;">
      <p style="margin: 0 0 10px 0; font-size: 16px; color: ${WHITE};">
        Novo Status: <strong style="color: ${BRAND_COLOR}; text-transform: uppercase;">${statusLabel}</strong>
      </p>
      ${details ? `
        <p style="margin: 10px 0 0 0; font-size: 14px; color: ${TEXT_COLOR};">
          <strong>Detalhes:</strong> ${details}
        </p>
      ` : ''}
      <p style="margin: 10px 0 0 0; font-size: 12px; color: ${MUTED_TEXT};">
        Última atualização: ${new Date().toLocaleString('pt-BR')}
      </p>
    </div>

    <p style="color: ${TEXT_COLOR}; font-size: 15px; line-height: 1.6; margin: 0 0 24px 0; font-weight: 300;">
      Você pode acompanhar todos os detalhes e o histórico completo do seu atendimento diretamente em nosso Portal do Cliente.
    </p>

    <div style="text-align: center; margin: 30px 0;">
      <a href="https://noirson.com/portal" target="_blank" rel="noreferrer" style="display: inline-block; background-color: ${WHITE}; color: #000000; text-decoration: none; padding: 14px 28px; border-radius: 8px; font-size: 13px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em;">
        Acessar Área do Cliente
      </a>
    </div>
  `;
  return getEmailLayout(`Atualização da Ordem de Serviço #${orderId}`, content);
}

/**
 * 3. Chat Notification Template Builder
 */
function getChatNotificationHtml(recipientName: string, senderName: string, isSenderAdmin: boolean): string {
  const ctaUrl = isSenderAdmin ? "https://noirson.com/portal" : "https://noirson.com/dashboard";
  const buttonText = isSenderAdmin ? 'Abrir Conversa' : 'Responder Mensagem';

  const content = `
    <h1 style="color: ${WHITE}; font-size: 22px; font-weight: 700; line-height: 1.3; margin: 0 0 20px 0; text-align: center; text-transform: uppercase; letter-spacing: -0.01em;">
      ${isSenderAdmin ? 'Nova Mensagem da Equipe Técnica' : 'Nova Mensagem do Cliente'}
    </h1>
    <p style="color: ${TEXT_COLOR}; font-size: 15px; line-height: 1.6; margin: 0 0 16px 0; font-weight: 300;">
      Olá, <strong>${recipientName}</strong>.
    </p>
    <p style="color: ${TEXT_COLOR}; font-size: 15px; line-height: 1.6; margin: 0 0 24px 0; font-weight: 300;">
      ${isSenderAdmin 
        ? `Você recebeu uma nova mensagem da nossa equipe técnica no chat do NØIRSON.` 
        : `O cliente <strong>${senderName}</strong> enviou uma nova mensagem no chat do NØIRSON.`
      }
    </p>

    <div style="text-align: center; margin: 30px 0;">
      <a href="${ctaUrl}" target="_blank" rel="noreferrer" style="display: inline-block; background-color: ${WHITE}; color: #000000; text-decoration: none; padding: 14px 28px; border-radius: 8px; font-size: 13px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em;">
        ${buttonText}
      </a>
    </div>
  `;
  return getEmailLayout("Nova Mensagem Recebida", content);
}

/**
 * 4. Admin Alert (New Order) Template Builder
 */
function getAdminNewOrderHtml(orderId: string, clientName: string, date: string): string {
  const content = `
    <h1 style="color: ${WHITE}; font-size: 22px; font-weight: 700; line-height: 1.3; margin: 0 0 20px 0; text-align: center; text-transform: uppercase; letter-spacing: -0.01em;">
      Novo Pedido de Serviço Recebido
    </h1>
    <p style="color: ${TEXT_COLOR}; font-size: 15px; line-height: 1.6; margin: 0 0 16px 0; font-weight: 300;">
      Olá, Administrador.
    </p>
    <p style="color: ${TEXT_COLOR}; font-size: 15px; line-height: 1.6; margin: 0 0 24px 0; font-weight: 300;">
      Uma nova Ordem de Serviço foi cadastrada na plataforma e requer atenção.
    </p>

    <div style="background-color: rgba(255,255,255,0.02); border: 1px solid rgba(255,255,255,0.05); border-radius: 8px; padding: 20px; margin-bottom: 24px; text-align: left;">
      <p style="margin: 0 0 10px 0; font-size: 14px; color: ${TEXT_COLOR};">
        <strong>Cliente:</strong> ${clientName}
      </p>
      <p style="margin: 0 0 10px 0; font-size: 14px; color: ${TEXT_COLOR};">
        <strong>Número da OS:</strong> <span style="font-family: monospace; color: ${BRAND_COLOR}; font-weight: bold;">#${orderId}</span>
      </p>
      <p style="margin: 0; font-size: 14px; color: ${TEXT_COLOR};">
        <strong>Data de Criação:</strong> ${date}
      </p>
    </div>

    <div style="text-align: center; margin: 30px 0;">
      <a href="https://noirson.com/dashboard" target="_blank" rel="noreferrer" style="display: inline-block; background-color: ${WHITE}; color: #000000; text-decoration: none; padding: 14px 28px; border-radius: 8px; font-size: 13px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em;">
        Abrir Dashboard
      </a>
    </div>
  `;
  return getEmailLayout("Novo Pedido de Serviço Recebido", content);
}

/**
 * ------------------------------------------------------------------------------
 * HELPERS FOR CLIENT DATA EXTRACTION
 * ------------------------------------------------------------------------------
 */

async function getEmailForClient(clientId?: string): Promise<{ email: string; name: string } | null> {
  if (!clientId) return null;
  try {
    const client = await ClientRepository.getById(clientId);
    if (client && client.email) {
      return { email: client.email, name: client.name || client.companyName || 'Cliente' };
    }
    const user = await UserRepository.getById(clientId);
    if (user && user.email) {
      return { email: user.email, name: user.name || 'Cliente' };
    }
  } catch (error) {
    // Fail-safe silent catch
  }
  return null;
}

const STATUS_LABELS: Record<string, string> = {
  'analise': 'Em análise',
  'execucao': 'Em manutenção',
  'concluido': 'Finalizado',
  'impedido': 'Impedido',
  'aguardando_pagamento': 'Aguardando orçamento / pagamento',
  'recebido': 'Recebido',
  'recebida': 'Recebido',
  'em_analise': 'Em análise',
  'aguardando_orcamento': 'Aguardando orçamento',
  'orcamento_aprovado': 'Orçamento aprovado',
  'aguardando_peca': 'Aguardando peça',
  'em_manutencao': 'Em manutenção',
  'testes': 'Testes',
  'finalizado': 'Finalizado',
  'disponivel_retirada': 'Disponível para retirada',
  'entregue': 'Entregue'
};

/**
 * ------------------------------------------------------------------------------
 * NOTIFICATION SERVICE ADAPTER & EMAIL SYSTEMS
 * ------------------------------------------------------------------------------
 */

export const notificationService = {
  /**
   * IN-APP NOTIFICATIONS
   */
  async getUserNotifications(userId: string): Promise<Notification[]> {
    const domainNotifs = await NotificationService.getUserNotifications(userId);
    return domainNotifs.map(n => ({
      id: n.id,
      userId: n.userId,
      title: n.title,
      message: n.message,
      isRead: n.isRead,
      createdAt: new Date(n.createdAt).toISOString(),
      link: n.link,
      type: n.type
    }));
  },

  async markAsRead(notificationId: string): Promise<boolean> {
    return await NotificationService.markAsRead(notificationId);
  },

  async sendNotification(notification: Omit<Notification, 'id' | 'isRead' | 'createdAt'>): Promise<Notification> {
    const created = await NotificationService.sendNotification({
      userId: notification.userId,
      title: notification.title,
      message: notification.message,
      type: NotificationType.INFO,
      link: notification.link
    });
    return {
      id: created.id,
      userId: created.userId,
      title: created.title,
      message: created.message,
      isRead: created.isRead,
      createdAt: new Date(created.createdAt).toISOString(),
      link: created.link,
      type: created.type
    };
  },

  /**
   * TRANSACTIONAL EMAIL INFRASTRUCTURE (RESEND)
   */
  async sendEmail(options: { to: string; subject: string; html: string }): Promise<void> {
    const response = await fetch('/api/send-email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        to: options.to,
        subject: options.subject,
        html: options.html,
      }),
    });

    if (!response.ok) {
      let errorBody: any;
      try {
        errorBody = await response.json();
      } catch {
        errorBody = { error: `HTTP ${response.status}` };
      }
      console.error(`[Resend Error] Failed to send email to ${options.to}:`, JSON.stringify(errorBody));
      throw new Error(errorBody?.error || `Failed to send email (HTTP ${response.status})`);
    }

    console.log(`[Resend Success] Email sent to ${options.to}`);
  },

  /**
   * 1) Welcome / Registration Email Notification
   */
  async sendWelcomeEmail(userEmail: string, userName: string): Promise<void> {
    const htmlContent = getWelcomeEmailHtml(userName);
    await this.sendEmail({
      to: userEmail,
      subject: 'Bem-vindo ao NØIRSON!',
      html: htmlContent,
    });
  },

  /**
   * 2) OS Order Status Update Email Notification
   */
  async sendOrderStatusUpdateEmail(orderId: string, status: string, message?: string): Promise<void> {
    const order = await OrderRepository.getById(orderId);
    if (!order) return;

    const clientInfo = await getEmailForClient(order.clientId);
    if (!clientInfo || !clientInfo.email) return;

    const { email, name } = clientInfo;
    const friendlyStatus = STATUS_LABELS[status.toLowerCase()] || status;

    const htmlContent = getOrderStatusUpdateHtml(orderId, order.project, friendlyStatus, message, name);

    await this.sendEmail({
      to: email,
      subject: `[Atualização OS] #${orderId} - Novo Status: ${friendlyStatus}`,
      html: htmlContent,
    });
  },

  /**
   * 3) Chat Messages Email Notification
   */
  async sendNewChatMessageEmail(senderId: string, receiverId: string): Promise<void> {
    const senderProfile = await UserRepository.getById(senderId);
    const isSenderAdmin = senderProfile?.role === 'admin' || senderProfile?.email === ADMIN_EMAIL;

    if (isSenderAdmin) {
      const clientProfile = await UserRepository.getById(receiverId);
      if (clientProfile && clientProfile.email) {
        const htmlContent = getChatNotificationHtml(
          clientProfile.name || 'Cliente',
          senderProfile?.name || 'Suporte',
          true
        );

        await this.sendEmail({
          to: clientProfile.email,
          subject: '[NØIRSON] Você tem uma nova mensagem',
          html: htmlContent,
        });
      }
    } else {
      const senderName = senderProfile?.name || 'Cliente';
      const htmlContent = getChatNotificationHtml('Administrador', senderName, false);

      await this.sendEmail({
        to: ADMIN_EMAIL,
        subject: `[Nova Mensagem] de ${senderName}`,
        html: htmlContent,
      });
    }
  },

  /**
   * 4) Administrative OS Alert Notification
   */
  async sendAdminNewOrderEmail(orderId: string, clientName: string, date: string): Promise<void> {
    const htmlContent = getAdminNewOrderHtml(orderId, clientName, date);

    await this.sendEmail({
      to: ADMIN_EMAIL,
      subject: `[Nova OS] Pedido #${orderId} de ${clientName}`,
      html: htmlContent,
    });
  }
};

// Re-export compatibility matching to prevent import disruptions in core domains
export const emailNotificationService = notificationService;
