/**
 * Email Notification Service
 * Servicio para el envío de emails con SendGrid/Resend
 */

import { Notification, NotificationType } from '@prisma/client';
import { renderTemplate } from './templates';

// ============================================================================
// CONFIGURACIÓN DE PROVEEDORES
// ============================================================================

interface EmailProvider {
  send(to: string, subject: string, html: string, text?: string): Promise<void>;
}

/**
 * Proveedor SendGrid
 */
class SendGridProvider implements EmailProvider {
  private apiKey: string;

  constructor() {
    this.apiKey = process.env.SENDGRID_API_KEY || '';
    if (!this.apiKey) {
      console.warn('SendGrid API key not configured');
    }
  }

  async send(to: string, subject: string, html: string, text?: string): Promise<void> {
    if (!this.apiKey) {
      throw new Error('SendGrid API key not configured');
    }

    const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        personalizations: [{
          to: [{ email: to }],
          subject
        }],
        from: {
          email: process.env.FROM_EMAIL || 'noreply@cultivar.edu.ar',
          name: 'Cultivar Dashboard'
        },
        content: [
          {
            type: 'text/html',
            value: html
          },
          ...(text ? [{
            type: 'text/plain',
            value: text
          }] : [])
        ]
      })
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`SendGrid error: ${response.status} - ${error}`);
    }
  }
}

/**
 * Proveedor Resend
 */
class ResendProvider implements EmailProvider {
  private apiKey: string;

  constructor() {
    this.apiKey = process.env.RESEND_API_KEY || '';
    if (!this.apiKey) {
      console.warn('Resend API key not configured');
    }
  }

