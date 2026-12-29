/** Parses a successful JSON response; 429 and other statuses throw. */
export async function readJson<T>(response: Response): Promise<T> {
  if (response.status === 429) {
    throw new Error("The API is rate-limiting requests — wait a moment and retry");
  }
  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }
  return (await response.json()) as T;
}
