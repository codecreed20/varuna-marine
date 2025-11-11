import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const TARGET_INTENSITY_2025 = 89.3368;
const ENERGY_CONVERSION_FACTOR = 41000;

function calculateCB(route: any, targetIntensity: number): any {
  const energyInScope = route.fuel_consumption * ENERGY_CONVERSION_FACTOR;
  const cbGco2eq = (targetIntensity - route.ghg_intensity) * energyInScope;

  return {
    ship_id: route.route_id,
    year: route.year,
    cb_gco2eq: cbGco2eq,
    target_intensity: targetIntensity,
    actual_intensity: route.ghg_intensity,
    energy_in_scope: energyInScope,
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const url = new URL(req.url);
    const pathParts = url.pathname.split("/").filter(Boolean);

    if (req.method === "GET" && pathParts.includes("cb")) {
      const shipId = url.searchParams.get("shipId");
      const year = parseInt(url.searchParams.get("year") || "2025");

      if (!shipId) {
        return new Response(
          JSON.stringify({ error: "shipId is required" }),
          {
            status: 400,
            headers: {
              ...corsHeaders,
              "Content-Type": "application/json",
            },
          }
        );
      }

      let { data: cb, error: cbError } = await supabase
        .from("ship_compliance")
        .select("*")
        .eq("ship_id", shipId)
        .eq("year", year)
        .maybeSingle();

      if (!cb) {
        const { data: route, error: routeError } = await supabase
          .from("routes")
          .select("*")
          .eq("route_id", shipId)
          .eq("year", year)
          .maybeSingle();

        if (routeError) throw routeError;
        if (!route) {
          return new Response(
            JSON.stringify({ error: "Route not found" }),
            {
              status: 404,
              headers: {
                ...corsHeaders,
                "Content-Type": "application/json",
              },
            }
          );
        }

        const cbData = calculateCB(route, TARGET_INTENSITY_2025);
        const { data: newCb, error: insertError } = await supabase
          .from("ship_compliance")
          .insert(cbData)
          .select()
          .single();

        if (insertError) throw insertError;
        cb = newCb;
      }

      return new Response(
        JSON.stringify({ cb }),
        {
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    if (req.method === "GET" && pathParts.includes("adjusted-cb")) {
      const shipId = url.searchParams.get("shipId");
      const year = parseInt(url.searchParams.get("year") || "2025");

      if (!shipId) {
        return new Response(
          JSON.stringify({ error: "shipId is required" }),
          {
            status: 400,
            headers: {
              ...corsHeaders,
              "Content-Type": "application/json",
            },
          }
        );
      }

      const { data: cb, error: cbError } = await supabase
        .from("ship_compliance")
        .select("*")
        .eq("ship_id", shipId)
        .eq("year", year)
        .maybeSingle();

      if (cbError) throw cbError;
      if (!cb) {
        return new Response(
          JSON.stringify({ error: "Compliance balance not found" }),
          {
            status: 404,
            headers: {
              ...corsHeaders,
              "Content-Type": "application/json",
            },
          }
        );
      }

      const { data: bankEntries, error: bankError } = await supabase
        .from("bank_entries")
        .select("*")
        .eq("ship_id", shipId);

      if (bankError) throw bankError;

      const totalApplied = bankEntries.reduce(
        (sum, entry) => sum + entry.applied_amount,
        0
      );

      const adjustedCB = cb.cb_gco2eq + totalApplied;

      return new Response(
        JSON.stringify({
          ship_id: shipId,
          year,
          original_cb: cb.cb_gco2eq,
          adjusted_cb: adjustedCB,
          banked_applied: totalApplied,
        }),
        {
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    return new Response(
      JSON.stringify({ error: "Not found" }),
      {
        status: 404,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  }
});