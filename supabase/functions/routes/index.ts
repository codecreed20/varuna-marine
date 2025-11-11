import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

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

    if (req.method === "GET" && pathParts.length === 2) {
      const { data: routes, error } = await supabase
        .from("routes")
        .select("*")
        .order("year", { ascending: false });

      if (error) throw error;

      return new Response(
        JSON.stringify({ routes }),
        {
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    if (req.method === "POST" && pathParts.includes("baseline")) {
      const routeId = pathParts[2];

      await supabase
        .from("routes")
        .update({ is_baseline: false })
        .neq("route_id", routeId);

      const { error } = await supabase
        .from("routes")
        .update({ is_baseline: true })
        .eq("route_id", routeId);

      if (error) throw error;

      return new Response(
        JSON.stringify({ success: true }),
        {
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    if (req.method === "GET" && pathParts.includes("comparison")) {
      const target = parseFloat(url.searchParams.get("target") || "89.3368");

      const { data: baseline, error: baselineError } = await supabase
        .from("routes")
        .select("*")
        .eq("is_baseline", true)
        .maybeSingle();

      if (baselineError) throw baselineError;
      if (!baseline) {
        return new Response(
          JSON.stringify({ error: "No baseline route set" }),
          {
            status: 404,
            headers: {
              ...corsHeaders,
              "Content-Type": "application/json",
            },
          }
        );
      }

      const { data: routes, error: routesError } = await supabase
        .from("routes")
        .select("*")
        .eq("is_baseline", false);

      if (routesError) throw routesError;

      const comparisons = routes.map((route) => {
        const percentDiff = ((route.ghg_intensity / baseline.ghg_intensity) - 1) * 100;
        const compliant = route.ghg_intensity <= target;

        return {
          baseline,
          comparison: route,
          percent_diff: percentDiff,
          compliant,
        };
      });

      return new Response(
        JSON.stringify({ comparisons }),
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