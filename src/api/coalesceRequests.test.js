import { coalesceRequests } from "./coalesceRequests";

test("coalesces identical concurrent GETs, isolates sessions and never caches resolved data", async () => {
  let token = "one";
  const resolveRequests = [];
  const originalGet = jest.fn(() => new Promise((resolve) => resolveRequests.push(resolve)));
  const client = { get: originalGet, getUri: ({ url, params }) => url + JSON.stringify(params) };
  coalesceRequests(client, () => token);
  const first = client.get("/overview", { params: { range: "month" } });
  expect(client.get("/overview", { params: { range: "month" } })).toBe(first);
  token = "two";
  const other = client.get("/overview", { params: { range: "month" } });
  expect(other).not.toBe(first);
  resolveRequests[0]({ data: "first" }); resolveRequests[1]({ data: "second" });
  await Promise.all([first, other]);
  client.get("/overview", { params: { range: "month" } });
  expect(originalGet).toHaveBeenCalledTimes(3);
});
