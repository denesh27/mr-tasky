import React from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "./Button";

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || "An unexpected interface error occurred.",
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="min-h-[100svh] flex items-center justify-center p-6">
          <div className="max-w-md w-full glass-surface-strong rounded-3xl p-8 text-center">
            <div className="w-14 h-14 rounded-2xl bg-[#FEF2F2] text-[#DC2626] flex items-center justify-center mx-auto mb-4">
              <AlertTriangle size={26} />
            </div>
            <h1 className="text-xl font-extrabold text-[#0F2942] mb-2">
              Something interrupted this view
            </h1>
            <p className="text-sm text-[#435970] mb-6 leading-relaxed">
              {this.state.message}
            </p>
            <Button
              variant="primary"
              onClick={() => {
                this.setState({ hasError: false, message: "" });
                window.location.href = "/";
              }}
            >
              <RotateCcw size={16} /> Return to MR TASKY
            </Button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
