
const dns = require("node:dns").promises;
const ipaddr = require("ipaddr.js");

async function validateWebsiteUrl(value) {
  let url;

  // Validate input
  if (typeof value !== "string" || !value.trim()) {
    throw new Error("Please enter a website URL.");
  }

  try {
    url = new URL(value.trim());
  } catch {
    throw new Error("Please enter a valid website URL.");
  }

  // Allow HTTP and HTTPS only
  if (!["http:", "https:"].includes(url.protocol)) {
    throw new Error("Only HTTP and HTTPS URLs are supported.");
  }

  // Block embedded login credentials
  if (url.username || url.password) {
    throw new Error("URLs with login credentials are not allowed.");
  }

  // Allow standard web ports only
  if (url.port && !(
    (url.protocol === "http:" && url.port === "80") ||
    (url.protocol === "https:" && url.port === "443")
  )) {
    throw new Error("Only standard web ports are allowed.");
  }

  // Normalise hostname
  const hostname = url.hostname
    .replace(/^\[|\]$/g, "")
    .replace(/\.$/, "")
    .toLowerCase();

  // Block local and internal hostnames
  if (
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal") ||
    hostname.endsWith(".home.arpa")
  ) {
    throw new Error(
      "Local and internal websites cannot be scanned."
    );
  }

  let addresses;

  // Resolve domain or validate direct IP
  try {
    addresses = ipaddr.isValid(hostname)
      ? [{ address: hostname }]
      : await dns.lookup(hostname, { all: true });
  } catch {
    throw new Error("Unable to find the website address.");
  }

  if (!addresses.length) {
    throw new Error("Unable to find the website address.");
  }

  // Validate all resolved IP addresses
  for (const item of addresses) {
    const address = ipaddr.process(item.address);

    if (address.range() !== "unicast") {
      throw new Error(
        "Private, local and restricted IP addresses cannot be scanned."
      );
    }
  }

  // Remove unnecessary URL fragment
  url.hash = "";

  return url;
}

module.exports = { validateWebsiteUrl };
