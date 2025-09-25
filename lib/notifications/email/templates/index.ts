/**
 * Email Templates System
 * Sistema de templates para emails con branding Cultivar
 */

import { NotificationType } from '@prisma/client';

// ============================================================================
// CONFIGURACIÓN DE TEMPLATES
// ============================================================================

export interface TemplateData {
  userName: string;
  userEmail: string;
  notification: {
    title: string;
    message: string;
    metadata: any;
  };
  [key: string]: any;
}

export interface RenderedTemplate {
  html: string;
  text: string;
}

// ============================================================================
// TEMPLATE BASE
// ============================================================================

const baseTemplate = (content: string, title: string = 'Cultivar Dashboard') => `
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${title}</title>
    <style>
        /* Reset styles */
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            line-height: 1.6;
            color: #333333;
            background-color: #f8fafc;
        }

        .container {
            max-width: 600px;
            margin: 0 auto;
            background-color: white;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
        }

        .header {
            background: linear-gradient(135deg, #10b981 0%, #059669 100%);
            padding: 24px;
            text-align: center;
        }

        .logo {
            font-size: 28px;
            font-weight: bold;
            color: white;
            margin-bottom: 8px;
        }

        .tagline {
            color: #d1fae5;
            font-size: 14px;
        }

        .content {
            padding: 32px 24px;
        }

        .notification-card {
            background-color: #f8fafc;
            border-left: 4px solid #10b981;
            padding: 16px;
            margin: 20px 0;
            border-radius: 0 8px 8px 0;
        }

        .notification-title {
            font-size: 18px;
            font-weight: 600;
            color: #1f2937;
            margin-bottom: 8px;
        }

        .notification-message {
            color: #4b5563;
            margin-bottom: 16px;
        }

        .button {
            display: inline-block;
            background: linear-gradient(135deg, #10b981 0%, #059669 100%);
            color: white;
            padding: 12px 24px;
            text-decoration: none;
            border-radius: 6px;
            font-weight: 500;
            margin: 16px 0;
            transition: transform 0.2s;
        }

        .button:hover {
            transform: translateY(-1px);
        }

        .details-table {
            width: 100%;
            border-collapse: collapse;
            margin: 16px 0;
        }

        .details-table th,
        .details-table td {
            text-align: left;
            padding: 8px;
            border-bottom: 1px solid #e5e7eb;
        }

        .details-table th {
            background-color: #f9fafb;
            font-weight: 600;
            color: #374151;
        }

        .alert {
            padding: 16px;
            border-radius: 6px;
            margin: 16px 0;
        }

        .alert-warning {
            background-color: #fef3c7;
            border: 1px solid #f59e0b;
            color: #92400e;
        }

        .alert-success {
            background-color: #d1fae5;
            border: 1px solid #10b981;
            color: #065f46;
        }

        .alert-danger {
            background-color: #fee2e2;
            border: 1px solid #ef4444;
            color: #991b1b;
        }

        .footer {
            background-color: #f9fafb;
            padding: 24px;
            text-align: center;
            border-top: 1px solid #e5e7eb;
        }

        .footer-text {
            color: #6b7280;
            font-size: 14px;
            margin-bottom: 8px;
        }

        .footer-links {
            margin: 16px 0;
        }

        .footer-links a {
            color: #10b981;
            text-decoration: none;
            margin: 0 12px;
            font-size: 14px;
        }

        .unsubscribe {
            font-size: 12px;
            color: #9ca3af;
        }

        /* Responsive */
        @media only screen and (max-width: 600px) {
            .container {
                margin: 0;
                border-radius: 0;
            }

            .header,
            .content,
            .footer {
                padding: 16px;
            }

            .logo {
                font-size: 24px;
            }

            .button {
                display: block;
                text-align: center;
            }
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="logo">🌱 Cultivar</div>
            <div class="tagline">Dashboard de Semillero Digital</div>
        </div>

        <div class="content">
            ${content}
        </div>

        <div class="footer">
            <div class="footer-text">
                Este mensaje fue enviado desde Cultivar Dashboard
            </div>
            <div class="footer-links">
                <a href="${process.env.NEXTAUTH_URL || 'https://cultivar.edu.ar'}">Ir al Dashboard</a>
                <a href="${process.env.NEXTAUTH_URL || 'https://cultivar.edu.ar'}/settings/notifications">Configurar Notificaciones</a>
            </div>
            <div class="unsubscribe">
                Si no deseas recibir estas notificaciones, puedes
                <a href="${process.env.NEXTAUTH_URL || 'https://cultivar.edu.ar'}/settings/notifications" style="color: #6b7280;">cambiar tus preferencias aquí</a>
            </div>
        </div>
    </div>
</body>
</html>
`;

// ============================================================================
// TEMPLATES ESPECÍFICOS
// ============================================================================

