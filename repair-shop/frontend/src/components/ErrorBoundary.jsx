import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div style={{ padding: '48px 24px', maxWidth: 640, margin: '0 auto', fontFamily: 'DM Sans, sans-serif' }}>
          <h1 style={{ fontSize: 26, marginBottom: 12, color: '#141915' }}>Something went wrong</h1>
          <p style={{ color: '#4f5951', marginBottom: 16 }}>
            The page encountered an error while rendering. Try reloading the page.
          </p>
          <pre
            style={{
              padding: 16,
              borderRadius: 10,
              background: '#fdeeee',
              border: '1px solid #f3c8c8',
              color: '#b03030',
              overflowX: 'auto',
              fontSize: 13,
              marginBottom: 20,
            }}
          >
            {String(this.state.error?.message || this.state.error)}
          </pre>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => window.location.reload()}
          >
            Reload page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
