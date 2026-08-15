function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function echoReply(text: string): string {
  const body = text.trim().length > 0 ? text : "(empty message)";
  return `You said: ${body}`;
}

export async function* echoStream(text: string): AsyncGenerator<string> {
  const reply = echoReply(text);
  const chunks = reply.match(/\S+\s*/g) ?? [reply];
  for (const chunk of chunks) {
    yield chunk;
    await delay(30);
  }
}
