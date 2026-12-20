// Secrets are not in wrangler.jsonc, so `wrangler types` cannot see them.
interface CloudflareEnv {
  /** Random string; hashes client IPs for rate limiting. Set with `wrangler secret put IP_HASH_SALT`. */
  IP_HASH_SALT?: string;
}
