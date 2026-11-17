
const dns = require("node:dns").promises;
const ipaddr = require("ipaddr.js");

async function validateWebsiteUrl(value) {
  let url;

  try {
    url = new URL(value);
  } catch {
    throw new Error("Please enter a valid website URL.");
  }

  if (!["http:", "https:"].includes(url.protocol)) {
    throw new Error("Only HTTP and HTTPS URLs are supported.");
  }

  if (url.username || url.password) {
    throw new Error("URLs with login credentials are not allowed.");
  }

  const hostname = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();

  if (
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal")
  ) {
    throw new Error("Local and internal websites cannot be scanned.");
  }

  let addresses;

  try {
    addresses = await dns.lookup(hostname, { all: true });
  } catch {
    throw new Error("Unable to find the website address.");
  }

  if (!addresses.length) {
    throw new Error("Unable to find the website address.");
  }

  for (const item of addresses) {
    if (ipaddr.parse(item.address).range() !== "unicast") {
      throw new Error("This website address is not allowed.");
    }
  }

  return url;
}

module.exports = { validateWebsiteUrl };
