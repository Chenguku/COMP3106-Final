import "./globals.css";

export const metadata = {
  title: "FlyMaze",
  description: "Generate a maze and replay breadth-first, depth-first, and A* search.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
