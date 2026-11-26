export async function api(path, options = {}) {
  const response = await fetch(`/api${path}`, options);
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const detail = data?.detail;
    const message =
      typeof detail === "string"
        ? detail
        : Array.isArray(detail)
          ? detail.map((item) => item.msg).join(" ")
          : "Cannot reach DocuMind. Check that the backend is running on port 8000.";
    throw new Error(message);
  }

  if (data === null)
    throw new Error("The server returned an unexpected response.");
  return data;
}
