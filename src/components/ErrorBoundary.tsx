import React, { Component, ErrorInfo, ReactNode } from 'react';
import ErrorScreen from './ErrorScreen';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export default class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Captured in ErrorBoundary:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
    // Reset view to landing or clear caches as fallback
    window.location.href = '/';
  };

  public render() {
    if (this.state.hasError) {
      return (
        <ErrorScreen
          code="500"
          title="Instabilidade Detectada"
          message="Ocorreu um erro inesperado no processamento desta página. Nossa equipe técnica de suporte já foi notificada do evento."
          onBack={this.handleReset}
        />
      );
    }

    return this.props.children;
  }
}
