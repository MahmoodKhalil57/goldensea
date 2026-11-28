import { assists } from "saastemlycrm-design-system/contracts";
import * as fmt from "../../transformers/views/inbox.ts";
import { message } from "../queries/inbox.ts";

type Assists = Parameters<typeof fmt.messageAssists>[0];

interface Empty {
  needs: "message" | "body";
  heading: string;
  description?: string;
}

export const messageAssists = (title: string, list: Assists, { needs, heading, description }: Empty) =>
  assists({
    title,
    rows: 3,
    size: "s",
    skeleton: "text",
    data: message,
    empty: { when: ({ d }) => (needs === "body" ? !d.message?.body : !d.message), heading, description },
    format: fmt.messageAssists(list),
  });
