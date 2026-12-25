/* Public settings only. NEVER add service_role or Supabase secret keys here.
   Set the SAME project URL and publishable key in ADMIN and the official HP.
   Changing GitHub ownership later does not change the Supabase project. */
window.CMS_CONFIG = {
  url: "",
  publishableKey: "",
  // For the public HP, turn this on ONLY after the initial ADMIN save succeeds.
  // The ADMIN connection does not require this flag.
  active: false
};
