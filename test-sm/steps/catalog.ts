import { collectionNamed, Then, When, type BusinessWorld } from "test-runner/steps";
import { expect } from "vite-plus/test";

type FieldErrors = { errors?: { data?: { errors?: { path?: string; message?: string }[] } }[] };

When(
  "I mark the product {string} as dangerous goods with UN number {string}",
  async (world: BusinessWorld, product: string, unNumber: string) => {
    const doc = await world.record(collectionNamed("products"), product);
    await world.send("PATCH", `/products/${doc.id}`, { dangerousGoods: true, unNumber });
  },
);

Then("the UN number is refused with {string}", (world: BusinessWorld, message: string) => {
  expect(world.reply?.status).toBe(400);
  const fields = (world.reply?.body as FieldErrors | undefined)?.errors?.[0]?.data?.errors ?? [];
  expect(fields.find((f) => f.path === "unNumber")?.message).toBe(message);
});
