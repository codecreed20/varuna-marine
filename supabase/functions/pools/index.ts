import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

function greedyAllocation(members: Array<{ shipId: string; cbBefore: number }>) {
  const sorted = [...members].sort((a, b) => b.cbBefore - a.cbBefore);
  const allocations = sorted.map(m => ({ ...m, cbAfter: m.cbBefore }));

  const surplusShips = allocations.filter(a => a.cbAfter > 0);
  const deficitShips = allocations.filter(a => a.cbAfter < 0);

  for (const surplus of surplusShips) {
    for (const deficit of deficitShips) {
      if (surplus.cbAfter <= 0) break;
      if (deficit.cbAfter >= 0) continue;

      const transfer = Math.min(surplus.cbAfter, Math.abs(deficit.cbAfter));
      surplus.cbAfter -= transfer;
      deficit.cbAfter += transfer;
    }
  }

  return allocations;
}

function validatePool(members: Array<{ shipId: string; cbBefore: number; cbAfter: number }>) {
  const errors: string[] = [];

  const totalBefore = members.reduce((sum, m) => sum + m.cbBefore, 0);
  if (totalBefore < 0) {
    errors.push("Total CB of pool members must be non-negative");
  }

  for (const member of members) {
    if (member.cbBefore < 0 && member.cbAfter < member.cbBefore) {
      errors.push(`Deficit ship ${member.shipId} cannot exit worse after pooling`);
    }

    if (member.cbBefore > 0 && member.cbAfter < 0) {
      errors.push(`Surplus ship ${member.shipId} cannot exit with negative CB`);
    }
  }

  return { valid: errors.length === 0, errors };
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

    if (req.method === "GET" && pathParts.length === 2) {
      const year = url.searchParams.get("year");
      if (!year) {
        return new Response(
          JSON.stringify({ error: "year is required" }),
          {
            status: 400,
            headers: {
              ...corsHeaders,
              "Content-Type": "application/json",
            },
          }
        );
      }

      const { data: pools, error } = await supabase
        .from("pools")
        .select("*")
        .eq("year", parseInt(year))
        .order("created_at", { ascending: false });

      if (error) throw error;

      return new Response(
        JSON.stringify({ pools }),
        {
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    if (req.method === "POST" && pathParts.includes("validate")) {
      const body = await req.json();
      const { year, members } = body;

      if (!year || !members || !Array.isArray(members)) {
        return new Response(
          JSON.stringify({ error: "year and members array are required" }),
          {
            status: 400,
            headers: {
              ...corsHeaders,
              "Content-Type": "application/json",
            },
          }
        );
      }

      const allocations = greedyAllocation(members);
      const validation = validatePool(allocations);

      return new Response(
        JSON.stringify({
          valid: validation.valid,
          errors: validation.errors,
          allocations: allocations.map(a => ({
            shipId: a.shipId,
            cbBefore: a.cbBefore,
            cbAfter: a.cbAfter,
          })),
        }),
        {
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    if (req.method === "POST" && pathParts.length === 2) {
      const body = await req.json();
      const { year, members } = body;

      if (!year || !members || !Array.isArray(members)) {
        return new Response(
          JSON.stringify({ error: "year and members array are required" }),
          {
            status: 400,
            headers: {
              ...corsHeaders,
              "Content-Type": "application/json",
            },
          }
        );
      }

      const allocations = greedyAllocation(members);
      const validation = validatePool(allocations);

      if (!validation.valid) {
        return new Response(
          JSON.stringify({ error: validation.errors.join(", ") }),
          {
            status: 400,
            headers: {
              ...corsHeaders,
              "Content-Type": "application/json",
            },
          }
        );
      }

      const totalBefore = allocations.reduce((sum, a) => sum + a.cbBefore, 0);
      const totalAfter = allocations.reduce((sum, a) => sum + a.cbAfter, 0);

      const { data: pool, error: poolError } = await supabase
        .from("pools")
        .insert({
          year,
          total_cb_before: totalBefore,
          total_cb_after: totalAfter,
        })
        .select()
        .single();

      if (poolError) throw poolError;

      const poolMembers = allocations.map(a => ({
        pool_id: pool.id,
        ship_id: a.shipId,
        cb_before: a.cbBefore,
        cb_after: a.cbAfter,
      }));

      const { data: insertedMembers, error: membersError } = await supabase
        .from("pool_members")
        .insert(poolMembers)
        .select();

      if (membersError) throw membersError;

      return new Response(
        JSON.stringify({
          pool,
          members: insertedMembers,
        }),
        {
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    if (req.method === "GET" && pathParts.includes("members")) {
      const poolId = pathParts[2];

      const { data: members, error } = await supabase
        .from("pool_members")
        .select("*")
        .eq("pool_id", poolId);

      if (error) throw error;

      return new Response(
        JSON.stringify({ members }),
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