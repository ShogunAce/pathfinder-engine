import {Component, StrictMode, type ReactNode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './fonts.ts';
import './index.css';

/** One broken part should never leave a blank screen. */
class Catch extends Component<{children: ReactNode}, {bad: boolean}> {
  state = {bad: false};
  static getDerivedStateFromError() { return {bad: true}; }
  render() {
    if (!this.state.bad) return this.props.children;
    return <main style={{maxWidth: '34rem', margin: '20vh auto', padding: '0 1.5rem', lineHeight: 1.6}}><h1 style={{fontSize: '2rem'}}>This page hit a problem</h1><p>Your saved work is safe. Reload the page, or go back to the start.</p><p style={{display: 'flex', gap: '1.5rem', marginTop: '1.5rem'}}><a href="" style={{textDecoration: 'underline'}}>Reload</a><a href="/" style={{textDecoration: 'underline'}}>Start page</a></p></main>;
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Catch><App /></Catch>
  </StrictMode>,
);
