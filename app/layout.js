import './globals.css';

export const metadata = {
  title: 'Cadence — Team Tasks, Calendar & Smart Scheduling',
  description: 'Full-stack collaborative task management, availability, and AI scheduling workspace.'
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
