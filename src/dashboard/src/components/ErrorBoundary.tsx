import { Component, type ErrorInfo, type ReactNode } from "react";

type Props = {
  children: ReactNode;
};

type State = {
  error: Error | null;
};

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("ErrorBoundary caught:", error, info.componentStack);
  }

  render() {
    const { error } = this.state;

    if (!error) return this.props.children;

    return (
      <div role="alert" className="space-y-3 p-6">
        <h1 className="text-lg font-bold">Something broke</h1>
        <pre className="whitespace-pre-wrap text-sm">
          {error.message}
          {"\n\n"}
          {error.stack}
        </pre>
      </div>
    );
  }
}
