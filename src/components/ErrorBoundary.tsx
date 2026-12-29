import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Unexpected rendering error.',
    };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Error is surfaced in the fallback UI.
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        className="w-screen h-screen flex flex-col items-center justify-center gap-3 px-6 text-center"
        style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
      >
        <div className="text-[14px] font-semibold">Something went wrong rendering the view</div>
        <div className="text-[12px] font-mono max-w-lg break-words" style={{ color: 'var(--text-muted)' }}>
          {this.state.message}
        </div>
        <button
          type="button"
          onClick={this.handleReload}
          className="mt-1 h-8 px-3.5 rounded-md text-[12px] font-medium cursor-pointer border"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-strong)',
            color: 'var(--text-primary)',
          }}
        >
          Reload
        </button>
      </div>
    );
  }
}
