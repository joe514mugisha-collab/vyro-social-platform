import "./globals.css";
import { ThemeProvider } from "../components/theme-provider";

export const metadata = {
  title: "VYRO — Connect beyond",
  description: "A modern social platform by BABA DEVELOPERS."
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
