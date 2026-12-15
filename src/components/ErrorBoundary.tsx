import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected runtime error',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('[Trader Trainer ErrorBoundary]', error, info.componentStack);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleResetAndReturn = () => {
    try {
      indexedDB.deleteDatabase('btc_replay_trainer_db');
    } catch {
      // ignore
    }
    window.location.href = '/';
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const isEn =
      typeof document !== 'undefined' && document.documentElement.lang === 'en';

    return (
      <div
        style={{
          minHeight: '100vh',
          background: '#090a0c',
          color: '#f2f4f7',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px',
          fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: '460px',
            background: '#0e1116',
            border: '1px solid #2d3442',
            borderRadius: '3px',
            padding: '24px',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
          }}
        >
          <div
            style={{
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: '11px',
              letterSpacing: '0.08em',
              color: '#f04452',
            }}
          >
            TERMINAL RECOVERY // RUNTIME GUARD
          </div>
          <h2 style={{ fontSize: '18px', fontWeight: 600, margin: 0 }}>
            {isEn ? 'The terminal hit an unexpected error' : '终端遇到异常已自动拦截'}
          </h2>
          <p
            style={{
              fontSize: '13px',
              lineHeight: 1.55,
              color: '#8a93a2',
              margin: 0,
            }}
          >
            {isEn
              ? 'Your local training archives are preserved. Reload to resume immediately, or reset cached chart data if the issue persists.'
              : '你的本地训练记录已保留。可直接刷新恢复页面；如仍反复出现，可清理本地 K 线缓存后返回首页。'}
          </p>
          {this.state.errorMessage && (
            <pre
              style={{
                margin: 0,
                padding: '8px 10px',
                background: '#090a0c',
                border: '1px solid #1e232d',
                borderRadius: '2px',
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: '11px',
                color: '#8a93a2',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
              }}
            >
              {this.state.errorMessage}
            </pre>
          )}
          <div style={{ display: 'flex', gap: '10px', marginTop: '4px' }}>
            <button
              type="button"
              onClick={this.handleReload}
              style={{
                flex: 1,
                padding: '9px 14px',
                background: '#f2f4f7',
                color: '#090a0c',
                border: '1px solid #f2f4f7',
                borderRadius: '2px',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {isEn ? 'Reload Terminal' : '立即刷新恢复'}
            </button>
            <button
              type="button"
              onClick={this.handleResetAndReturn}
              style={{
                padding: '9px 14px',
                background: 'transparent',
                color: '#8a93a2',
                border: '1px solid #2d3442',
                borderRadius: '2px',
                fontSize: '12px',
                cursor: 'pointer',
              }}
            >
              {isEn ? 'Reset Cache' : '清缓存回首页'}
            </button>
          </div>
        </div>
      </div>
    );
  }
}
