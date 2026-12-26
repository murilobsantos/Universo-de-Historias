import React, { Component, ReactNode } from 'react';
import { reportClientError } from '../clientErrors';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: React.ErrorInfo | null;
}

class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
    reportClientError('render', error, { stack: errorInfo.componentStack || undefined });
    this.setState({ errorInfo });
  }

  render() {
    if (this.state.hasError) {
      return (
        <main style={{ padding: '4rem 7%', color: '#f4efe1', background: '#12140f', minHeight: '100vh' }}>
          <p style={{ letterSpacing: '0.2em', fontSize: '0.75rem', textTransform: 'uppercase', color: '#e8422e' }}>
            Página rasgada
          </p>
          <h1 style={{ fontSize: '2.5rem', margin: '1rem 0' }}>Algo saiu do lugar.</h1>
          <p style={{ maxWidth: '32rem', lineHeight: 1.7, color: '#c9c4b2' }}>
            A página encontrou um erro e parou de abrir. Já registramos o problema
            por aqui — recarregar costuma resolver.
          </p>
          <button
            onClick={() => window.location.reload()}
            style={{ marginTop: '1.5rem', background: '#e8422e', color: '#fff', border: 0, padding: '0.8rem 1.6rem', fontWeight: 700, cursor: 'pointer' }}
          >
            Recarregar a página
          </button>
        </main>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
