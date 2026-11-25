import { generateVAPIDKeys } from "../src/lib/web-push";
const keys = generateVAPIDKeys();
console.log(
  "Store the following in your private environment, never commit them.\nVAPID_PUBLIC_KEY=" +
    keys.publicKey +
    "\nVAPID_PRIVATE_KEY=" +
    keys.privateKey,
);
