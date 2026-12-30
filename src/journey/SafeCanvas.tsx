"use client";
import { Component, type ReactNode } from "react";

/** If a 3D scene cannot start or load, take it away and say so; the still picture stays. */
export default class SafeCanvas extends Component<{ children: ReactNode; fail: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.fail(); }
  render() { return this.state.failed ? null : this.props.children; }
}
