/// <reference path="../.astro/types.d.ts" />

interface ImportMetaEnv {
  readonly AWS_REGION: string;
  readonly AWS_ACCESS_KEY_ID: string;
  readonly AWS_SECRET_ACCESS_KEY: string;
  readonly ADMIN_EMAIL: string;
  readonly TURNSTILE_SECRET_KEY?: string;
  readonly PUBLIC_TURNSTILE_SITE_KEY?: string;
  readonly MAIL_API_URL?: string;
  readonly MAIL_API_PROXY_SECRET?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}