  async send(to: string, subject: string, html: string, text?: string): Promise<void> {
    if (!this.apiKey) {
      throw new Error('Resend API key not configured');
    }

    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: `Cultivar Dashboard <${process.env.FROM_EMAIL || 'noreply@cultivar.edu.ar'}>`,
        to: [to],
        subject,
        html,
        ...(text && { text })
      })
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Resend error: ${response.status} - ${error}`);
    }
  }
}

// ============================================================================
// SERVICIO DE EMAIL
// ============================================================================

class EmailService {
  private provider: EmailProvider;

  constructor() {
    const providerType = process.env.EMAIL_PROVIDER || 'sendgrid';

    switch (providerType.toLowerCase()) {
      case 'resend':
        this.provider = new ResendProvider();
        break;
      case 'sendgrid':
      default:
        this.provider = new SendGridProvider();
        break;
    }
  }

  /**
   * Envía un email de notificación basado en una notificación
   */
  async sendNotificationEmail(notification: Notification & { user: { email: string; name?: string | null } }): Promise<void> {
    try {
      const emailData = this.prepareEmailData(notification);

      const { html, text } = await renderTemplate(notification.type, {
        ...emailData,
        notification: {
          title: notification.title,
          message: notification.message,
          metadata: notification.metadata
        }
      });

      await this.provider.send(
        notification.user.email,
        emailData.subject,
        html,
        text
      );

      console.log(`Email sent successfully to ${notification.user.email}`);

    } catch (error: any) {
      console.error(`Failed to send email for notification ${notification.id}:`, error);
      throw error;
    }
  }

  /**
   * Envía un email de prueba
   */
  async sendTestEmail(to: string): Promise<void> {
    const { html, text } = await renderTemplate(NotificationType.SYNC_COMPLETED, {
      userName: 'Usuario de Prueba',
      notification: {
        title: 'Email de Prueba',
        message: 'Este es un email de prueba del sistema de notificaciones de Cultivar Dashboard.',
        metadata: {}
      }
    });

    await this.provider.send(
      to,
      '✅ Email de Prueba - Cultivar Dashboard',
      html,
      text
    );
  }

  /**
   * Envía un digest semanal (opcional para futuro)
   */
  async sendWeeklyDigest(userEmail: string, userName: string, digestData: any): Promise<void> {
    // TODO: Implementar template para digest semanal
    const subject = `📊 Resumen Semanal - Cultivar Dashboard`;
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>Hola ${userName},</h2>
        <p>Aquí está tu resumen semanal de actividades...</p>
        <!-- Contenido del digest -->
      </div>
    `;

    await this.provider.send(userEmail, subject, html);
  }

  // ============================================================================
  // MÉTODOS PRIVADOS
  // ============================================================================

  /**
   * Prepara los datos del email según el tipo de notificación
   */
  private prepareEmailData(notification: Notification & { user: { email: string; name?: string | null } }) {
    const userName = notification.user.name || 'Usuario';
    const baseData = {
      userName,
      userEmail: notification.user.email
    };

    switch (notification.type) {
      case NotificationType.ASSIGNMENT_CREATED:
        return {
          ...baseData,
          subject: `📝 Nueva Tarea: ${this.getAssignmentTitle(notification.metadata)}`,
          templateData: {
            assignmentTitle: this.getAssignmentTitle(notification.metadata),
            courseName: this.getCourseName(notification.metadata),
            dueDate: this.getDueDate(notification.metadata)
          }
        };

      case NotificationType.ASSIGNMENT_DUE_SOON:
        return {
          ...baseData,
          subject: `📅 Recordatorio: ${this.getAssignmentTitle(notification.metadata)} vence pronto`,
          templateData: {
            assignmentTitle: this.getAssignmentTitle(notification.metadata),
            courseName: this.getCourseName(notification.metadata),
            dueDate: this.getDueDate(notification.metadata),
            hoursRemaining: this.getHoursRemaining(notification.metadata)
          }
        };

      case NotificationType.ASSIGNMENT_DUE_URGENT:
        return {
          ...baseData,
          subject: `⚠️ URGENTE: ${this.getAssignmentTitle(notification.metadata)} vence en ${this.getHoursRemaining(notification.metadata)} horas`,
          templateData: {
            assignmentTitle: this.getAssignmentTitle(notification.metadata),
            courseName: this.getCourseName(notification.metadata),
            dueDate: this.getDueDate(notification.metadata),
            hoursRemaining: this.getHoursRemaining(notification.metadata)
          }
        };

      case NotificationType.GRADE_PUBLISHED:
        return {
          ...baseData,
          subject: `📊 Nueva Calificación: ${this.getAssignmentTitle(notification.metadata)}`,
          templateData: {
            assignmentTitle: this.getAssignmentTitle(notification.metadata),
            grade: this.getGrade(notification.metadata),
            maxPoints: this.getMaxPoints(notification.metadata)
          }
        };

      case NotificationType.SCHEDULE_CHANGED:
        return {
          ...baseData,
          subject: `📅 Cambio en el Calendario de Clases`,
          templateData: {
            changeDescription: notification.message,
            courseName: this.getCourseName(notification.metadata)
          }
        };

      case NotificationType.STUDENT_AT_RISK:
        return {
          ...baseData,
          subject: `⚠️ Estudiante Requiere Atención`,
          templateData: {
            studentName: this.getStudentName(notification.metadata),
            courseName: this.getCourseName(notification.metadata),
            riskFactors: this.getRiskFactors(notification.metadata)
          }
        };

      default:
        return {
          ...baseData,
          subject: notification.title,
          templateData: {}
        };
    }
  }

  // Helpers para extraer datos del metadata
  private getAssignmentTitle(metadata: any): string {
    return metadata?.assignmentTitle || metadata?.title || 'Sin título';
  }

  private getCourseName(metadata: any): string {
    return metadata?.courseName || 'Curso';
  }

  private getDueDate(metadata: any): string {
    if (!metadata?.dueDate) return 'Sin fecha límite';

    const date = new Date(metadata.dueDate);
    return date.toLocaleString('es-AR', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  private getHoursRemaining(metadata: any): number {
    return metadata?.hoursRemaining || 0;
  }

  private getGrade(metadata: any): string {
    const grade = metadata?.grade;
    const maxPoints = metadata?.maxPoints;

    if (grade && maxPoints) {
      return `${grade}/${maxPoints}`;
    }

    return grade?.toString() || 'Sin calificar';
  }

  private getMaxPoints(metadata: any): number {
    return metadata?.maxPoints || 100;
  }

  private getStudentName(metadata: any): string {
    return metadata?.studentName || 'Estudiante';
  }

  private getRiskFactors(metadata: any): string[] {
    return metadata?.riskFactors || [];
  }
}

export const emailService = new EmailService();