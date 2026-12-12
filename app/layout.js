import './globals.css';
import AppShell from './components/AppShell';

export const metadata = {
  title: 'Cadence — Team Tasks, Calendar & Smart Scheduling',
  description: 'Full-stack collaborative task management, availability, and AI scheduling workspace.'
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AppShell />
        {children}
      </body>
    </html>
  );
}
