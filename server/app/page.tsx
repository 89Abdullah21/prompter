import { connection } from "next/server";

export default async function HealthPage() {
  // Read the environment per request, not at build time.
  await connection();
  // Show only whether each variable is set, never its value.
  const names = ["GEMINI_API_KEY", "GEMINI_MODEL", "ENHANCER_SECRET"];

  return (
    <main>
      <h1>AI Prompt Enhancer backend</h1>
      <p>The server is running.</p>
      <ul>
        {names.map((name) => (
          <li key={name}>
            <code>{name}</code>: {process.env[name] ? "set" : "missing (add it to server/.env.local)"}
          </li>
        ))}
      </ul>
    </main>
  );
}
