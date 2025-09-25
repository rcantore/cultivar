"use client";

import React from 'react';
import { Button } from '../../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { cn } from '@/lib/utils';
import {
  AlertTriangle,
  RefreshCw,
  Bug,
  Mail,
  Home,
  ChevronDown,
  ChevronUp,
  Copy,
  Check
} from 'lucide-react';

interface ErrorInfo {
  componentStack: string;
  errorBoundary?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
  errorInfo?: ErrorInfo;
  showDetails: boolean;
  copied: boolean;
}

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallback?: React.ComponentType<{
    error: Error;
    resetError: () => void;
    showDetails?: boolean;
  }>;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
  showReload?: boolean;
  showHome?: boolean;
  showReport?: boolean;
  level?: 'page' | 'section' | 'component';
  className?: string;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  private timeoutId: NodeJS.Timeout | null = null;

  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: undefined,
      errorInfo: undefined,
      showDetails: false,
      copied: false
    };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return {
      hasError: true,
      error
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    const info: ErrorInfo = {
      componentStack: errorInfo.componentStack,
      errorBoundary: errorInfo.errorBoundary
    };

    this.setState({
      errorInfo: info
    });

    if (this.props.onError) {
      this.props.onError(error, info);
    }

    // Log to console in development
    if (process.env.NODE_ENV === 'development') {
      console.error('ErrorBoundary caught an error:', error, errorInfo);
    }
  }

  componentWillUnmount() {
    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
    }
  }

  resetError = () => {
    this.setState({
      hasError: false,
      error: undefined,
      errorInfo: undefined,
      showDetails: false,
      copied: false
    });
  };

  toggleDetails = () => {
    this.setState(prev => ({ showDetails: !prev.showDetails }));
  };

  copyErrorDetails = async () => {
    const { error, errorInfo } = this.state;
    if (!error) return;

    const details = `
Error: ${error.name}
Message: ${error.message}
Stack: ${error.stack}
Component Stack: ${errorInfo?.componentStack || 'Not available'}
Timestamp: ${new Date().toISOString()}
URL: ${window.location.href}
User Agent: ${navigator.userAgent}
    `.trim();

    try {
      await navigator.clipboard.writeText(details);
      this.setState({ copied: true });

      // Reset copied state after 2 seconds
      this.timeoutId = setTimeout(() => {
        this.setState({ copied: false });
      }, 2000);
    } catch (err) {
      console.error('Failed to copy error details:', err);
    }
  };

  reportError = () => {
    const { error, errorInfo } = this.state;
    if (!error) return;

    const subject = `Error Report: ${error.name}`;
    const body = `
Error Details:
- Error: ${error.name}
- Message: ${error.message}
- URL: ${window.location.href}
- Timestamp: ${new Date().toISOString()}

Stack Trace:
${error.stack}

Component Stack:
${errorInfo?.componentStack || 'Not available'}

Please describe what you were doing when this error occurred:
[Please fill in]
    `;

    const mailtoLink = `mailto:soporte@cultivar.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.open(mailtoLink);
  };

  goHome = () => {
    window.location.href = '/';
  };

  reloadPage = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      const { error, errorInfo, showDetails, copied } = this.state;
      const { fallback: Fallback, level = 'component', className } = this.props;

      if (Fallback) {
        return (
          <Fallback
            error={error!}
            resetError={this.resetError}
            showDetails={showDetails}
          />
        );
      }

      return (
        <div className={cn(
          'flex items-center justify-center',
          level === 'page' && 'min-h-screen bg-gray-50 p-4',
          level === 'section' && 'min-h-[400px] p-4',
          level === 'component' && 'p-4',
          className
        )}>
          <Card className="w-full max-w-2xl">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                  <AlertTriangle className="w-6 h-6 text-red-600" />
                </div>
                <div>
                  <CardTitle className="text-red-900">
                    {level === 'page' ? 'Oops! Algo salió mal' : 'Error en el componente'}
                  </CardTitle>
                  <p className="text-sm text-red-600 mt-1">
                    {error?.message || 'Ocurrió un error inesperado'}
                  </p>
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              {/* Error Description */}
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <p className="text-sm text-red-800">
                  {level === 'page'
                    ? 'La página encontró un error y no pudo cargar correctamente. Esto puede ser temporal.'
                    : 'Este componente encontró un problema y no pudo renderizarse correctamente.'
                  }
                </p>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap gap-3">
                <Button onClick={this.resetError} className="bg-cultivar-500 hover:bg-cultivar-600">
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Intentar Nuevamente
                </Button>

                {this.props.showReload !== false && (
                  <Button variant="outline" onClick={this.reloadPage}>
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Recargar Página
                  </Button>
                )}

                {this.props.showHome && level === 'page' && (
                  <Button variant="outline" onClick={this.goHome}>
                    <Home className="w-4 h-4 mr-2" />
                    Ir al Inicio
                  </Button>
                )}

                {this.props.showReport && (
                  <Button variant="outline" onClick={this.reportError}>
                    <Mail className="w-4 h-4 mr-2" />
                    Reportar Error
                  </Button>
                )}
              </div>

              {/* Error Details Toggle */}
              {(process.env.NODE_ENV === 'development' || level === 'page') && error && (
                <div className="border-t pt-4">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={this.toggleDetails}
                    className="text-gray-600 hover:text-gray-800"
                  >
                    <Bug className="w-4 h-4 mr-2" />
                    {showDetails ? 'Ocultar' : 'Ver'} Detalles Técnicos
                    {showDetails ? (
                      <ChevronUp className="w-4 h-4 ml-2" />
                    ) : (
                      <ChevronDown className="w-4 h-4 ml-2" />
                    )}
                  </Button>

                  {showDetails && (
                    <div className="mt-4 space-y-4">
                      {/* Error Info */}
                      <div className="bg-gray-100 rounded-lg p-4">
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="font-medium text-gray-900">Información del Error</h4>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={this.copyErrorDetails}
                            className="text-xs"
                          >
                            {copied ? (
                              <>
                                <Check className="w-3 h-3 mr-1" />
                                Copiado
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3 mr-1" />
                                Copiar
                              </>
                            )}
                          </Button>
                        </div>

                        <div className="space-y-2 text-sm">
                          <div>
                            <strong>Error:</strong> {error.name}
                          </div>
                          <div>
                            <strong>Mensaje:</strong> {error.message}
                          </div>
                          <div>
                            <strong>Timestamp:</strong> {new Date().toLocaleString('es-ES')}
                          </div>
                        </div>
                      </div>

                      {/* Stack Trace */}
                      <div className="bg-gray-100 rounded-lg p-4">
                        <h4 className="font-medium text-gray-900 mb-2">Stack Trace</h4>
                        <pre className="text-xs text-gray-700 overflow-auto max-h-40 whitespace-pre-wrap">
                          {error.stack}
                        </pre>
                      </div>

                      {/* Component Stack */}
                      {errorInfo?.componentStack && (
                        <div className="bg-gray-100 rounded-lg p-4">
                          <h4 className="font-medium text-gray-900 mb-2">Component Stack</h4>
                          <pre className="text-xs text-gray-700 overflow-auto max-h-40 whitespace-pre-wrap">
                            {errorInfo.componentStack}
                          </pre>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Development Helper */}
              {process.env.NODE_ENV === 'development' && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                  <p className="text-xs text-yellow-800">
                    <strong>Modo Desarrollo:</strong> Este error solo es visible en desarrollo.
                    En producción se mostraría un mensaje más amigable.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}

// Hook for functional components
export const useErrorHandler = () => {
  return (error: Error, errorInfo?: ErrorInfo) => {
    // Log the error
    console.error('Error caught by useErrorHandler:', error, errorInfo);

    // You could also send this to an error reporting service
    // errorReportingService.captureException(error, { extra: errorInfo });
  };
};

// HOC for class components
export const withErrorBoundary = <P extends object>(
  Component: React.ComponentType<P>,
  errorBoundaryProps?: Omit<ErrorBoundaryProps, 'children'>
) => {
  const WrappedComponent = (props: P) => (
    <ErrorBoundary {...errorBoundaryProps}>
      <Component {...props} />
    </ErrorBoundary>
  );

  WrappedComponent.displayName = `withErrorBoundary(${Component.displayName || Component.name})`;

  return WrappedComponent;
};

export default ErrorBoundary;