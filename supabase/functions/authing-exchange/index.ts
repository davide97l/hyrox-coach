import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { jwtVerify, createRemoteJWKSet, SignJWT } from "https://esm.sh/jose@5";

const AUTHING_DOMAIN = Deno.env.get("AUTHING_APP_HOST")!;
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const SB_JWT_SECRET = Deno.env.get("JWT_SECRET")!;

const JWKS = createRemoteJWKSet(
  new URL(`${AUTHING_DOMAIN}/oidc/.well-known/jwks.json`)
);

Deno.serve(async (req) => {
  try {
    if (req.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
          "Access-Control-Allow-Methods": "POST, OPTIONS",
        },
      });
    }

    const { authingAccessToken } = await req.json();
    if (!authingAccessToken) {
      return new Response(JSON.stringify({ error: "Missing authingAccessToken" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    console.log("[authing-exchange] Verifying Authing token...");

    // 1️⃣ Verify Authing JWT using JWKS
    const { payload } = await jwtVerify(authingAccessToken, JWKS, {
      issuer: `${AUTHING_DOMAIN}/oidc/`,
    });

    const authingUserId = payload.sub as string;
    const phone = (payload.phone_number || payload.phone) as string | undefined;

    console.log("[authing-exchange] Authing token verified:", {
      sub: authingUserId,
      phone,
    });

    if (!authingUserId) {
      return new Response(JSON.stringify({ error: "Invalid Authing token: missing sub" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }

    // 2️⃣ Supabase admin client
    const sbAdmin = createClient(SUPABASE_URL, SERVICE_ROLE, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    console.log("[authing-exchange] Looking up Authing identity...");

    // 3️⃣ Lookup mapping
    const { data: existing, error: lookupError } = await sbAdmin
      .from("authing_identities")
      .select("user_id")
      .eq("authing_user_id", authingUserId)
      .maybeSingle();

    if (lookupError) {
      console.error("[authing-exchange] Lookup error:", lookupError);
      return new Response(JSON.stringify({ error: `Lookup failed: ${lookupError.message}` }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }

    let userId = existing?.user_id;

    // 4️⃣ Create user if needed
    if (!userId) {
      console.log("[authing-exchange] Creating new Authing identity...");

      // Generate a new UUID
      const { data: newUser, error: insertError } = await sbAdmin
        .from("authing_identities")
        .insert({
          authing_user_id: authingUserId,
          phone: phone || null,
        })
        .select("user_id")
        .single();

      if (insertError || !newUser?.user_id) {
        console.error("[authing-exchange] Insert error:", insertError);
        return new Response(
          JSON.stringify({ error: `Failed to create identity: ${insertError?.message}` }),
          {
            status: 500,
            headers: { "Content-Type": "application/json" },
          }
        );
      }

      userId = newUser.user_id;
      console.log("[authing-exchange] Created new user:", userId);
    }

    // 5️⃣ Issue Supabase-compatible JWT
    console.log("[authing-exchange] Issuing Supabase JWT...");

    const jwt = await new SignJWT({
      role: "authenticated",
      phone: phone || null,
      provider: "authing",
      authing_user_id: authingUserId,
    })
      .setProtectedHeader({ alg: "HS256" })
      .setSubject(userId)
      .setIssuedAt()
      .setExpirationTime("1h")
      .sign(new TextEncoder().encode(SB_JWT_SECRET));

    console.log("[authing-exchange] Success! Returning Supabase JWT");

    return new Response(
      JSON.stringify({
        access_token: jwt,
        user_id: userId,
        phone,
      }),
      {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": "*",
        },
      }
    );
  } catch (err) {
    console.error("[authing-exchange] Error:", err);
    return new Response(
      JSON.stringify({
        error: `Auth exchange failed: ${String(err)}`,
      }),
      {
        status: 401,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
});