const templates = {
  [NotificationType.ASSIGNMENT_CREATED]: (data: TemplateData) => {
    const { assignmentTitle, courseName, dueDate } = data.templateData || {};

    const content = `
      <h2>¡Nueva tarea asignada!</h2>
      <p>Hola ${data.userName},</p>
      <p>Se ha asignado una nueva tarea en tu curso.</p>

      <div class="notification-card">
        <div class="notification-title">${assignmentTitle || data.notification.title}</div>
        <div class="notification-message">${data.notification.message}</div>

        ${courseName || dueDate ? `
        <table class="details-table">
          ${courseName ? `<tr><th>Curso:</th><td>${courseName}</td></tr>` : ''}
          ${dueDate ? `<tr><th>Fecha límite:</th><td>${dueDate}</td></tr>` : ''}
        </table>
        ` : ''}
      </div>

      <a href="${process.env.NEXTAUTH_URL || 'https://cultivar.edu.ar'}/dashboard" class="button">
        Ver Tarea
      </a>

      <p><small>Recuerda revisar los detalles de la tarea y su fecha de entrega.</small></p>
    `;

    return baseTemplate(content, 'Nueva Tarea - Cultivar Dashboard');
  },

  [NotificationType.ASSIGNMENT_DUE_SOON]: (data: TemplateData) => {
    const { assignmentTitle, courseName, dueDate, hoursRemaining } = data.templateData || {};

    const content = `
      <h2>📅 Recordatorio de tarea</h2>
      <p>Hola ${data.userName},</p>
      <p>Te recordamos que tienes una tarea próxima a vencer.</p>

      <div class="alert alert-warning">
        <strong>⏰ Atención:</strong> Esta tarea vence en ${hoursRemaining} horas
      </div>

      <div class="notification-card">
        <div class="notification-title">${assignmentTitle || data.notification.title}</div>

        <table class="details-table">
          ${courseName ? `<tr><th>Curso:</th><td>${courseName}</td></tr>` : ''}
          ${dueDate ? `<tr><th>Fecha límite:</th><td><strong>${dueDate}</strong></td></tr>` : ''}
          ${hoursRemaining ? `<tr><th>Tiempo restante:</th><td><strong>${hoursRemaining} horas</strong></td></tr>` : ''}
        </table>
      </div>

      <a href="${process.env.NEXTAUTH_URL || 'https://cultivar.edu.ar'}/dashboard" class="button">
        Completar Tarea
      </a>

      <p><small>No olvides entregar tu tarea a tiempo.</small></p>
    `;

    return baseTemplate(content, 'Recordatorio de Tarea - Cultivar Dashboard');
  },

  [NotificationType.ASSIGNMENT_DUE_URGENT]: (data: TemplateData) => {
    const { assignmentTitle, courseName, dueDate, hoursRemaining } = data.templateData || {};

    const content = `
      <h2>⚠️ URGENTE: Tarea próxima a vencer</h2>
      <p>Hola ${data.userName},</p>

      <div class="alert alert-danger">
        <strong>🚨 ÚLTIMO AVISO:</strong> Esta tarea vence en ${hoursRemaining} horas
      </div>

      <div class="notification-card" style="border-left-color: #ef4444;">
        <div class="notification-title">${assignmentTitle || data.notification.title}</div>

        <table class="details-table">
          ${courseName ? `<tr><th>Curso:</th><td>${courseName}</td></tr>` : ''}
          ${dueDate ? `<tr><th>Fecha límite:</th><td><strong style="color: #dc2626;">${dueDate}</strong></td></tr>` : ''}
          ${hoursRemaining ? `<tr><th>Tiempo restante:</th><td><strong style="color: #dc2626;">${hoursRemaining} horas</strong></td></tr>` : ''}
        </table>
      </div>

      <a href="${process.env.NEXTAUTH_URL || 'https://cultivar.edu.ar'}/dashboard"
         class="button"
         style="background: linear-gradient(135deg, #dc2626 0%, #b91c1c 100%);">
        ¡Completar AHORA!
      </a>

      <p><strong>Acción requerida:</strong> Completa y entrega tu tarea antes de que venza el plazo.</p>
    `;

    return baseTemplate(content, 'URGENTE: Tarea a Vencer - Cultivar Dashboard');
  },

  [NotificationType.GRADE_PUBLISHED]: (data: TemplateData) => {
    const { assignmentTitle, grade, maxPoints } = data.templateData || {};

    const content = `
      <h2>📊 Nueva calificación disponible</h2>
      <p>Hola ${data.userName},</p>
      <p>Se ha publicado la calificación de una de tus tareas.</p>

      <div class="alert alert-success">
        <strong>✅ Calificación:</strong> ${grade} ${maxPoints ? `de ${maxPoints}` : ''}
      </div>

      <div class="notification-card">
        <div class="notification-title">${assignmentTitle || 'Tarea calificada'}</div>

        <table class="details-table">
          <tr><th>Tarea:</th><td>${assignmentTitle || data.notification.title}</td></tr>
          <tr><th>Calificación:</th><td><strong>${grade}</strong></td></tr>
          ${maxPoints ? `<tr><th>Puntos máximos:</th><td>${maxPoints}</td></tr>` : ''}
        </table>
      </div>

      <a href="${process.env.NEXTAUTH_URL || 'https://cultivar.edu.ar'}/dashboard" class="button">
        Ver Detalles
      </a>

      <p><small>¡Felicitaciones por tu trabajo!</small></p>
    `;

    return baseTemplate(content, 'Nueva Calificación - Cultivar Dashboard');
  },

  [NotificationType.SCHEDULE_CHANGED]: (data: TemplateData) => {
    const { changeDescription, courseName } = data.templateData || {};

    const content = `
      <h2>📅 Cambio en el calendario de clases</h2>
      <p>Hola ${data.userName},</p>
      <p>Se ha realizado un cambio en el calendario de clases.</p>

      <div class="notification-card">
        <div class="notification-title">Modificación de horario</div>
        <div class="notification-message">${changeDescription || data.notification.message}</div>

        ${courseName ? `
        <table class="details-table">
          <tr><th>Curso afectado:</th><td>${courseName}</td></tr>
        </table>
        ` : ''}
      </div>

      <a href="${process.env.NEXTAUTH_URL || 'https://cultivar.edu.ar'}/calendar" class="button">
        Ver Calendario
      </a>

      <p><small>Te recomendamos revisar el calendario actualizado.</small></p>
    `;

    return baseTemplate(content, 'Cambio de Horario - Cultivar Dashboard');
  },

  [NotificationType.STUDENT_AT_RISK]: (data: TemplateData) => {
    const { studentName, courseName, riskFactors } = data.templateData || {};

    const content = `
      <h2>⚠️ Estudiante requiere atención</h2>
      <p>Hola ${data.userName},</p>
      <p>Uno de tus estudiantes necesita atención adicional.</p>

      <div class="alert alert-warning">
        <strong>📢 Alerta:</strong> Se han detectado factores de riesgo académico
      </div>

      <div class="notification-card">
        <div class="notification-title">Estudiante: ${studentName}</div>
        <div class="notification-message">${data.notification.message}</div>

        <table class="details-table">
          ${courseName ? `<tr><th>Curso:</th><td>${courseName}</td></tr>` : ''}
          <tr><th>Estudiante:</th><td><strong>${studentName}</strong></td></tr>
          ${riskFactors && riskFactors.length ? `
          <tr><th>Factores de riesgo:</th><td>${riskFactors.join(', ')}</td></tr>
          ` : ''}
        </table>
      </div>

      <a href="${process.env.NEXTAUTH_URL || 'https://cultivar.edu.ar'}/students" class="button">
        Ver Estudiante
      </a>

      <p><small>Se recomienda contactar al estudiante para brindar apoyo adicional.</small></p>
    `;

    return baseTemplate(content, 'Estudiante en Riesgo - Cultivar Dashboard');
  },

  // Template genérico para otros tipos
  [NotificationType.SYNC_COMPLETED]: (data: TemplateData) => {
    const content = `
      <h2>${data.notification.title}</h2>
      <p>Hola ${data.userName},</p>

      <div class="notification-card">
        <div class="notification-message">${data.notification.message}</div>
      </div>

      <a href="${process.env.NEXTAUTH_URL || 'https://cultivar.edu.ar'}/dashboard" class="button">
        Ir al Dashboard
      </a>
    `;

    return baseTemplate(content, data.notification.title);
  },

  [NotificationType.SYNC_FAILED]: (data: TemplateData) => {
    const content = `
      <h2>${data.notification.title}</h2>
      <p>Hola ${data.userName},</p>

      <div class="alert alert-danger">
        <strong>Error:</strong> ${data.notification.message}
      </div>

      <a href="${process.env.NEXTAUTH_URL || 'https://cultivar.edu.ar'}/dashboard" class="button">
        Ir al Dashboard
      </a>
    `;

    return baseTemplate(content, data.notification.title);
  },
};

// ============================================================================
// FUNCIÓN PRINCIPAL DE RENDERIZADO
// ============================================================================

export async function renderTemplate(type: NotificationType, data: TemplateData): Promise<RenderedTemplate> {
  const templateFunction = templates[type] || templates[NotificationType.SYNC_COMPLETED];
  const html = templateFunction(data);

  // Generar versión texto plano
  const text = generateTextVersion(data);

  return { html, text };
}

// ============================================================================
// GENERADOR DE VERSIÓN TEXTO
// ============================================================================

function generateTextVersion(data: TemplateData): string {
  return `
CULTIVAR DASHBOARD

Hola ${data.userName},

${data.notification.title}

${data.notification.message}

---

Para ver más detalles, visita: ${process.env.NEXTAUTH_URL || 'https://cultivar.edu.ar'}/dashboard

Si no deseas recibir estas notificaciones, puedes cambiar tus preferencias en:
${process.env.NEXTAUTH_URL || 'https://cultivar.edu.ar'}/settings/notifications

---
Este mensaje fue enviado desde Cultivar Dashboard
`.trim();
}