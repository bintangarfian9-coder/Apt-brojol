window.db = supabase.createClient(
  'https://yrgkvnfyaktzryuhxdky.supabase.co',
  'sb_publishable_n5Kzw4HVVrkNtcWzwhvKWQ_jZQD-tyW',
  { auth: { flowType: 'pkce' } }
);
