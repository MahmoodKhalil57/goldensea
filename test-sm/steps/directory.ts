import { expect } from "vite-plus/test";
import { collectionNamed, Then, When, type BusinessWorld } from "test-runner/steps";

const suppliers = collectionNamed("suppliers");

type Refusal = { errors?: { data?: { errors?: { path?: string; message?: string }[] } }[] };

const saveWebsite = async (world: BusinessWorld, name: string, website: string, locale = "en") => {
  const supplier = await world.record(suppliers, name);
  await world.send("PATCH", `/suppliers/${supplier.id}?locale=${locale}`, { website });
};

When("I save the supplier {string} with the website {string}", (world: BusinessWorld, name: string, website: string) =>
  saveWebsite(world, name, website),
);

When(
  "I save the supplier {string} with the website {string} in Arabic",
  (world: BusinessWorld, name: string, website: string) => saveWebsite(world, name, website, "ar"),
);

Then("the website is refused with {string}", (world: BusinessWorld, message: string) => {
  expect(world.reply?.status).toBe(400);
  const fields = (world.reply?.body as Refusal | null)?.errors?.[0]?.data?.errors ?? [];
  expect(fields).toContainEqual({ path: "website", message });
});
